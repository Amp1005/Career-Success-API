/**
 * api.ts — PlacementRisk API client
 *
 * Mirrors every Pydantic schema and FastAPI endpoint exactly.
 * All lender/* endpoints require JWT — token is auto-attached via interceptor.
 */

import axios, { AxiosResponse } from 'axios'

// ── Axios instance ────────────────────────────────────────────────────────────

const api = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

// Auto-attach JWT token to every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Auto-redirect to login on 401
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ── Enums (mirrors FastAPI enums exactly) ─────────────────────────────────────

export type CourseType =
  | 'Engineering' | 'MBA' | 'Nursing'
  | 'Arts' | 'Science' | 'Commerce' | 'Other'

export type InstituteTier = 'Tier1' | 'Tier2' | 'Tier3'

export type RiskLevel = 'Low' | 'Medium' | 'High'

export type AlertType =
  | 'HIGH_RISK_PLACEMENT'
  | 'SALARY_BELOW_EMI_THRESHOLD'
  | 'NO_PLACEMENT_6_MONTHS'

// ── Input Types (mirrors Pydantic StudentInput) ───────────────────────────────

export interface StudentInput {
  // Academic
  course_type:                  CourseType
  cgpa:                         number        // 0.0 – 10.0
  academic_consistency:         number        // 0.0 – 1.0
  internship_months:            number
  internship_employer_type:     0 | 1 | 2     // 0=None, 1=Startup, 2=MNC
  skill_certifications:         number

  // Institute
  institute_tier:               InstituteTier
  historic_placement_rate_3m:   number        // 0.0 – 1.0
  historic_placement_rate_6m:   number
  historic_placement_rate_12m:  number
  historic_avg_salary:          number        // INR
  placement_cell_activity:      number        // 0.0 – 1.0
  recruiter_participation:      number

  // Market
  field_job_demand_score:       number        // 0.0 – 1.0
  region_job_density:           number
  sector_hiring_trend:          number        // -1.0 to 1.0
  macro_economic_score:         number        // 0.0 – 1.0

  // Optional real-time signals
  job_portal_activity?:         number        // 0.0 – 1.0
  interview_pipeline_progress?: number
  resume_updated_recently?:     0 | 1
}

export interface LoanDetails {
  loan_id:          string   // e.g. "LN-2024-00123"
  loan_amount_inr:  number
  monthly_emi_inr:  number
  graduation_month: string   // "YYYY-MM"
}

export interface StudentLoanRecord {
  student_id: string
  loan:       LoanDetails
  profile:    StudentInput
}

// ── Output Types (mirrors Pydantic response schemas exactly) ──────────────────

export interface PlacementProbability {
  within_3_months:  number
  within_6_months:  number
  within_12_months: number
}

export interface SalaryRange {
  min_inr: number
  max_inr: number
}

export interface RepaymentRisk {
  emi_coverage_likely:           boolean
  months_to_first_payment_risk:  number
  recommendation:                string
}

export interface Alert {
  alert_type: AlertType
  message:    string
  severity:   RiskLevel
}

export interface PredictionOutput {
  placement_probability: PlacementProbability
  expected_salary_range: SalaryRange
  risk_score:            RiskLevel
  risk_summary:          string
  next_best_actions:     string[]
  top_risk_drivers:      string[]
}

export interface LenderPredictionOutput extends PredictionOutput {
  loan_id:        string
  student_id:     string
  repayment_risk: RepaymentRisk
  alerts:         Alert[]
}

export interface BatchPredictionOutput {
  total:             number
  low_risk:          number
  medium_risk:       number
  high_risk:         number
  results:           LenderPredictionOutput[]
  portfolio_alerts:  string[]
}

export interface PortfolioSummary {
  total_loans:                number
  risk_breakdown:             Record<RiskLevel, number>
  avg_placement_prob_3m:      number
  avg_placement_prob_6m:      number
  avg_predicted_salary_inr:   number
  high_risk_loan_ids:         string[]
  portfolio_health:           'Healthy' | 'Watch' | 'At Risk'
}

// ── Auth Types ────────────────────────────────────────────────────────────────

export interface TokenResponse {
  access_token: string
  token_type:   string
  role:         string
  name:         string
}

export interface UserOut {
  email: string
  name:  string
  role:  string
}

export interface RegisterRequest {
  name:     string
  email:    string
  password: string
  role?:    string
}

// ── Auth API ──────────────────────────────────────────────────────────────────

/**
 * POST /api/v1/auth/login
 * Uses OAuth2PasswordRequestForm — must send as form data
 */
export const authLogin = (
  email: string,
  password: string
): Promise<AxiosResponse<TokenResponse>> => {
  const form = new URLSearchParams()
  form.append('username', email)
  form.append('password', password)
  return api.post('/auth/login', form, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
}

/**
 * POST /api/v1/auth/register
 */
export const authRegister = (
  data: RegisterRequest
): Promise<AxiosResponse<TokenResponse>> =>
  api.post('/auth/register', data)

/**
 * GET /api/v1/auth/me  [JWT required]
 */
export const authMe = (): Promise<AxiosResponse<UserOut>> =>
  api.get('/auth/me')

// ── Prediction API ────────────────────────────────────────────────────────────

/**
 * POST /api/v1/predict  [Public — no auth required]
 * Single student placement risk prediction
 */
export const predictSingle = (
  profile: StudentInput
): Promise<AxiosResponse<PredictionOutput>> =>
  api.post('/predict', profile)

/**
 * POST /api/v1/lender/predict  [JWT required]
 * Single loan — placement + EMI repayment risk + alerts
 */
export const lenderPredict = (
  record: StudentLoanRecord
): Promise<AxiosResponse<LenderPredictionOutput>> =>
  api.post('/lender/predict', record)

/**
 * POST /api/v1/lender/batch  [JWT required]
 * Batch predict for up to 500 student loan records
 */
export const batchPredict = (
  records: StudentLoanRecord[]
): Promise<AxiosResponse<BatchPredictionOutput>> =>
  api.post('/lender/batch', records)

/**
 * POST /api/v1/lender/portfolio/summary  [JWT required]
 * Aggregated portfolio KPIs and health score
 */
export const portfolioSummary = (
  records: StudentLoanRecord[]
): Promise<AxiosResponse<PortfolioSummary>> =>
  api.post('/lender/portfolio/summary', records)

// ── Status API ────────────────────────────────────────────────────────────────

/**
 * GET /health
 * Returns { status: "ok" } — use to check if API is reachable
 */
export const healthCheck = (): Promise<AxiosResponse<{ status: string }>> =>
  axios.get('/health')

export default api