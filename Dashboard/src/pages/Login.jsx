import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, Loader, Eye, EyeOff } from 'lucide-react'
import { authLogin } from '../lib/api.ts'

const DEMOS = [
  { email: 'lender@bank.com', password: 'lender123', role: 'Lender' },
  { email: 'admin@bank.com',  password: 'admin123',  role: 'Admin'  },
]

export default function Login() {
  const navigate = useNavigate()
  const [email,    setEmail]    = useState('lender@bank.com')
  const [password, setPassword] = useState('lender123')
  const [showPass, setShowPass] = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const res = await authLogin(email, password)
      localStorage.setItem('token', res.data.access_token)
      localStorage.setItem('user', JSON.stringify({
        name: res.data.name, role: res.data.role, email,
      }))
      navigate('/portfolio')
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed. Check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-600 rounded-2xl mb-3 shadow-lg">
            <Activity size={22} className="text-white" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">
              CareerPulse
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">AI-powered Education Loan Portfolio Management</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-gray-800 mb-5">Sign in to your account</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Email address</label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)} required
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-800
                           focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                placeholder="you@bank.com"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)} required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 pr-10 text-sm text-gray-800
                             focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
                <button type="button" onClick={() => setShowPass(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 text-white
                         text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-60
                         disabled:cursor-not-allowed transition-colors shadow-sm">
              {loading ? <><Loader size={14} className="animate-spin" /> Signing in…</> : 'Sign in'}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-5 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-400 mb-2 font-medium">Quick demo access</p>
            <div className="space-y-1">
              {DEMOS.map(d => (
                <button key={d.email} onClick={() => { setEmail(d.email); setPassword(d.password) }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left">
                  <span className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold text-blue-700 shrink-0">
                    {d.role[0]}
                  </span>
                  <div>
                    <span className="text-xs font-medium text-gray-700">{d.role}</span>
                    <span className="text-xs text-gray-400 ml-2">{d.email}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}