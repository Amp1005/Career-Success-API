import pandas as pd
import numpy as np
from app.models.schemas import StudentInput

COURSE_TYPE_MAP = {
    "Engineering": 0,
    "MBA": 1,
    "Nursing": 2,
    "Arts": 3,
    "Science": 4,
    "Commerce": 5,
    "Other": 6,
}

INSTITUTE_TIER_MAP = {
    "Tier1": 2,
    "Tier2": 1,
    "Tier3": 0,
}

FEATURE_COLUMNS = [
    "course_type_enc",
    "cgpa",
    "academic_consistency",
    "internship_months",
    "internship_employer_type",
    "skill_certifications",
    "institute_tier_enc",
    "historic_placement_rate_3m",
    "historic_placement_rate_6m",
    "historic_placement_rate_12m",
    "historic_avg_salary_log",
    "placement_cell_activity",
    "recruiter_participation",
    "field_job_demand_score",
    "region_job_density",
    "sector_hiring_trend",
    "macro_economic_score",
    "job_portal_activity",
    "interview_pipeline_progress",
    "resume_updated_recently",
    # Engineered features
    "internship_x_employer",
    "cgpa_x_demand",
    "placement_momentum",
]


def build_features(data: StudentInput) -> pd.DataFrame:
    """Convert a StudentInput into a flat feature DataFrame for model inference."""

    course_enc = COURSE_TYPE_MAP.get(data.course_type.value, 6)
    tier_enc = INSTITUTE_TIER_MAP.get(data.institute_tier.value, 0)

    # Fill optional fields with sensible defaults
    portal_activity = data.job_portal_activity if data.job_portal_activity is not None else 0.0
    interview_progress = data.interview_pipeline_progress if data.interview_pipeline_progress is not None else 0.0
    resume_updated = data.resume_updated_recently if data.resume_updated_recently is not None else 0

    # Engineered features
    internship_x_employer = data.internship_months * data.internship_employer_type
    cgpa_x_demand = data.cgpa * data.field_job_demand_score
    placement_momentum = (
        data.historic_placement_rate_3m * 0.5
        + data.historic_placement_rate_6m * 0.3
        + data.historic_placement_rate_12m * 0.2
    )

    salary_log = np.log1p(data.historic_avg_salary)

    row = {
        "course_type_enc": course_enc,
        "cgpa": data.cgpa,
        "academic_consistency": data.academic_consistency,
        "internship_months": data.internship_months,
        "internship_employer_type": data.internship_employer_type,
        "skill_certifications": data.skill_certifications,
        "institute_tier_enc": tier_enc,
        "historic_placement_rate_3m": data.historic_placement_rate_3m,
        "historic_placement_rate_6m": data.historic_placement_rate_6m,
        "historic_placement_rate_12m": data.historic_placement_rate_12m,
        "historic_avg_salary_log": salary_log,
        "placement_cell_activity": data.placement_cell_activity,
        "recruiter_participation": data.recruiter_participation,
        "field_job_demand_score": data.field_job_demand_score,
        "region_job_density": data.region_job_density,
        "sector_hiring_trend": data.sector_hiring_trend,
        "macro_economic_score": data.macro_economic_score,
        "job_portal_activity": portal_activity,
        "interview_pipeline_progress": interview_progress,
        "resume_updated_recently": resume_updated,
        "internship_x_employer": internship_x_employer,
        "cgpa_x_demand": cgpa_x_demand,
        "placement_momentum": placement_momentum,
    }

    return pd.DataFrame([row], columns=FEATURE_COLUMNS)