import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import LoadingForm from './pages/LoadingForm'
import ReceiptPage from './pages/ReceiptPage'

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main className="container mx-auto px-4 py-6 max-w-4xl">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/loading" element={<LoadingForm />} />
            <Route path="/receipt/:id" element={<ReceiptPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
