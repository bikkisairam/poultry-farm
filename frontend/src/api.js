import axios from 'axios'

const API = axios.create({ baseURL: '/api' })

export const getDashboard = () => API.get('/dashboard')
export const getBuyers = (q) => API.get('/buyers', { params: { q } })
export const getTransactions = () => API.get('/transactions')
export const createTransaction = (data) => API.post('/transactions', data)
export const getTransaction = (id) => API.get(`/transactions/${id}`)
export const getReceiptPDF = (id) => API.get(`/transactions/${id}/pdf`, { responseType: 'blob' })
