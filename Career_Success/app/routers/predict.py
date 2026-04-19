from fastapi import APIRouter, HTTPException
from app.models.schemas import (
    StudentInput, PredictionOutput,
    StudentLoanRecord, LenderPredictionOutput,
    BatchPredictionOutput, PortfolioSummary,
)
from app.ml.pipeline import build_features
from app.ml.predictor import predict_placement_probs, predict_salary, compute_risk_score
from app.ml.explainer import get_top_risk_drivers, build_risk_summary
from app.utils.recommender import get_recommendations
from app.utils.lender import enrich_with_lender_data

router = APIRouter()


def _run_prediction(profile: StudentInput) -> tuple:
    features   = build_features(profile)
    probs      = predict_placement_probs(features)
    salary     = predict_salary(features)
    risk_level = compute_risk_score(probs)
    drivers    = get_top_risk_drivers(features)
    summary    = build_risk_summary(drivers, risk_level)
    actions    = get_recommendations(profile, risk_level, drivers)
    base = PredictionOutput(
        placement_probability=probs,
        expected_salary_range=salary,
        risk_score=risk_level,
        risk_summary=summary,
        next_best_actions=actions,
        top_risk_drivers=drivers,
    )
    return base, probs, salary


# 1. Single Student Predict
@router.post("/predict", response_model=PredictionOutput,
    summary="Predict placement risk for a single student")
def predict(student: StudentInput):
    try:
        base, _, _ = _run_prediction(student)
        return base
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {e}")


# 2. Single Lender Predict (with loan context)
@router.post("/lender/predict", response_model=LenderPredictionOutput,
    summary="Predict placement + repayment risk for a single loan",
    description="Accepts student profile + loan details. Returns placement risk with EMI coverage and alerts.")
def lender_predict(record: StudentLoanRecord):
    try:
        base, probs, salary = _run_prediction(record.profile)
        return enrich_with_lender_data(base, record.student_id, record.loan, probs, salary)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {e}")


# 3. Batch Predict
@router.post("/lender/batch", response_model=BatchPredictionOutput,
    summary="Batch predict for a portfolio of student loans",
    description="Submit up to 500 student-loan records. Returns per-student predictions + portfolio risk summary.")
def batch_predict(records: list[StudentLoanRecord]):
    if len(records) > 500:
        raise HTTPException(status_code=400, detail="Batch size cannot exceed 500 records.")
    if not records:
        raise HTTPException(status_code=400, detail="Batch cannot be empty.")

    results, risk_counts = [], {"Low": 0, "Medium": 0, "High": 0}
    try:
        for rec in records:
            base, probs, salary = _run_prediction(rec.profile)
            enriched = enrich_with_lender_data(base, rec.student_id, rec.loan, probs, salary)
            results.append(enriched)
            risk_counts[enriched.risk_score.value] += 1
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Batch prediction failed: {e}")

    portfolio_alerts = []
    high_pct = risk_counts["High"] / len(records) * 100
    if high_pct > 30:
        portfolio_alerts.append(f"{high_pct:.1f}% of this batch is HIGH risk — review portfolio exposure.")
    if risk_counts["High"] + risk_counts["Medium"] > len(records) * 0.5:
        portfolio_alerts.append("More than 50% of borrowers show medium-to-high placement risk.")

    return BatchPredictionOutput(
        total=len(results),
        low_risk=risk_counts["Low"],
        medium_risk=risk_counts["Medium"],
        high_risk=risk_counts["High"],
        results=results,
        portfolio_alerts=portfolio_alerts,
    )


# 4. Portfolio Summary
@router.post("/lender/portfolio/summary", response_model=PortfolioSummary,
    summary="Aggregate portfolio health summary",
    description="Returns aggregated KPIs: risk breakdown, avg placement probability, avg salary, health score.")
def portfolio_summary(records: list[StudentLoanRecord]):
    if not records:
        raise HTTPException(status_code=400, detail="Portfolio cannot be empty.")

    risk_counts, prob_3m, prob_6m, salary_sum, high_ids = {"Low":0,"Medium":0,"High":0}, 0.0, 0.0, 0.0, []
    try:
        for rec in records:
            base, probs, salary = _run_prediction(rec.profile)
            enriched = enrich_with_lender_data(base, rec.student_id, rec.loan, probs, salary)
            risk_counts[enriched.risk_score.value] += 1
            prob_3m   += probs["within_3_months"]
            prob_6m   += probs["within_6_months"]
            salary_sum += (salary["min_inr"] + salary["max_inr"]) / 2
            if enriched.risk_score.value == "High":
                high_ids.append(rec.loan.loan_id)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))

    n = len(records)
    high_pct = risk_counts["High"] / n
    health = "Healthy" if high_pct < 0.15 else ("Watch" if high_pct < 0.35 else "At Risk")

    return PortfolioSummary(
        total_loans=n,
        risk_breakdown=risk_counts,
        avg_placement_prob_3m=round(prob_3m / n, 4),
        avg_placement_prob_6m=round(prob_6m / n, 4),
        avg_predicted_salary_inr=round(salary_sum / n, 2),
        high_risk_loan_ids=high_ids,
        portfolio_health=health,
    )