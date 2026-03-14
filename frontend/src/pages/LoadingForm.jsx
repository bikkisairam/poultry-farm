import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { createTransaction, getBuyers } from '../api'

let _uid = 1
const newBox = () => ({ _id: _uid++, chicken_count: 10, weight: '', isCustom: false })

export default function LoadingForm() {
  const navigate = useNavigate()
  const [buyer, setBuyer] = useState({ name: '', phone: '', truck_number: '' })
  const [pricePerKg, setPricePerKg] = useState('')
  const [boxes, setBoxes] = useState([newBox()])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [showSug, setShowSug] = useState(false)

  const totalBoxes = boxes.length
  const totalChickens = boxes.reduce((s, b) => s + (parseInt(b.chicken_count) || 0), 0)
  const totalWeight = boxes.reduce((s, b) => s + (parseFloat(b.weight) || 0), 0)
  const totalAmount = totalWeight * (parseFloat(pricePerKg) || 0)

  useEffect(() => {
    if (buyer.name.length < 2) { setSuggestions([]); return }
    const t = setTimeout(() => {
      getBuyers(buyer.name).then(r => { setSuggestions(r.data.slice(0, 5)); setShowSug(true) })
    }, 300)
    return () => clearTimeout(t)
  }, [buyer.name])

  const selectBuyer = (b) => {
    setBuyer({ name: b.name, phone: b.phone || '', truck_number: b.truck_number || '' })
    setShowSug(false)
  }

  const addBox = () => setBoxes(prev => [...prev, newBox()])

  const removeBox = (id) => {
    if (boxes.length === 1) return
    setBoxes(prev => prev.filter(b => b._id !== id))
  }

  const updateBox = (id, field, value) => {
    setBoxes(prev => prev.map(b => b._id === id ? { ...b, [field]: value } : b))
  }

  const handleSubmit = async () => {
    if (!buyer.name.trim()) return setError('Buyer name is required.')
    if (!pricePerKg || parseFloat(pricePerKg) <= 0) return setError('Enter a valid price per Kg.')
    if (boxes.some(b => !b.weight || parseFloat(b.weight) <= 0)) return setError('All boxes must have a valid weight.')
    if (!window.confirm(`Finish loading for ${buyer.name}?\n\nTotal: ${totalBoxes} boxes, ${totalWeight.toFixed(2)} Kg\nAmount: Rs. ${totalAmount.toFixed(2)}`)) return

    setError('')
    setSubmitting(true)
    try {
      const res = await createTransaction({
        buyer: { name: buyer.name.trim(), phone: buyer.phone.trim(), truck_number: buyer.truck_number.trim() },
        price_per_kg: parseFloat(pricePerKg),
        boxes: boxes.map(b => ({ chicken_count: parseInt(b.chicken_count), weight: parseFloat(b.weight) })),
      })
      navigate(`/receipt/${res.data.id}`)
    } catch {
      setError('Failed to save. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-800">New Chicken Loading</h1>

      {/* Buyer Details */}
      <Section title="Buyer Details" icon="👤">
        <div className="relative">
          <Label text="Buyer Name *" />
          <input
            type="text"
            value={buyer.name}
            onChange={e => setBuyer({ ...buyer, name: e.target.value })}
            onBlur={() => setTimeout(() => setShowSug(false), 200)}
            placeholder="Enter buyer / shop owner name"
            className="input"
          />
          {showSug && suggestions.length > 0 && (
            <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-lg shadow-lg mt-1">
              {suggestions.map(b => (
                <button key={b.id} onMouseDown={() => selectBuyer(b)} className="w-full text-left px-4 py-3 hover:bg-blue-50 border-b border-gray-100 last:border-0">
                  <div className="font-medium">{b.name}</div>
                  <div className="text-sm text-gray-500">Truck: {b.truck_number || '-'} &middot; {b.phone || '-'}</div>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div>
            <Label text="Phone Number" />
            <input type="tel" value={buyer.phone} onChange={e => setBuyer({ ...buyer, phone: e.target.value })} placeholder="Phone number" className="input" />
          </div>
          <div>
            <Label text="Truck Number *" />
            <input type="text" value={buyer.truck_number} onChange={e => setBuyer({ ...buyer, truck_number: e.target.value })} placeholder="e.g. TN01AB1234" className="input" />
          </div>
        </div>
      </Section>

      {/* Price */}
      <Section title="Chicken Price" icon="💰">
        <Label text="Price per Kg (Rs.) *" />
        <input
          type="number"
          value={pricePerKg}
          onChange={e => setPricePerKg(e.target.value)}
          placeholder="Enter price per Kg"
          min="0"
          step="0.5"
          className="input text-xl font-semibold"
        />
      </Section>

      {/* Box Entry */}
      <Section title={`Box Loading — ${totalBoxes} box${totalBoxes !== 1 ? 'es' : ''}`} icon="📦">
        <div className="overflow-x-auto -mx-1">
          <table className="w-full min-w-[400px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left py-3 px-3 text-sm font-semibold text-gray-600 w-16">Box #</th>
                <th className="text-left py-3 px-3 text-sm font-semibold text-gray-600">Chickens</th>
                <th className="text-left py-3 px-3 text-sm font-semibold text-gray-600">Weight (Kg)</th>
                <th className="py-3 px-3 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {boxes.map((box, i) => (
                <BoxRow key={box._id} index={i} box={box} onChange={updateBox} onRemove={removeBox} canRemove={boxes.length > 1} />
              ))}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          onClick={addBox}
          className="mt-4 w-full border-2 border-dashed border-blue-400 text-blue-600 rounded-lg py-3 font-semibold hover:bg-blue-50 transition-colors flex items-center justify-center gap-2 text-lg"
        >
          + Add Another Box
        </button>
      </Section>

      {/* Totals */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
        <h3 className="font-bold text-blue-800 text-lg mb-4">Totals Summary</h3>
        <div className="grid grid-cols-2 gap-3">
          <TotalItem label="Total Boxes" value={totalBoxes} />
          <TotalItem label="Total Chickens" value={totalChickens.toLocaleString()} />
          <TotalItem label="Total Weight" value={`${totalWeight.toFixed(2)} Kg`} />
          <TotalItem label="Total Amount" value={`Rs. ${totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`} large />
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-300 text-red-700 rounded-lg px-4 py-3">{error}</div>}

      <button
        onClick={handleSubmit}
        disabled={submitting}
        className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-bold py-4 rounded-xl text-xl transition-colors shadow-lg"
      >
        {submitting ? 'Saving...' : '✅ Finish Loading & Generate Receipt'}
      </button>
    </div>
  )
}

function BoxRow({ index, box, onChange, onRemove, canRemove }) {
  const handleChickenSelect = (val) => {
    if (val === 'custom') {
      onChange(box._id, 'isCustom', true)
      onChange(box._id, 'chicken_count', '')
    } else {
      onChange(box._id, 'isCustom', false)
      onChange(box._id, 'chicken_count', val)
    }
  }

  return (
    <tr className="hover:bg-gray-50">
      <td className="py-3 px-3 font-bold text-blue-700 text-lg">{index + 1}</td>
      <td className="py-3 px-3">
        {box.isCustom ? (
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={box.chicken_count}
              onChange={e => onChange(box._id, 'chicken_count', e.target.value)}
              placeholder="#"
              min="1"
              className="w-20 border border-gray-300 rounded-lg px-3 py-2 text-center focus:ring-2 focus:ring-blue-500 outline-none"
            />
            <button type="button" onClick={() => { onChange(box._id, 'isCustom', false); onChange(box._id, 'chicken_count', 10) }} className="text-gray-400 hover:text-gray-600 text-sm">↩</button>
          </div>
        ) : (
          <select
            value={box.chicken_count}
            onChange={e => handleChickenSelect(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
          >
            <option value={10}>10</option>
            <option value={15}>15</option>
            <option value={20}>20</option>
            <option value="custom">Custom...</option>
          </select>
        )}
      </td>
      <td className="py-3 px-3">
        <input
          type="number"
          value={box.weight}
          onChange={e => onChange(box._id, 'weight', e.target.value)}
          placeholder="0.0"
          min="0"
          max="30"
          step="0.1"
          className="w-28 border border-gray-300 rounded-lg px-3 py-2 text-center focus:ring-2 focus:ring-blue-500 outline-none"
        />
      </td>
      <td className="py-3 px-3 text-right">
        {canRemove && (
          <button type="button" onClick={() => onRemove(box._id)} className="text-red-400 hover:text-red-600 text-2xl font-bold leading-none">×</button>
        )}
      </td>
    </tr>
  )
}

function Section({ title, icon, children }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
        <h2 className="font-bold text-gray-700 text-lg flex items-center gap-2"><span>{icon}</span>{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

function Label({ text }) {
  return <label className="block text-sm font-medium text-gray-700 mb-1">{text}</label>
}

function TotalItem({ label, value, large }) {
  return (
    <div className={`bg-white rounded-lg p-3 ${large ? 'col-span-2' : ''}`}>
      <div className="text-xs text-gray-500 uppercase tracking-wide">{label}</div>
      <div className={`font-bold text-blue-800 ${large ? 'text-2xl' : 'text-xl'}`}>{value}</div>
    </div>
  )
}
