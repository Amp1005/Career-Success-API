import { useState, useRef } from 'react'
import { Upload, FileText, CheckCircle, XCircle, Loader, Download } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import RiskBadge from '../components/temp.jsx'
import { batchPredict } from '../lib/api.ts'
import { SAMPLE_CSV, SAMPLE_RECORDS } from '../lib/mockData'

function parseCSV(text) {
  const [headerLine, ...rows] = text.trim().split('\n')
  const headers = headerLine.split(',').map(h => h.trim())
  return rows.map(row => {
    const vals = row.split(',').map(v => v.trim())
    const obj  = {}
    headers.forEach((h, i) => { obj[h] = vals[i] })

    const num = k => parseFloat(obj[k]) || 0
    const str = k => obj[k] || ''

    return {
      student_id: str('student_id'),
      loan: {
        loan_id:          str('loan_id'),
        loan_amount_inr:  num('loan_amount_inr'),
        monthly_emi_inr:  num('monthly_emi_inr'),
        graduation_month: str('graduation_month'),
      },
      profile: {
        course_type:                  str('course_type'),
        cgpa:                         num('cgpa'),
        academic_consistency:         num('academic_consistency'),
        internship_months:            num('internship_months'),
        internship_employer_type:     parseInt(obj['internship_employer_type']) || 0,
        skill_certifications:         parseInt(obj['skill_certifications']) || 0,
        institute_tier:               str('institute_tier'),
        historic_placement_rate_3m:   num('historic_placement_rate_3m'),
        historic_placement_rate_6m:   num('historic_placement_rate_6m'),
        historic_placement_rate_12m:  num('historic_placement_rate_12m'),
        historic_avg_salary:          num('historic_avg_salary'),
        placement_cell_activity:      num('placement_cell_activity'),
        recruiter_participation:      num('recruiter_participation'),
        field_job_demand_score:       num('field_job_demand_score'),
        region_job_density:           num('region_job_density'),
        sector_hiring_trend:          num('sector_hiring_trend'),
        macro_economic_score:         num('macro_economic_score'),
      },
    }
  })
}

