"""
Offline training script.
Generates synthetic data, trains 4 models, and saves artifacts.

Run from project root:
    python train/train.py
"""

import sys
import numpy as np
import pandas as pd
import joblib
from pathlib import Path
from sklearn.ensemble import GradientBoostingClassifier, GradientBoostingRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, mean_absolute_error

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.ml.pipeline import FEATURE_COLUMNS

ARTIFACTS_DIR = Path(__file__).resolve().parents[1] / "artifacts"
ARTIFACTS_DIR.mkdir(exist_ok=True)

RANDOM_STATE = 42
N_SAMPLES = 5000


# ── Synthetic Data Generator ──────────────────────────────────────────────────

def generate_data(n: int = N_SAMPLES) -> pd.DataFrame:
    rng = np.random.default_rng(RANDOM_STATE)

    df = pd.DataFrame()
    df["course_type_enc"]             = rng.integers(0, 7, n)
    df["cgpa"]                        = rng.uniform(4.0, 10.0, n)
    df["academic_consistency"]        = rng.uniform(0.0, 1.0, n)
    df["internship_months"]           = rng.uniform(0.0, 12.0, n)
    df["internship_employer_type"]    = rng.integers(0, 3, n)
    df["skill_certifications"]        = rng.integers(0, 8, n)
    df["institute_tier_enc"]          = rng.integers(0, 3, n)
    df["historic_placement_rate_3m"]  = rng.uniform(0.1, 1.0, n)
    df["historic_placement_rate_6m"]  = df["historic_placement_rate_3m"] + rng.uniform(0.0, 0.2, n)
    df["historic_placement_rate_12m"] = df["historic_placement_rate_6m"] + rng.uniform(0.0, 0.1, n)
    df["historic_placement_rate_6m"]  = df["historic_placement_rate_6m"].clip(0, 1)
    df["historic_placement_rate_12m"] = df["historic_placement_rate_12m"].clip(0, 1)
    df["historic_avg_salary_log"]     = np.log1p(rng.uniform(200000, 2000000, n))
    df["placement_cell_activity"]     = rng.uniform(0.0, 1.0, n)
    df["recruiter_participation"]     = rng.uniform(0.0, 1.0, n)
    df["field_job_demand_score"]      = rng.uniform(0.0, 1.0, n)
    df["region_job_density"]          = rng.uniform(0.0, 1.0, n)
    df["sector_hiring_trend"]         = rng.uniform(-1.0, 1.0, n)
    df["macro_economic_score"]        = rng.uniform(0.0, 1.0, n)
    df["job_portal_activity"]         = rng.uniform(0.0, 1.0, n)
    df["interview_pipeline_progress"] = rng.uniform(0.0, 1.0, n)
    df["resume_updated_recently"]     = rng.integers(0, 2, n)

    # Engineered features
    df["internship_x_employer"] = df["internship_months"] * df["internship_employer_type"]
    df["cgpa_x_demand"]         = df["cgpa"] * df["field_job_demand_score"]
    df["placement_momentum"]    = (
        df["historic_placement_rate_3m"] * 0.5
        + df["historic_placement_rate_6m"] * 0.3
        + df["historic_placement_rate_12m"] * 0.2
    )

    # ── Synthetic labels ──────────────────────────────────────────────────
    score = (
        df["cgpa"] / 10 * 0.20
        + df["internship_months"] / 12 * 0.15
        + df["internship_employer_type"] / 2 * 0.10
        + df["field_job_demand_score"] * 0.15
        + df["historic_placement_rate_3m"] * 0.15
        + df["placement_cell_activity"] * 0.10
        + df["macro_economic_score"] * 0.05
        + df["skill_certifications"] / 8 * 0.05
        + df["institute_tier_enc"] / 2 * 0.05
    )

    noise = rng.uniform(-0.1, 0.1, n)
    score = (score + noise).clip(0, 1)

    df["placed_3m"]  = (score > 0.65).astype(int)
    df["placed_6m"]  = (score > 0.45).astype(int)
    df["placed_12m"] = (score > 0.30).astype(int)
    df["salary_log"] = df["historic_avg_salary_log"] + score * 0.5 + rng.normal(0, 0.1, n)

    return df


# ── Training ──────────────────────────────────────────────────────────────────

def train_classifier(X_train, y_train, X_test, y_test, label: str):
    clf = GradientBoostingClassifier(
        n_estimators=200,
        max_depth=4,
        learning_rate=0.05,
        random_state=RANDOM_STATE,
    )
    clf.fit(X_train, y_train)
    preds = clf.predict(X_test)
    print(f"\n── {label} ──")
    print(classification_report(y_test, preds))
    return clf


def train_regressor(X_train, y_train, X_test, y_test):
    reg = GradientBoostingRegressor(
        n_estimators=200,
        max_depth=4,
        learning_rate=0.05,
        random_state=RANDOM_STATE,
    )
    reg.fit(X_train, y_train)
    preds = reg.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    print(f"\n── Salary Regressor (log scale MAE: {mae:.4f}) ──")
    return reg


def main():
    print("Generating synthetic data...")
    df = generate_data()

    X = df[FEATURE_COLUMNS]
    X_train, X_test = train_test_split(X, test_size=0.2, random_state=RANDOM_STATE)

    def split_y(col):
        y = df[col]
        return y.iloc[X_train.index], y.iloc[X_test.index]

    y3_train,  y3_test  = split_y("placed_3m")
    y6_train,  y6_test  = split_y("placed_6m")
    y12_train, y12_test = split_y("placed_12m")
    ys_train,  ys_test  = split_y("salary_log")

    print("Training models...")
    clf_3m  = train_classifier(X_train, y3_train,  X_test, y3_test,  "Classifier 3-month")
    clf_6m  = train_classifier(X_train, y6_train,  X_test, y6_test,  "Classifier 6-month")
    clf_12m = train_classifier(X_train, y12_train, X_test, y12_test, "Classifier 12-month")
    reg_sal = train_regressor(X_train, ys_train, X_test, ys_test)

    print("\nSaving artifacts...")
    joblib.dump(clf_3m,  ARTIFACTS_DIR / "clf_3m.joblib")
    joblib.dump(clf_6m,  ARTIFACTS_DIR / "clf_6m.joblib")
    joblib.dump(clf_12m, ARTIFACTS_DIR / "clf_12m.joblib")
    joblib.dump(reg_sal, ARTIFACTS_DIR / "reg_salary.joblib")
    print(f"Artifacts saved to {ARTIFACTS_DIR}/")


if __name__ == "__main__":
    main()