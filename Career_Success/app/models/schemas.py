from pydantic import BaseModel, Field
from typing import Optional, List
from enum import Enum


class CourseType(str, Enum):
    engineering = "Engineering"
    mba = "MBA"
    nursing = "Nursing"
    arts = "Arts"
    science = "Science"
    commerce = "Commerce"
    other = "Other"

class InstituteTier(str, Enum):
    tier1 = "Tier1"
    tier2 = "Tier2"
    tier3 = "Tier3"

class RiskLevel(str, Enum):
    low = "Low"
    medium = "Medium"
    high = "High"

class AlertType(str, Enum):
    high_risk_placement  = "HIGH_RISK_PLACEMENT"
    salary_below_emi     = "SALARY_BELOW_EMI_THRESHOLD"
    no_placement_6m      = "NO_PLACEMENT_6_MONTHS"


# ── Core Student Input ────────────────────────────────────────────────────────

class StudentInput(BaseModel):
    course_type: CourseType                      = Field(..., example="Engineering")
    cgpa: float                                  = Field(..., ge=0.0, le=10.0, example=7.8)
    academic_consistency: float                  = Field(..., ge=0.0, le=1.0, example=0.3)
    internship_months: float                     = Field(..., ge=0.0, example=6.0)
    internship_employer_type: int                = Field(..., description="0=None,1=Startup,2=MNC", example=2)
    skill_certifications: int                    = Field(..., ge=0, example=3)
    institute_tier: InstituteTier                = Field(..., example="Tier2")
    historic_placement_rate_3m: float            = Field(..., ge=0.0, le=1.0, example=0.55)
    historic_placement_rate_6m: float            = Field(..., ge=0.0, le=1.0, example=0.80)
    historic_placement_rate_12m: float           = Field(..., ge=0.0, le=1.0, example=0.92)
    historic_avg_salary: float                   = Field(..., description="INR", example=600000)
    placement_cell_activity: float               = Field(..., ge=0.0, le=1.0, example=0.7)
    recruiter_participation: float               = Field(..., ge=0.0, le=1.0, example=0.6)
    field_job_demand_score: float                = Field(..., ge=0.0, le=1.0, example=0.75)
    region_job_density: float                    = Field(..., ge=0.0, le=1.0, example=0.6)
    sector_hiring_trend: float                   = Field(..., ge=-1.0, le=1.0, example=0.4)
    macro_economic_score: float                  = Field(..., ge=0.0, le=1.0, example=0.65)
    job_portal_activity: Optional[float]         = Field(None, ge=0.0, le=1.0, example=0.5)
    interview_pipeline_progress: Optional[float] = Field(None, ge=0.0, le=1.0, example=0.3)
    resume_updated_recently: Optional[int]       = Field(None, description="1=yes,0=no", example=1)


# ── Lender Extensions ─────────────────────────────────────────────────────────

class LoanDetails(BaseModel):
    loan_id: str        = Field(..., example="LN-2024-00123")
    loan_amount_inr: float = Field(..., example=1500000)
    monthly_emi_inr: float = Field(..., example=18000)
    graduation_month: str  = Field(..., example="2025-06", description="YYYY-MM")

class StudentLoanRecord(BaseModel):
    student_id: str     = Field(..., example="STU-001")
    loan: LoanDetails
    profile: StudentInput


# ── Output Schemas ────────────────────────────────────────────────────────────

class PlacementProbability(BaseModel):
    within_3_months: float
    within_6_months: float
    within_12_months: float

class SalaryRange(BaseModel):
    min_inr: float
    max_inr: float

class RepaymentRisk(BaseModel):
    emi_coverage_likely: bool
    months_to_first_payment_risk: int
    recommendation: str

class Alert(BaseModel):
    alert_type: AlertType
    message: str
    severity: RiskLevel

class PredictionOutput(BaseModel):
    placement_probability: PlacementProbability
    expected_salary_range: SalaryRange
    risk_score: RiskLevel
    risk_summary: str
    next_best_actions: List[str]
    top_risk_drivers: List[str]

class LenderPredictionOutput(PredictionOutput):
    loan_id: str
    student_id: str
    repayment_risk: RepaymentRisk
    alerts: List[Alert]

class BatchPredictionOutput(BaseModel):
    total: int
    low_risk: int
    medium_risk: int
    high_risk: int
    results: List[LenderPredictionOutput]
    portfolio_alerts: List[str]

class PortfolioSummary(BaseModel):
    total_loans: int
    risk_breakdown: dict
    avg_placement_prob_3m: float
    avg_placement_prob_6m: float
    avg_predicted_salary_inr: float
    high_risk_loan_ids: List[str]
    portfolio_health: str