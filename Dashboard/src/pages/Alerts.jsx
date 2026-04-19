import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, AlertCircle, Info, Loader, RefreshCw } from 'lucide-react'
import RiskBadge from '../components/temp'
import { batchPredict } from '../lib/api.ts'
import { SAMPLE_RECORDS } from '../lib/mockData'

const ICON  = { High: AlertTriangle, Medium: AlertCircle, Low: Info }
const COLOR = { High: 'text-red-500',  Medium: 'text-amber-500', Low: 'text-blue-500' }
const ALERT_COLOR = {
  HIGH_RISK_PLACEMENT:    'bg-red-50 text-red-700 border border-red-200',
  SALARY_BELOW_EMI_THRESHOLD: 'bg-red-50 text-red-700 border border-red-200',
  NO_PLACEMENT_6_MONTHS:  'bg-amber-50 text-amber-700 border border-amber-200',
}

export default function Alerts() {
  const navigate = useNavigate()
  const [data,    setData]    = useState([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
  const [filter,  setFilter]  = useState('All')

  const load = async () => {
    setLoading(true); setError('')
    try {
      const res = await batchPredict(SAMPLE_RECORDS)
      setData(res.data.results || [])
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to load alerts.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = filter === 'All' ? data : data.filter(d => d.risk_score === filter)
  const withAlerts = filtered.filter(d => d.alerts?.length > 0)

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <Loader size={24} className="animate-spin text-blue-500" />
    </div>
  )

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Risk Alerts</h1>
          <p className="text-sm text-gray-500 mt-0.5">{withAlerts.length} loans with active alerts · Live from API</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            {['All','High','Medium','Low'].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  filter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}>{f}</button>
            ))}
          </div>
          <button onClick={load} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 text-sm text-red-700">{error}</div>
      )}

      {withAlerts.length === 0 && !loading && (
        <div className="text-center py-16 text-gray-400">
          <AlertTriangle size={32} className="mx-auto mb-2 opacity-30" />
          <p className="text-sm">No alerts for this filter</p>
        </div>
      )}

      <div className="space-y-3">
        {withAlerts.map(a => {
          const Icon = ICON[a.risk_score] || Info
          return (
            <div key={a.loan_id}
              className="bg-white rounded-xl border border-gray-200 p-5 hover:border-gray-300 cursor-pointer transition-all hover:shadow-sm"
              onClick={() => navigate(`/student/${a.loan_id}`, { state: { record: a } })}>

              {/* Top row */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Icon size={17} className={`mt-0.5 shrink-0 ${COLOR[a.risk_score]}`} />
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-mono text-xs text-gray-400">{a.loan_id}</span>
                      <span className="text-gray-200">·</span>
                      <span className="text-sm font-medium text-gray-800">{a.student_id}</span>
                      <RiskBadge level={a.risk_score} />
                    </div>
                    <p className="text-sm text-gray-600 leading-snug">{a.risk_summary}</p>

                    {/* Alert type badges */}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {a.alerts.map((al, i) => (
                        <span key={i} className={`text-xs px-2 py-0.5 rounded-full font-medium ${ALERT_COLOR[al.alert_type] || 'bg-gray-100 text-gray-600'}`}>
                          {al.alert_type.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right stats */}
                <div className="text-right shrink-0 space-y-1">
                  <p className="text-xs text-gray-400">Placement probability</p>
                  <div className="flex gap-3 text-sm justify-end">
                    <span className="text-gray-500 text-xs">3m: <b className="text-gray-800">{Math.round(a.placement_probability.within_3_months*100)}%</b></span>
                    <span className="text-gray-500 text-xs">6m: <b className="text-gray-800">{Math.round(a.placement_probability.within_6_months*100)}%</b></span>
                  </div>
                  <p className="text-xs">
                    EMI: <span className={`font-semibold ${a.repayment_risk.emi_coverage_likely ? 'text-green-600' : 'text-red-600'}`}>
                      {a.repayment_risk.emi_coverage_likely ? 'Covered' : 'At Risk'}
                    </span>
                  </p>
                </div>
              </div>

              {/* Actions */}
              {a.next_best_actions?.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex flex-wrap gap-1.5">
                    {a.next_best_actions.slice(0, 3).map((action, i) => (
                      <span key={i} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-100">
                        {action}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}