import { useState } from 'react'
import { Loader, RefreshCw } from 'lucide-react'
import RiskBadge from '../components/temp'
import { predictSingle } from '../lib/api.ts'
import { DEMO_PROFILE } from '../lib/mockData'

const COURSE_TYPES   = ['Engineering','MBA','Nursing','Arts','Science','Commerce','Other']
const INSTITUTE_TIERS = ['Tier1','Tier2','Tier3']

const FIELD_GROUPS = [
  {
    title: 'Academic Profile',
    fields: [
      { label:'Course Type',          name:'course_type',                  type:'select', options: COURSE_TYPES },
      { label:'Institute Tier',       name:'institute_tier',               type:'select', options: INSTITUTE_TIERS },
      { label:'CGPA (0–10)',          name:'cgpa',                         step:'0.1', min:0, max:10 },
      { label:'Academic Consistency', name:'academic_consistency',         step:'0.01',min:0, max:1,  hint:'0=very consistent' },
      { label:'Internship Months',    name:'internship_months',            step:'0.5', min:0 },
      { label:'Employer Type (0/1/2)',name:'internship_employer_type',     step:'1',   min:0, max:2,  hint:'0=none 1=startup 2=MNC' },
      { label:'Skill Certifications', name:'skill_certifications',         step:'1',   min:0 },
    ],
  },
  {
    title: 'Institute Data',
    fields: [
      { label:'Historic 3M Rate',    name:'historic_placement_rate_3m',   step:'0.01',min:0, max:1 },
      { label:'Historic 6M Rate',    name:'historic_placement_rate_6m',   step:'0.01',min:0, max:1 },
      { label:'Historic 12M Rate',   name:'historic_placement_rate_12m',  step:'0.01',min:0, max:1 },
      { label:'Avg Salary (INR)',    name:'historic_avg_salary',          step:'1000',min:0 },
      { label:'Placement Cell',      name:'placement_cell_activity',      step:'0.01',min:0, max:1 },
      { label:'Recruiter Activity',  name:'recruiter_participation',      step:'0.01',min:0, max:1 },
    ],
  },
  {
    title: 'Market Signals',
    fields: [
      { label:'Field Job Demand',    name:'field_job_demand_score',       step:'0.01',min:0, max:1 },
      { label:'Region Job Density',  name:'region_job_density',           step:'0.01',min:0, max:1 },
      { label:'Sector Trend',        name:'sector_hiring_trend',          step:'0.01',min:-1,max:1,  hint:'-1=declining +1=growing' },
      { label:'Macro Score',         name:'macro_economic_score',         step:'0.01',min:0, max:1 },
    ],
  },
  {
    title: 'Real-Time Signals (optional)',
    fields: [
      { label:'Job Portal Activity',  name:'job_portal_activity',          step:'0.01',min:0, max:1 },
      { label:'Interview Progress',   name:'interview_pipeline_progress',  step:'0.01',min:0, max:1 },
      { label:'Resume Updated (0/1)', name:'resume_updated_recently',      step:'1',   min:0, max:1 },
    ],
  },
]

const ProbBar = ({ label, value }) => {
  const pct = Math.round(value * 100)
  const color = pct >= 60 ? 'bg-green-500' : pct >= 35 ? 'bg-amber-500' : 'bg-red-500'
  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="text-xs text-gray-500">{label}</span>
        <span className="text-xs font-bold text-gray-800">{pct}%</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: pct + '%' }} />
      </div>
    </div>
  )
}

