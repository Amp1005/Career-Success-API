import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Portfolio from './pages/Portfolio'
import Alerts from './pages/Alerts'
import BatchUpload from './pages/BatchUpload'
import StudentDetail from './pages/StudentDetail'
import Predict from './pages/Predict'
import Login from './pages/Login'

// function PrivateRoute({ children }) {
//   const token = localStorage.getItem('token')
//   return token ? children : <Navigate to="/login" replace />
// }
function PrivateRoute({ children }) {
  return children; // bypass auth
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Navigate to="/portfolio" replace />} />
          <Route path="portfolio"       element={<Portfolio />} />
          <Route path="alerts"          element={<Alerts />} />
          <Route path="batch"           element={<BatchUpload />} />
          <Route path="predict"         element={<Predict />} />
          <Route path="student/:loanId" element={<StudentDetail />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}