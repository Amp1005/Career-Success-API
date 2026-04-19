import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { ArrowLeft, CheckCircle, AlertTriangle, Loader } from 'lucide-react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'
import RiskBadge from '../components/temp'
import { batchPredict } from '../lib/api.ts'
import { SAMPLE_RECORDS } from '../lib/mockData'

const ALERT_COLOR = {
  HIGH_RISK_PLACEMENT:        'bg-red-50 text-red-700 border border-red-100',
  SALARY_BELOW_EMI_THRESHOLD: 'bg-red-50 text-red-700 border border-red-100',
  NO_PLACEMENT_6_MONTHS:      'bg-amber-50 text-amber-700 border border-amber-100',
}

const ProbBar = ({ label, value }) => {
  const pct = Math.round(value * 100)
  const color = pct >= 60 ? 'bg-green-500' : pct >= 35 ? 'bg-amber-500' : 'bg-red-500'
  return (
    <div className="border border-gray-100 rounded-xl p-3">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-2xl font-bold text-gray-900 mb-2">{pct}%</p>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: pct + '%' }} />
      </div>
    </div>
  )
}

export default function StudentDetail() {
  const { loanId }    = useParams()
  const { state }     = useLocation()
  const navigate      = useNavigate()
  const [record, setRecord]   = useState(state?.record || null)
  const [loading, setLoading] = useState(!state?.record)
  const [error,   setError]   = useState('')

  // If navigated directly (no state), fetch from batch
  useEffect(() => {
    if (record) return
    setLoading(true)
    batchPredict(SAMPLE_RECORDS)
      .then(res => {
        const found = res.data.results?.find(r => r.loan_id === loanId)
        if (found) setRecord(found)
        else setError('Student record not found.')
      })
      .catch(() => setError('Could not load student data.'))
      .finally(() => setLoading(false))
  }, [loanId])

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <Loader size={24} className="animate-spin text-blue-500" />
    </div>
  )

  if (error || !record) return (
    <div className="p-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 mb-4">
        <ArrowLeft size={14} /> Back
      </button>
      <p className="text-red-600 text-sm">{error || 'Student not found.'}</p>
    </div>
  )

  const p = record.placement_probability
  const radarData = [
    { subject: '3M Place', value: Math.round(p.within_3_months * 100) },
    { subject: '6M Place', value: Math.round(p.within_6_months * 100) },
    { subject: '12M Place',value: Math.round(p.within_12_months * 100) },
    { subject: 'EMI Cover', value: record.repayment_risk.emi_coverage_likely ? 80 : 20 },
    { subject: 'Salary Fit',value: Math.min(100, Math.round((record.expected_salary_range.min_inr / 1000000) * 80)) },
  ]

  return (
    <div className="p-8">
      {/* Back */}
      <button onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-800 mb-6 transition-colors">
        <ArrowLeft size={14} /> Back to list
      </button>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-gray-900">{record.student_id}</h1>
            <RiskBadge level={record.risk_score} />
          </div>
          <p className="text-xs text-gray-400 mt-1 font-mono">{record.loan_id}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400">Salary estimate</p>
          <p className="text-base font-bold text-gray-900">
            ₹{(record.expected_salary_range.min_inr/100000).toFixed(1)}L – ₹{(record.expected_salary_range.max_inr/100000).toFixed(1)}L
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Left: main content */}
        <div className="col-span-2 space-y-4">

          {/* Placement Probabilities */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Placement Probability</h2>
            <div className="grid grid-cols-3 gap-3">
              <ProbBar label="Within 3 months"  value={p.within_3_months} />
              <ProbBar label="Within 6 months"  value={p.within_6_months} />
              <ProbBar label="Within 12 months" value={p.within_12_months} />
            </div>
          </div>

          {/* Risk Summary + Drivers */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-2">Risk Summary</h2>
            <p className="text-sm text-gray-500 mb-4 leading-relaxed">{record.risk_summary}</p>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Top Risk Drivers</p>
            <div className="space-y-1.5">
              {record.top_risk_drivers.map((d, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                  <span className="text-sm text-gray-700">{d}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Actions */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Recommended Actions</h2>
            <div className="space-y-2">
              {record.next_best_actions.map((a, i) => (
                <div key={i} className="flex items-start gap-2">
                  <CheckCircle size={13} className="text-blue-500 mt-0.5 shrink-0" />
                  <span className="text-sm text-gray-600">{a}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Alerts */}
          {record.alerts?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="text-sm font-semibold text-gray-700 mb-3">Active Alerts</h2>
              <div className="space-y-2">
                {record.alerts.map((al, i) => (
                  <div key={i} className={`flex items-start gap-2 px-3 py-2.5 rounded-lg text-sm ${ALERT_COLOR[al.alert_type] || 'bg-gray-50 text-gray-700'}`}>
                    <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                    {al.message}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: radar + repayment */}
        <div className="space-y-4">
          {/* Radar */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-1">Risk Profile</h2>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData} margin={{ top: 8, right: 20, bottom: 8, left: 20 }}>
                <PolarGrid stroke="#f3f4f6" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 9, fill: '#6b7280' }} />
                <Tooltip formatter={v => [v + '%']} />
                <Radar dataKey="value" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.18} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Repayment Risk */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Repayment Risk</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-gray-500 text-xs">EMI coverage</span>
                <span className={`text-xs font-bold ${record.repayment_risk.emi_coverage_likely ? 'text-green-600' : 'text-red-600'}`}>
                  {record.repayment_risk.emi_coverage_likely ? '✓ Likely' : '✗ At Risk'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 text-xs">Risk in</span>
                <span className="text-xs font-bold text-gray-800">{record.repayment_risk.months_to_first_payment_risk} months</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 text-xs">Min salary</span>
                <span className="text-xs font-bold text-gray-800">₹{(record.expected_salary_range.min_inr/100000).toFixed(1)}L/yr</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 text-xs">Max salary</span>
                <span className="text-xs font-bold text-gray-800">₹{(record.expected_salary_range.max_inr/100000).toFixed(1)}L/yr</span>
              </div>
              <div className="pt-2 border-t border-gray-100">
                <p className="text-xs text-gray-500 leading-relaxed">{record.repayment_risk.recommendation}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}