export default function Predict() {
  const [form,    setForm]    = useState({ ...DEMO_PROFILE })
  const [result,  setResult]  = useState(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  const set = e => {
    const { name, value, type } = e.target
    setForm(f => ({ ...f, [name]: type === 'number' ? parseFloat(value) || 0 : value }))
  }

  const handleSubmit = async () => {
    setLoading(true); setError(''); setResult(null)
    try {
      const res = await predictSingle(form)
      setResult(res.data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Prediction failed. Is the API running on :8000?')
    } finally {
      setLoading(false)
    }
  }

  const reset = () => { setForm({ ...DEMO_PROFILE }); setResult(null); setError('') }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Single Predict</h1>
          <p className="text-sm text-gray-500 mt-0.5">Enter a student profile and get instant placement risk from the live API</p>
        </div>
        <button onClick={reset} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
          <RefreshCw size={11} /> Reset to demo
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Form */}
        <div className="col-span-2 space-y-5">
          {FIELD_GROUPS.map(group => (
            <div key={group.title} className="bg-white rounded-xl border border-gray-200 p-5">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">{group.title}</p>
              <div className="grid grid-cols-3 gap-3">
                {group.fields.map(f => (
                  <div key={f.name}>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      {f.label}
                      {f.hint && <span className="text-gray-400 font-normal ml-1">({f.hint})</span>}
                    </label>
                    {f.type === 'select'
                      ? (
                        <select name={f.name} value={form[f.name]} onChange={set}
                          className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm text-gray-800
                                     focus:outline-none focus:ring-2 focus:ring-blue-500 transition">
                          {f.options.map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                      ) : (
                        <input type="number" name={f.name} value={form[f.name]}
                          onChange={set} step={f.step} min={f.min} max={f.max}
                          className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm text-gray-800
                                     focus:outline-none focus:ring-2 focus:ring-blue-500 transition" />
                      )
                    }
                  </div>
                ))}
              </div>
            </div>
          ))}

          <button onClick={handleSubmit} disabled={loading}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white text-sm font-semibold
                       rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed
                       transition-colors shadow-sm w-full justify-center">
            {loading ? <><Loader size={14} className="animate-spin" /> Predicting…</> : '🔍 Run Prediction'}
          </button>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
        </div>

        {/* Results panel */}
        <div className="space-y-4">
          {result ? (
            <>
              {/* Risk score */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-gray-700">Result</h2>
                  <RiskBadge level={result.risk_score} />
                </div>
                <div className="space-y-3">
                  <ProbBar label="Within 3 months"  value={result.placement_probability.within_3_months} />
                  <ProbBar label="Within 6 months"  value={result.placement_probability.within_6_months} />
                  <ProbBar label="Within 12 months" value={result.placement_probability.within_12_months} />
                </div>
              </div>

              {/* Salary */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h2 className="text-sm font-semibold text-gray-700 mb-3">Salary Estimate</h2>
                <div className="flex justify-between text-sm">
                  <div>
                    <p className="text-xs text-gray-400">Minimum</p>
                    <p className="font-bold text-gray-800">₹{(result.expected_salary_range.min_inr/100000).toFixed(1)}L</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Maximum</p>
                    <p className="font-bold text-gray-800">₹{(result.expected_salary_range.max_inr/100000).toFixed(1)}L</p>
                  </div>
                </div>
              </div>

              {/* Risk summary + drivers */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h2 className="text-sm font-semibold text-gray-700 mb-2">Risk Summary</h2>
                <p className="text-xs text-gray-500 mb-3 leading-relaxed">{result.risk_summary}</p>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Top Risk Drivers</p>
                {result.top_risk_drivers.map((d, i) => (
                  <div key={i} className="flex items-center gap-2 mb-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                    <span className="text-xs text-gray-600">{d}</span>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h2 className="text-sm font-semibold text-gray-700 mb-3">Recommended Actions</h2>
                <div className="space-y-2">
                  {result.next_best_actions.map((a, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-blue-700 bg-blue-50 rounded-lg px-3 py-2">
                      <span className="shrink-0 mt-0.5">→</span>{a}
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 p-10 text-center">
              <p className="text-sm text-gray-400">Results will appear here</p>
              <p className="text-xs text-gray-300 mt-1">after you run the prediction</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}