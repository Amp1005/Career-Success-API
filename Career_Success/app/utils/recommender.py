from app.models.schemas import StudentInput


def get_recommendations(data: StudentInput, risk_level: str, drivers: list[str]) -> list[str]:
    """
    Rule-based recommender that maps student profile gaps and risk drivers
    to actionable next steps. Returns up to 4 recommendations.
    """
    actions = []

    # ── Internship gaps ────────────────────────────────────────────────────
    if data.internship_months < 3:
        actions.append("Complete at least one internship (3+ months) to strengthen employability.")
    elif data.internship_employer_type == 0:
        actions.append("Seek internships at startups or MNCs for stronger employer recognition.")

    # ── Skills gap ────────────────────────────────────────────────────────
    if data.skill_certifications < 2:
        actions.append(
            "Earn 1-2 relevant certifications (e.g., AWS, PMP, CFA) aligned to your target sector."
        )

    # ── Low CGPA ──────────────────────────────────────────────────────────
    if data.cgpa < 6.5:
        actions.append("Focus on improving academic scores; many recruiters filter below 6.5 CGPA.")

    # ── Weak market signals ───────────────────────────────────────────────
    if data.field_job_demand_score < 0.4:
        actions.append(
            "Consider upskilling in adjacent high-demand domains to widen your job search."
        )

    if data.sector_hiring_trend < 0.0:
        actions.append(
            "Your sector is experiencing a hiring slowdown — broaden applications to adjacent sectors."
        )

    # ── Job search activity ────────────────────────────────────────────────
    portal_activity = data.job_portal_activity or 0.0
    if portal_activity < 0.3:
        actions.append("Increase activity on job portals (LinkedIn, Naukri, etc.) to improve visibility.")

    # ── Interview pipeline ─────────────────────────────────────────────────
    interview_progress = data.interview_pipeline_progress or 0.0
    if interview_progress < 0.3 and risk_level in ("Medium", "High"):
        actions.append("Enroll in mock interview coaching to accelerate your interview pipeline.")

    # ── Resume ────────────────────────────────────────────────────────────
    resume_updated = data.resume_updated_recently or 0
    if resume_updated == 0:
        actions.append("Update your resume with recent projects, certifications, and internships.")

    # ── High risk catch-all ────────────────────────────────────────────────
    if risk_level == "High" and len(actions) < 2:
        actions.append("Connect with your institute placement cell for personalized job-search support.")
        actions.append("Explore government skill-development programs to bridge employability gaps.")

    # De-duplicate and cap at 4
    seen = set()
    unique_actions = []
    for a in actions:
        if a not in seen:
            seen.add(a)
            unique_actions.append(a)
        if len(unique_actions) == 4:
            break

    return unique_actions or ["Keep applying actively — your profile shows good potential!"]