export default function BatchUpload() {
  const navigate = useNavigate()
  const [file,    setFile]    = useState(null)
  const [status,  setStatus]  = useState('idle')
  const [result,  setResult]  = useState(null)
  const [error,   setError]   = useState('')
  const [filter,  setFilter]  = useState('All')
  const inputRef = useRef()

  const handleFile = f => { setFile(f); setStatus('idle'); setResult(null); setError('') }
  const onDrop     = e => { e.preventDefault(); handleFile(e.dataTransfer.files[0]) }

  const handleSubmit = async () => {
    if (!file) return
    setStatus('loading'); setError('')
    try {
      const text    = await file.text()
      const records = parseCSV(text)
      if (records.length === 0) throw new Error('CSV has no data rows.')
      if (records.length > 500) throw new Error('Batch limit is 500 records.')
      const res = await batchPredict(records)
      setResult(res.data)
      setStatus('done')
    } catch (e) {
      setError(e.response?.data?.detail || e.message || 'Batch prediction failed.')
      setStatus('error')
    }
  }

  // Demo with built-in sample records
  const runDemo = async () => {
    setFile({ name: 'demo_sample.csv', size: 1200 })
    setStatus('loading'); setError('')
    try {
      const res = await batchPredict(SAMPLE_RECORDS)
      setResult(res.data); setStatus('done')
    } catch (e) {
      setError(e.response?.data?.detail || 'Demo failed. Is the API running?')
      setStatus('error')
    }
  }

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = 'sample_batch.csv'; a.click()
  }

  const filtered = result?.results
    ? (filter === 'All' ? result.results : result.results.filter(r => r.risk_score === filter))
    : []

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Batch Upload</h1>
        <p className="text-sm text-gray-500 mt-0.5">Upload a CSV of student loan records to score your full portfolio via live API</p>
      </div>

      {/* Upload box */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-4">
        <div onDrop={onDrop} onDragOver={e => e.preventDefault()}
          onClick={() => inputRef.current.click()}
          className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
            file ? 'border-blue-300 bg-blue-50/50' : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
          }`}>
          <input ref={inputRef} type="file" accept=".csv" className="hidden"
            onChange={e => handleFile(e.target.files[0])} />
          {file
            ? <div className="flex flex-col items-center gap-2">
                <FileText size={30} className="text-blue-500" />
                <p className="text-sm font-medium text-gray-800">{file.name}</p>
                <p className="text-xs text-gray-400">{typeof file.size === 'number' ? (file.size/1024).toFixed(1) + ' KB' : 'demo'}</p>
              </div>
            : <div className="flex flex-col items-center gap-2">
                <Upload size={30} className="text-gray-300" />
                <p className="text-sm text-gray-500">Drop your CSV here or <span className="text-blue-600 font-medium">browse</span></p>
                <p className="text-xs text-gray-400">Up to 500 records per batch</p>
              </div>
          }
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          <button onClick={handleSubmit} disabled={!file || status === 'loading'}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium
                       rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            {status === 'loading'
              ? <><Loader size={13} className="animate-spin" /> Processing…</>
              : 'Run Batch Predict'}
          </button>
          <button onClick={runDemo} disabled={status === 'loading'}
            className="flex items-center gap-2 px-4 py-2 border border-blue-200 text-blue-700 text-sm
                       rounded-lg hover:bg-blue-50 disabled:opacity-50 transition-colors">
            Try Demo (5 records)
          </button>
          <button onClick={downloadSample}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-600 text-sm
                       rounded-lg hover:bg-gray-50 transition-colors ml-auto">
            <Download size={13} /> Sample CSV
          </button>
        </div>

        {status === 'error' && (
          <div className="flex items-center gap-2 mt-3 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
            <XCircle size={14} className="shrink-0" /> {error}
          </div>
        )}
      </div>

      {/* Results */}
      {status === 'done' && result && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-4 gap-3 mb-4">
            {[
              { label:'Total',       value: result.total,               color:'text-gray-900' },
              { label:'Low Risk',    value: result.low_risk,            color:'text-green-600' },
              { label:'Medium Risk', value: result.medium_risk,         color:'text-amber-600' },
              { label:'High Risk',   value: result.high_risk,           color:'text-red-600' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{label}</p>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Portfolio alerts */}
          {result.portfolio_alerts?.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4 space-y-1.5">
              {result.portfolio_alerts.map((a, i) => (
                <p key={i} className="text-sm text-amber-800 flex items-start gap-2">
                  <span className="shrink-0">⚠</span>{a}
                </p>
              ))}
            </div>
          )}

          {/* Results table */}
          <div className="bg-white rounded-xl border border-gray-200">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle size={14} className="text-green-500" />
                <span className="text-sm font-semibold text-gray-700">Results ({filtered.length})</span>
              </div>
              <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                {['All','High','Medium','Low'].map(f => (
                  <button key={f} onClick={() => setFilter(f)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      filter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}>{f}</button>
                ))}
              </div>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {['Loan ID','Student','Risk','3M','6M','Salary Est.','EMI OK','Detail'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r.loan_id}
                    className="border-b border-gray-50 hover:bg-blue-50/30 cursor-pointer transition-colors"
                    onClick={() => navigate(`/student/${r.loan_id}`, { state: { record: r } })}>
                    <td className="px-5 py-3 font-mono text-xs text-gray-500">{r.loan_id}</td>
                    <td className="px-5 py-3 font-medium text-gray-800">{r.student_id}</td>
                    <td className="px-5 py-3"><RiskBadge level={r.risk_score} /></td>
                    <td className="px-5 py-3 text-gray-600">{Math.round(r.placement_probability.within_3_months*100)}%</td>
                    <td className="px-5 py-3 text-gray-600">{Math.round(r.placement_probability.within_6_months*100)}%</td>
                    <td className="px-5 py-3 text-xs text-gray-600">
                      ₹{(r.expected_salary_range.min_inr/100000).toFixed(1)}L–₹{(r.expected_salary_range.max_inr/100000).toFixed(1)}L
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-semibold ${r.repayment_risk.emi_coverage_likely ? 'text-green-600' : 'text-red-600'}`}>
                        {r.repayment_risk.emi_coverage_likely ? '✓' : '✗'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-blue-600 font-medium">View →</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}