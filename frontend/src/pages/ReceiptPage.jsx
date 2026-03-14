import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getTransaction, getReceiptPDF } from '../api'

export default function ReceiptPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [tx, setTx] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    getTransaction(id)
      .then(res => setTx(res.data))
      .catch(() => setError('Receipt not found.'))
      .finally(() => setLoading(false))
  }, [id])

  const downloadPDF = async () => {
    setDownloading(true)
    try {
      const res = await getReceiptPDF(id)
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `receipt_TXN${String(id).padStart(4, '0')}_${tx.date}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      alert('Failed to download PDF. Please try again.')
    } finally {
      setDownloading(false)
    }
  }

  const shareWhatsApp = () => {
    const num = String(id).padStart(4, '0')
    const msg =
      `*Green Valley Poultry Farm*\n` +
      `Receipt No: TXN-${num}\n` +
      `Date: ${tx.date}  Time: ${tx.time}\n\n` +
      `*Buyer:* ${tx.buyer_name}\n` +
      `*Truck:* ${tx.truck_number || '-'}\n\n` +
      `Total Boxes: ${tx.total_boxes}\n` +
      `Total Chickens: ${tx.total_chickens}\n` +
      `Total Weight: ${tx.total_weight} Kg\n` +
      `Price per Kg: Rs. ${tx.price_per_kg}\n` +
      `*TOTAL AMOUNT: Rs. ${tx.total_amount.toLocaleString()}*\n\n` +
      `Thank you for your business!`
    const phone = tx.buyer_phone ? tx.buyer_phone.replace(/\D/g, '') : ''
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  if (loading) return <div className="text-center py-20 text-gray-500 text-lg">Loading receipt...</div>
  if (error) return <div className="text-center py-20 text-red-500">{error}</div>

  return (
    <div>
      <div className="flex gap-3 mb-5">
        <button onClick={() => navigate('/dashboard')} className="flex-1 border border-gray-300 text-gray-700 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors">
          ← Dashboard
        </button>
        <button onClick={() => navigate('/loading')} className="flex-1 bg-blue-700 text-white font-medium py-3 rounded-xl hover:bg-blue-800 transition-colors">
          + New Loading
        </button>
      </div>

      {/* Receipt Card */}
      <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
        {/* Header */}
        <div className="bg-blue-800 text-white px-6 py-5 text-center">
          <div className="text-3xl mb-1">🐔</div>
          <h1 className="text-2xl font-bold">Green Valley Poultry Farm</h1>
          <p className="text-blue-200 text-sm mt-1">Chicken Loading Receipt</p>
        </div>
        <div className="bg-blue-50 px-6 py-2 text-center border-b border-blue-100">
          <span className="text-blue-700 font-semibold">Receipt No: TXN-{String(id).padStart(4, '0')}</span>
        </div>

        <div className="p-6">
          {/* Info Grid */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 mb-6 text-sm">
            <Info label="Date" value={tx.date} />
            <Info label="Time" value={tx.time} />
            <Info label="Buyer Name" value={tx.buyer_name} />
            <Info label="Truck No." value={tx.truck_number || '-'} />
            <Info label="Phone" value={tx.buyer_phone || '-'} />
            <Info label="Price / Kg" value={`Rs. ${tx.price_per_kg}`} />
          </div>

          {/* Box Table */}
          <div className="border border-gray-200 rounded-lg overflow-hidden mb-5">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-blue-800 text-white">
                  <th className="py-3 px-4 text-left font-semibold">Box #</th>
                  <th className="py-3 px-4 text-center font-semibold">Chickens</th>
                  <th className="py-3 px-4 text-right font-semibold">Weight (Kg)</th>
                </tr>
              </thead>
              <tbody>
                {tx.boxes.map((box, i) => (
                  <tr key={box.id} className={i % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                    <td className="py-3 px-4 font-medium">{box.box_number}</td>
                    <td className="py-3 px-4 text-center">{box.chicken_count}</td>
                    <td className="py-3 px-4 text-right">{box.weight.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <tbody>
                <TotalRow label="Total Boxes" value={tx.total_boxes} />
                <TotalRow label="Total Chickens" value={tx.total_chickens} />
                <TotalRow label="Total Weight" value={`${tx.total_weight} Kg`} />
                <TotalRow label="Price per Kg" value={`Rs. ${tx.price_per_kg}`} />
                <tr className="bg-blue-800 text-white">
                  <td className="py-4 px-5 font-bold text-base">TOTAL AMOUNT</td>
                  <td className="py-4 px-5 text-right font-bold text-xl">Rs. {tx.total_amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6 py-4 text-center text-gray-400 text-sm border-t border-gray-100">
          Thank you for your business!
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-3 mt-5">
        <button
          onClick={downloadPDF}
          disabled={downloading}
          className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white font-bold py-4 rounded-xl text-lg transition-colors shadow"
        >
          {downloading ? 'Generating...' : '📄 Download PDF'}
        </button>
        <button
          onClick={shareWhatsApp}
          className="flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl text-lg transition-colors shadow"
        >
          💬 WhatsApp
        </button>
      </div>
    </div>
  )
}

function Info({ label, value }) {
  return (
    <div>
      <div className="text-xs text-gray-500 uppercase tracking-wide">{label}</div>
      <div className="font-semibold text-gray-800">{value}</div>
    </div>
  )
}

function TotalRow({ label, value }) {
  return (
    <tr className="border-b border-gray-100 even:bg-gray-50">
      <td className="py-3 px-5 text-gray-600">{label}</td>
      <td className="py-3 px-5 text-right font-semibold text-gray-800">{value}</td>
    </tr>
  )
}
