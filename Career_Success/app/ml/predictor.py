import joblib
import numpy as np
import pandas as pd
from pathlib import Path

ARTIFACTS_DIR = Path(__file__).resolve().parents[2] / "artifacts"

_models = {}


def _load_models():
    """Lazy-load models once at first call."""
    global _models
    if _models:
        return _models

    try:
        _models = {
            "clf_3m":  joblib.load(ARTIFACTS_DIR / "clf_3m.joblib"),
            "clf_6m":  joblib.load(ARTIFACTS_DIR / "clf_6m.joblib"),
            "clf_12m": joblib.load(ARTIFACTS_DIR / "clf_12m.joblib"),
            "reg_salary": joblib.load(ARTIFACTS_DIR / "reg_salary.joblib"),
        }
    except FileNotFoundError as e:
        raise RuntimeError(
            f"Model artifact not found: {e}. Run `python train/train.py` first."
        )
    return _models


def predict_placement_probs(features: pd.DataFrame) -> dict:
    """Return placement probabilities for 3, 6, and 12 months."""
    models = _load_models()
    return {
        "within_3_months":  float(models["clf_3m"].predict_proba(features)[0][1]),
        "within_6_months":  float(models["clf_6m"].predict_proba(features)[0][1]),
        "within_12_months": float(models["clf_12m"].predict_proba(features)[0][1]),
    }


def predict_salary(features: pd.DataFrame) -> dict:
    """Return min/max salary range (±20% band around point estimate)."""
    models = _load_models()
    log_pred = models["reg_salary"].predict(features)[0]
    salary = float(np.expm1(log_pred))          # reverse log1p
    return {
        "min_inr": round(salary * 0.80, -3),    # round to nearest 1000
        "max_inr": round(salary * 1.20, -3),
    }


def compute_risk_score(probs: dict) -> str:
    """Derive a Low / Medium / High risk label from placement probabilities."""
    p3 = probs["within_3_months"]
    p6 = probs["within_6_months"]

    # Weight early placement more heavily
    composite = 0.6 * p3 + 0.4 * p6

    if composite >= 0.65:
        return "Low"
    elif composite >= 0.40:
        return "Medium"
    else:
        return "High"