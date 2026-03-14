import { Link, useLocation } from 'react-router-dom'

export default function Navbar() {
  const location = useLocation()
  const active = 'bg-white text-blue-800'
  const inactive = 'text-white hover:bg-blue-700'

  return (
    <nav className="bg-blue-800 text-white shadow-lg">
      <div className="container mx-auto px-4 max-w-4xl flex items-center justify-between py-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🐔</span>
          <span className="font-bold text-xl">Poultry Farm</span>
        </div>
        <div className="flex gap-1">
          <Link to="/dashboard" className={`px-4 py-2 rounded-lg font-medium transition-colors ${location.pathname === '/dashboard' ? active : inactive}`}>
            Dashboard
          </Link>
          <Link to="/loading" className={`px-4 py-2 rounded-lg font-medium transition-colors ${location.pathname === '/loading' ? active : inactive}`}>
            New Loading
          </Link>
        </div>
      </div>
    </nav>
  )
}
