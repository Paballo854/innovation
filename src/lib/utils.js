export const formatCurrency = (amount) => {
  if (amount == null) return 'M 0.00'
  return `M ${Number(amount).toLocaleString('en-LS', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export const formatDate = (dateStr) => {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const monthName = (monthNum) => {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return months[(monthNum - 1)] || ''
}

export const isLatePayment = (paymentDate, month, year) => {
  const d = new Date(paymentDate)
  const cutoff = new Date(year, month, 6) // 5th of the FOLLOWING month
  return d >= cutoff
}

export const isLoanOverdue = (dueDate) => {
  return new Date(dueDate) < new Date()
}

export const currentMonthYear = () => {
  const now = new Date()
  return { month: now.getMonth() + 1, year: now.getFullYear() }
}

export const MONTHS = [
  { value: 1, label: 'January' }, { value: 2, label: 'February' },
  { value: 3, label: 'March' },   { value: 4, label: 'April' },
  { value: 5, label: 'May' },     { value: 6, label: 'June' },
  { value: 7, label: 'July' },    { value: 8, label: 'August' },
  { value: 9, label: 'September'},{ value: 10, label: 'October' },
  { value: 11, label: 'November'},{ value: 12, label: 'December' },
]
