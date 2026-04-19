import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader, RefreshCw } from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import StatCard from '../components/StatCard'
import RiskBadge from '../components/temp'
import { portfolioSummary, batchPredict } from '../lib/api.ts'
import { SAMPLE_RECORDS } from '../lib/mockData'

const COLORS = { Low: '#16a34a', Medium: '#d97706', High: '#dc2626' }
const HEALTH_STYLE = {
  Healthy:  'text-green-700 bg-green-50 border border-green-200',
  Watch:    'text-amber-700 bg-amber-50 border border-amber-200',
  'At Risk':'text-red-700 bg-red-50 border border-red-200',
}

export default function Portfolio() {
  const navigate = useNavigate()
  const [summary,  setSummary]  = useState(null)
  const [details,  setDetails]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState('')

  const load = async () => {
    setLoading(true); setError('')
    try {
      const [sumRes, batchRes] = await Promise.all([
        portfolioSummary(SAMPLE_RECORDS),
        batchPredict(SAMPLE_RECORDS),
      ])
      setSummary(sumRes.data)
      setDetails(batchRes.data.results || [])
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not load portfolio. Is the API running?')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <Loader size={28} className="animate-spin text-blue-500 mx-auto mb-2" />
        <p className="text-sm text-gray-500">Loading portfolio from API…</p>
      </div>
    </div>
  )

  if (error) return (
    <div className="p-8">
      <div className="bg-red-50 border border-red-200 rounded-xl p-5 flex items-start gap-3">
        <div>
          <p className="text-sm font-medium text-red-700">Failed to load portfolio</p>
          <p className="text-xs text-red-500 mt-1">{error}</p>
          <button onClick={load} className="mt-3 text-xs text-red-700 underline flex items-center gap-1">
            <RefreshCw size={11} /> Retry
          </button>
        </div>
      </div>
    </div>
  )

  if (!summary) return null

  const pieData = Object.entries(summary.risk_breakdown).map(([name, value]) => ({ name, value }))
  const barData = [
    { label: '3 months',  prob: Math.round(summary.avg_placement_prob_3m * 100) },
    { label: '6 months',  prob: Math.round(summary.avg_placement_prob_6m * 100) },
    { label: '12 months', prob: 94 },
  ]
  const highRisk = details.filter(d => d.risk_score === 'High')

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Portfolio Overview</h1>
          <p className="text-sm text-gray-500 mt-0.5">{summary.total_loans} active education loans · Live API data</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${HEALTH_STYLE[summary.portfolio_health]}`}>
            {summary.portfolio_health}
          </span>
          <button onClick={load} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Loans"       value={summary.total_loans} color="blue" />
        <StatCard label="High Risk"         value={summary.risk_breakdown.High}  sub="need attention" color="red" />
        <StatCard label="Avg Salary (Est.)" value={`₹${(summary.avg_predicted_salary_inr/100000).toFixed(1)}L`} sub="per annum" color="green" />
        <StatCard label="Placed by 6 mo."  value={`${Math.round(summary.avg_placement_prob_6m * 100)}%`} sub="avg probability" color="blue" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Risk Breakdown</h2>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width={150} height={150}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={42} outerRadius={68} dataKey="value" paddingAngle={3}>
                  {pieData.map(e => <Cell key={e.name} fill={COLORS[e.name]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [v + ' loans', n]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2.5">
              {pieData.map(({ name, value }) => (
                <div key={name} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[name] }} />
                  <span className="text-sm text-gray-600 w-14">{name}</span>
                  <span className="text-sm font-semibold text-gray-900">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Avg Placement Probability</h2>
          <ResponsiveContainer width="100%" height={148}>
            <BarChart data={barData} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} domain={[0, 100]} unit="%" axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => [v + '%', 'Avg Probability']} />
              <Bar dataKey="prob" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* High Risk Loans Table */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">High Risk Loans</h2>
          <span className="text-xs text-gray-400">{highRisk.length} flagged</span>
        </div>
        {highRisk.length === 0
          ? <p className="px-5 py-8 text-center text-sm text-gray-400">No high-risk loans 🎉</p>
          : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {['Loan ID','Student','Risk','3M Prob','6M Prob','Salary Range','EMI','Action'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {highRisk.map(a => (
                  <tr key={a.loan_id}
                    className="border-b border-gray-50 hover:bg-blue-50/40 cursor-pointer transition-colors"
                    onClick={() => navigate(`/student/${a.loan_id}`, { state: { record: a } })}>
                    <td className="px-5 py-3 font-mono text-xs text-gray-500">{a.loan_id}</td>
                    <td className="px-5 py-3 font-medium text-gray-800">{a.student_id}</td>
                    <td className="px-5 py-3"><RiskBadge level={a.risk_score} /></td>
                    <td className="px-5 py-3 text-gray-600">{Math.round(a.placement_probability.within_3_months*100)}%</td>
                    <td className="px-5 py-3 text-gray-600">{Math.round(a.placement_probability.within_6_months*100)}%</td>
                    <td className="px-5 py-3 text-xs text-gray-600">
                      ₹{(a.expected_salary_range.min_inr/100000).toFixed(1)}L – ₹{(a.expected_salary_range.max_inr/100000).toFixed(1)}L
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-semibold ${a.repayment_risk.emi_coverage_likely ? 'text-green-600' : 'text-red-600'}`}>
                        {a.repayment_risk.emi_coverage_likely ? '✓ OK' : '✗ Risk'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-blue-600 font-medium hover:text-blue-800">View →</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        }
      </div>
    </div>
  )
}