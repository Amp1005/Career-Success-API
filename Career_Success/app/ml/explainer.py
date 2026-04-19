import shap
import joblib
import numpy as np
import pandas as pd
from pathlib import Path
from app.ml.pipeline import FEATURE_COLUMNS

ARTIFACTS_DIR = Path(__file__).resolve().parents[2] / "artifacts"

# Human-readable labels for each feature
FEATURE_LABELS = {
    "course_type_enc":             "Course type",
    "cgpa":                        "CGPA",
    "academic_consistency":        "Academic consistency",
    "internship_months":           "Internship duration",
    "internship_employer_type":    "Internship employer quality",
    "skill_certifications":        "Skill certifications count",
    "institute_tier_enc":          "Institute tier",
    "historic_placement_rate_3m":  "Institute 3-month placement rate",
    "historic_placement_rate_6m":  "Institute 6-month placement rate",
    "historic_placement_rate_12m": "Institute 12-month placement rate",
    "historic_avg_salary_log":     "Institute avg salary",
    "placement_cell_activity":     "Placement cell activity",
    "recruiter_participation":     "Recruiter participation",
    "field_job_demand_score":      "Field job demand",
    "region_job_density":          "Region job density",
    "sector_hiring_trend":         "Sector hiring trend",
    "macro_economic_score":        "Macro-economic conditions",
    "job_portal_activity":         "Job portal activity",
    "interview_pipeline_progress": "Interview pipeline progress",
    "resume_updated_recently":     "Resume updated recently",
    "internship_x_employer":       "Internship quality composite",
    "cgpa_x_demand":               "CGPA × field demand",
    "placement_momentum":          "Institute placement momentum",
}

_explainer = None


def _load_explainer():
    global _explainer
    if _explainer is not None:
        return _explainer
    try:
        model = joblib.load(ARTIFACTS_DIR / "clf_3m.joblib")
        _explainer = shap.TreeExplainer(model)
    except FileNotFoundError as e:
        raise RuntimeError(f"Model artifact not found: {e}. Run train/train.py first.")
    return _explainer


def get_top_risk_drivers(features: pd.DataFrame, top_n: int = 3) -> list[str]:
    """Return top N features that most negatively impact placement probability."""
    explainer = _load_explainer()
    shap_values = explainer.shap_values(features)

    # For binary classifiers shap_values is a list [class0, class1]
    if isinstance(shap_values, list):
        vals = shap_values[1][0]   # SHAP for positive class, first sample
    else:
        vals = shap_values[0]

    # Negative SHAP values = features hurting placement probability
    neg_idx = np.argsort(vals)[:top_n]
    drivers = []
    for i in neg_idx:
        label = FEATURE_LABELS.get(FEATURE_COLUMNS[i], FEATURE_COLUMNS[i])
        drivers.append(label)
    return drivers


def build_risk_summary(drivers: list[str], risk_level: str) -> str:
    """Compose a plain-English explanation of the risk."""
    if not drivers:
        return "No significant risk drivers identified."

    joined = " + ".join(d.lower() for d in drivers)
    intros = {
        "Low":    "Risk is manageable. Minor concerns around",
        "Medium": "Moderate risk detected. Key concerns include",
        "High":   "High placement risk identified. Primary drivers are",
    }
    intro = intros.get(risk_level, "Risk factors include")
    return f"{intro}: {joined}."