import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import Flyttehjelp from './pages/Flyttehjelp'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/enterprise/onboarding" element={<Onboarding />} />
        <Route path="/enterprise/dashboard" element={<Dashboard />} />
        <Route path="/admin/flyttehjelp/:kundeId" element={<Flyttehjelp />} />
      </Routes>
    </BrowserRouter>
  )
}
