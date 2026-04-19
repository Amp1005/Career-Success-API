from app.models.schemas import (
    StudentInput, LoanDetails, LenderPredictionOutput,
    PredictionOutput, RepaymentRisk, Alert, AlertType, RiskLevel
)


def build_repayment_risk(
    salary: dict,
    loan: LoanDetails,
    probs: dict,
) -> RepaymentRisk:
    """Assess whether predicted salary covers EMI and estimate stress timeline."""
    avg_salary = (salary["min_inr"] + salary["max_inr"]) / 2
    monthly_take_home = avg_salary / 12 * 0.75          # ~75% after tax
    emi_coverage = monthly_take_home >= loan.monthly_emi_inr

    # Estimate months until repayment pressure based on placement probability
    p3  = probs["within_3_months"]
    p6  = probs["within_6_months"]
    p12 = probs["within_12_months"]

    if p3 >= 0.6:
        months_risk = 3
    elif p6 >= 0.6:
        months_risk = 6
    elif p12 >= 0.6:
        months_risk = 12
    else:
        months_risk = 18

    if emi_coverage and months_risk <= 6:
        rec = "Low repayment risk. Student likely placed before EMI begins."
    elif emi_coverage and months_risk <= 12:
        rec = "Moderate risk. Consider a 3-month EMI grace extension."
    elif not emi_coverage:
        rec = "Salary may not cover EMI. Flag for proactive counselling and income-share review."
    else:
        rec = "High delay risk. Recommend early intervention and placement support."

    return RepaymentRisk(
        emi_coverage_likely=emi_coverage,
        months_to_first_payment_risk=months_risk,
        recommendation=rec,
    )


def build_alerts(
    probs: dict,
    salary: dict,
    loan: LoanDetails,
    risk_level: str,
) -> list[Alert]:
    alerts = []
    avg_salary = (salary["min_inr"] + salary["max_inr"]) / 2

    if risk_level == "High":
        alerts.append(Alert(
            alert_type=AlertType.high_risk_placement,
            message=f"Loan {loan.loan_id}: High placement delay risk detected.",
            severity=RiskLevel.high,
        ))

    if avg_salary / 12 * 0.75 < loan.monthly_emi_inr:
        alerts.append(Alert(
            alert_type=AlertType.salary_below_emi,
            message=(
                f"Loan {loan.loan_id}: Predicted salary (₹{avg_salary:,.0f}/yr) "
                f"may not cover monthly EMI of ₹{loan.monthly_emi_inr:,.0f}."
            ),
            severity=RiskLevel.high,
        ))

    if probs["within_6_months"] < 0.45:
        alerts.append(Alert(
            alert_type=AlertType.no_placement_6m,
            message=f"Loan {loan.loan_id}: Less than 45% chance of placement within 6 months.",
            severity=RiskLevel.medium,
        ))

    return alerts


def enrich_with_lender_data(
    base: PredictionOutput,
    student_id: str,
    loan: LoanDetails,
    probs: dict,
    salary: dict,
) -> LenderPredictionOutput:
    repayment = build_repayment_risk(salary, loan, probs)
    alerts    = build_alerts(probs, salary, loan, base.risk_score)

    return LenderPredictionOutput(
        **base.model_dump(),
        loan_id=loan.loan_id,
        student_id=student_id,
        repayment_risk=repayment,
        alerts=alerts,
    )