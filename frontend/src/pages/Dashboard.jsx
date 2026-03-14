import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getDashboard } from '../api'

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getDashboard()
      .then(res => setData(res.data))
      .catch(() => setError('Failed to load dashboard. Make sure the backend is running.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-center py-20 text-gray-500 text-lg">Loading...</div>
  if (error) return <div className="text-center py-20 text-red-500">{error}</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Today's Summary</h1>
        <span className="text-sm text-gray-500">{new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Transactions" value={data.today.transaction_count} color="bg-blue-600" icon="📋" />
        <StatCard label="Chickens Sold" value={data.today.total_chickens.toLocaleString()} color="bg-orange-500" icon="🐓" />
        <StatCard label="Total Weight" value={`${data.today.total_weight} Kg`} color="bg-green-600" icon="⚖️" />
        <StatCard label="Revenue" value={`Rs. ${data.today.total_revenue.toLocaleString()}`} color="bg-purple-600" icon="💰" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800">Recent Transactions</h2>
          <Link to="/loading" className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800 transition-colors">
            + New Loading
          </Link>
        </div>

        {data.recent_transactions.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-4xl mb-3">📭</p>
            <p>No transactions yet. Start a new loading!</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {data.recent_transactions.map(tx => (
              <Link key={tx.id} to={`/receipt/${tx.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors">
                <div>
                  <div className="font-semibold text-gray-800">{tx.buyer_name}</div>
                  <div className="text-sm text-gray-500">Truck: {tx.truck_number || '-'} &middot; {tx.date} {tx.time}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-green-700">Rs. {tx.total_amount.toLocaleString()}</div>
                  <div className="text-sm text-gray-500">{tx.total_weight} Kg &middot; {tx.total_boxes} boxes</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function StatCard({ label, value, color, icon }) {
  return (
    <div className={`${color} text-white rounded-xl p-4 shadow-sm`}>
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-2xl font-bold leading-tight">{value}</div>
      <div className="text-sm opacity-90 mt-1">{label}</div>
    </div>
  )
}
