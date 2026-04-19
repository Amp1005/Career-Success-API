// ── Mock data used as fallback when API is unavailable ────────────────────────

export const DEMO_PROFILE = {
  course_type: 'Engineering',
  cgpa: 7.8,
  academic_consistency: 0.3,
  internship_months: 6,
  internship_employer_type: 2,
  skill_certifications: 3,
  institute_tier: 'Tier2',
  historic_placement_rate_3m: 0.55,
  historic_placement_rate_6m: 0.80,
  historic_placement_rate_12m: 0.92,
  historic_avg_salary: 600000,
  placement_cell_activity: 0.7,
  recruiter_participation: 0.6,
  field_job_demand_score: 0.75,
  region_job_density: 0.6,
  sector_hiring_trend: 0.4,
  macro_economic_score: 0.65,
  job_portal_activity: 0.5,
  interview_pipeline_progress: 0.3,
  resume_updated_recently: 1,
}

export const DEMO_LOAN = {
  loan_id: 'LN-DEMO-001',
  loan_amount_inr: 1200000,
  monthly_emi_inr: 16000,
  graduation_month: '2025-06',
}

export const SAMPLE_RECORDS = [
  {
    student_id: 'STU-001',
    loan: { loan_id:'LN-001', loan_amount_inr:1200000, monthly_emi_inr:16000, graduation_month:'2025-06' },
    profile: { course_type:'Engineering', cgpa:7.8, academic_consistency:0.3, internship_months:6, internship_employer_type:2, skill_certifications:3, institute_tier:'Tier2', historic_placement_rate_3m:0.55, historic_placement_rate_6m:0.80, historic_placement_rate_12m:0.92, historic_avg_salary:600000, placement_cell_activity:0.7, recruiter_participation:0.6, field_job_demand_score:0.75, region_job_density:0.6, sector_hiring_trend:0.4, macro_economic_score:0.65 }
  },
  {
    student_id: 'STU-002',
    loan: { loan_id:'LN-002', loan_amount_inr:900000, monthly_emi_inr:12000, graduation_month:'2025-07' },
    profile: { course_type:'MBA', cgpa:6.2, academic_consistency:0.5, internship_months:3, internship_employer_type:1, skill_certifications:2, institute_tier:'Tier3', historic_placement_rate_3m:0.35, historic_placement_rate_6m:0.60, historic_placement_rate_12m:0.80, historic_avg_salary:400000, placement_cell_activity:0.4, recruiter_participation:0.35, field_job_demand_score:0.45, region_job_density:0.5, sector_hiring_trend:-0.1, macro_economic_score:0.55 }
  },
  {
    student_id: 'STU-003',
    loan: { loan_id:'LN-003', loan_amount_inr:500000, monthly_emi_inr:7000, graduation_month:'2025-08' },
    profile: { course_type:'Science', cgpa:5.8, academic_consistency:0.6, internship_months:0, internship_employer_type:0, skill_certifications:1, institute_tier:'Tier3', historic_placement_rate_3m:0.20, historic_placement_rate_6m:0.45, historic_placement_rate_12m:0.68, historic_avg_salary:280000, placement_cell_activity:0.3, recruiter_participation:0.25, field_job_demand_score:0.3, region_job_density:0.35, sector_hiring_trend:-0.3, macro_economic_score:0.5 }
  },
  {
    student_id: 'STU-004',
    loan: { loan_id:'LN-004', loan_amount_inr:1800000, monthly_emi_inr:22000, graduation_month:'2025-06' },
    profile: { course_type:'Engineering', cgpa:9.1, academic_consistency:0.1, internship_months:12, internship_employer_type:2, skill_certifications:6, institute_tier:'Tier1', historic_placement_rate_3m:0.88, historic_placement_rate_6m:0.96, historic_placement_rate_12m:0.99, historic_avg_salary:1200000, placement_cell_activity:0.95, recruiter_participation:0.92, field_job_demand_score:0.90, region_job_density:0.85, sector_hiring_trend:0.7, macro_economic_score:0.75 }
  },
  {
    student_id: 'STU-005',
    loan: { loan_id:'LN-005', loan_amount_inr:700000, monthly_emi_inr:9500, graduation_month:'2025-09' },
    profile: { course_type:'Commerce', cgpa:6.9, academic_consistency:0.4, internship_months:2, internship_employer_type:1, skill_certifications:2, institute_tier:'Tier2', historic_placement_rate_3m:0.42, historic_placement_rate_6m:0.68, historic_placement_rate_12m:0.85, historic_avg_salary:380000, placement_cell_activity:0.55, recruiter_participation:0.50, field_job_demand_score:0.55, region_job_density:0.48, sector_hiring_trend:0.1, macro_economic_score:0.60 }
  },
]

export const SAMPLE_CSV = `student_id,loan_id,loan_amount_inr,monthly_emi_inr,graduation_month,course_type,cgpa,academic_consistency,internship_months,internship_employer_type,skill_certifications,institute_tier,historic_placement_rate_3m,historic_placement_rate_6m,historic_placement_rate_12m,historic_avg_salary,placement_cell_activity,recruiter_participation,field_job_demand_score,region_job_density,sector_hiring_trend,macro_economic_score
STU-001,LN-001,1200000,16000,2025-06,Engineering,7.8,0.3,6,2,3,Tier2,0.55,0.80,0.92,600000,0.7,0.6,0.75,0.6,0.4,0.65
STU-002,LN-002,900000,12000,2025-07,MBA,6.2,0.5,3,1,2,Tier3,0.35,0.60,0.80,400000,0.4,0.35,0.45,0.5,-0.1,0.55
STU-003,LN-003,500000,7000,2025-08,Science,5.8,0.6,0,0,1,Tier3,0.20,0.45,0.68,280000,0.3,0.25,0.3,0.35,-0.3,0.5
STU-004,LN-004,1800000,22000,2025-06,Engineering,9.1,0.1,12,2,6,Tier1,0.88,0.96,0.99,1200000,0.95,0.92,0.90,0.85,0.7,0.75
STU-005,LN-005,700000,9500,2025-09,Commerce,6.9,0.4,2,1,2,Tier2,0.42,0.68,0.85,380000,0.55,0.50,0.55,0.48,0.1,0.60`