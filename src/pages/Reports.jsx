import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatCurrency, formatDate, isLoanOverdue, MONTHS } from '../lib/utils'

const currentYear = new Date().getFullYear()
const years = Array.from({ length: 5 }, (_, i) => currentYear - i)

export default function Reports() {
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(currentYear)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)

  const fetchReport = async () => {
    setLoading(true)
    const [membersRes, contribRes, loansRes] = await Promise.all([
      supabase.from('members').select('*').eq('active', true),
      supabase.from('contributions').select('*, members(first_name, last_name)').eq('month', month).eq('year', year),
      supabase.from('loans').select('*, members(first_name, last_name)').eq('status', 'active'),
    ])
    setData({ members: membersRes.data || [], contributions: contribRes.data || [], loans: loansRes.data || [] })
    setLoading(false)
  }

  useEffect(() => { fetchReport() }, [month, year])

  const totalContributions = data?.contributions.reduce((s,c) => s+Number(c.amount||0), 0) || 0
  const totalPenalties = data?.contributions.reduce((s,c) => s+Number(c.penalty_amount||0), 0) || 0
  const totalCollected = data?.contributions.reduce((s,c) => s+Number(c.total_paid||0), 0) || 0
  const totalLoanBalance = data?.loans.reduce((s,l) => s+Number(l.remaining_balance||0), 0) || 0
  const overdueLoans = data?.loans.filter(l => isLoanOverdue(l.due_date)) || []

  const handleExportPDF = async () => {
    setGenerating(true)
    try {
      const { default: jsPDF } = await import('jspdf')
      const { default: autoTable } = await import('jspdf-autotable')
      const doc = new jsPDF()
      const monthLabel = MONTHS.find(m => m.value === parseInt(month))?.label
      const pageW = doc.internal.pageSize.getWidth()
      doc.setFillColor(21,128,84); doc.rect(0,0,pageW,40,'F')
      doc.setTextColor(255,255,255); doc.setFontSize(18); doc.setFont('helvetica','bold')
      doc.text('Innovation Savings Association', pageW/2, 18, {align:'center'})
      doc.setFontSize(11); doc.setFont('helvetica','normal')
      doc.text(`Monthly Report - ${monthLabel} ${year}`, pageW/2, 28, {align:'center'})
      doc.setFontSize(9)
      doc.text(`Generated: ${new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'long',year:'numeric'})}`, pageW/2, 36, {align:'center'})
      doc.setTextColor(30,45,39); doc.setFontSize(11); doc.setFont('helvetica','bold'); doc.text('Summary', 14, 54)
      autoTable(doc, { startY:58, body:[['Active Members',String(data?.members.length||0)],['Contributions Recorded',String(data?.contributions.length||0)],['Total Base Contributions',`M ${totalContributions.toFixed(2)}`],['Total Penalties Collected',`M ${totalPenalties.toFixed(2)}`],['Total Amount Collected',`M ${totalCollected.toFixed(2)}`],['Active Loans',String(data?.loans.length||0)],['Total Outstanding Balance',`M ${totalLoanBalance.toFixed(2)}`],['Overdue Loans',String(overdueLoans.length)]], columnStyles:{0:{cellWidth:80,fontStyle:'bold'},1:{cellWidth:60}}, styles:{fontSize:9,cellPadding:3}, alternateRowStyles:{fillColor:[247,249,248]}, margin:{left:14} })
      const contribY = doc.lastAutoTable.finalY+12
      doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.text('Contributions', 14, contribY)
      if(data?.contributions.length>0){
        autoTable(doc, { startY:contribY+4, head:[['Member','Base Amount','Penalty','Total Paid','Payment Date','Late?']], body:data.contributions.map(c=>[`${c.members?.first_name} ${c.members?.last_name}`,`M ${Number(c.amount).toFixed(2)}`,c.late_penalty_applied?`M ${Number(c.penalty_amount).toFixed(2)}`:'--',`M ${Number(c.total_paid).toFixed(2)}`,formatDate(c.payment_date),c.late_penalty_applied?'Yes':'No']), headStyles:{fillColor:[21,128,84],textColor:255,fontSize:8}, styles:{fontSize:8,cellPadding:2.5}, alternateRowStyles:{fillColor:[247,249,248]}, margin:{left:14} })
      }
      const loanY = doc.lastAutoTable?doc.lastAutoTable.finalY+12:contribY+20
      doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.text('Active Loans', 14, loanY)
      if(data?.loans.length>0){
        autoTable(doc, { startY:loanY+4, head:[['Member','Principal','Total Due','Remaining','Due Date','Overdue?']], body:data.loans.map(l=>[`${l.members?.first_name} ${l.members?.last_name}`,`M ${Number(l.principal_amount).toFixed(2)}`,`M ${Number(l.total_amount_due).toFixed(2)}`,`M ${Number(l.remaining_balance).toFixed(2)}`,formatDate(l.due_date),isLoanOverdue(l.due_date)?'Yes':'No']), headStyles:{fillColor:[21,128,84],textColor:255,fontSize:8}, styles:{fontSize:8,cellPadding:2.5}, alternateRowStyles:{fillColor:[247,249,248]}, margin:{left:14} })
      }
      const footerY = doc.internal.pageSize.getHeight()-18
      doc.setDrawColor(200); doc.line(14,footerY-4,pageW-14,footerY-4)
      doc.setFont('helvetica','italic'); doc.setFontSize(7.5); doc.setTextColor(120)
      doc.text('Interest Rate: 20% flat - Late Contribution Penalty: 5% after 5th of month - Late Repayment Penalty: 5% after due date', pageW/2, footerY, {align:'center'})
      doc.text('Innovation Savings Association - Lesotho (LSL)', pageW/2, footerY+5, {align:'center'})
      doc.save(`ISA_Report_${monthLabel}_${year}.pdf`)
    } catch(e) { console.error(e); alert('Failed to generate PDF.') }
    setGenerating(false)
  }

  const monthLabel = MONTHS.find(m => m.value === parseInt(month))?.label

  return (
    <div className="p-4 lg:p-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-xl lg:text-2xl text-surface-900">Reports</h1>
          <p className="text-surface-400 text-sm mt-0.5">Monthly summary</p>
        </div>
        <button onClick={handleExportPDF} disabled={generating||loading||!data} className="btn-primary text-sm">
          {generating ? 'Generating...' : 'Export PDF'}
        </button>
      </div>

      <div className="card p-3 flex flex-wrap items-center gap-2">
        <select className="input flex-1 min-w-[120px]" value={month} onChange={e => setMonth(parseInt(e.target.value))}>
          {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
        <select className="input w-24" value={year} onChange={e => setYear(parseInt(e.target.value))}>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        {loading && <div className="w-4 h-4 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />}
      </div>

      {data && (
        <>
          <div>
            <h2 className="font-semibold text-surface-900 mb-3 text-sm">Summary - {monthLabel} {year}</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: 'Active Members', value: data.members.length },
                { label: 'Contributions', value: data.contributions.length },
                { label: 'Total Collected', value: formatCurrency(totalCollected) },
                { label: 'Penalties', value: formatCurrency(totalPenalties) },
                { label: 'Active Loans', value: data.loans.length },
                { label: 'Outstanding', value: formatCurrency(totalLoanBalance) },
                { label: 'Overdue Loans', value: overdueLoans.length, alert: overdueLoans.length > 0 },
                { label: 'Base Contributions', value: formatCurrency(totalContributions) },
              ].map(s => (
                <div key={s.label} className={`card p-3 ${s.alert ? 'border-red-200 bg-red-50' : ''}`}>
                  <div className="text-xs text-surface-400 mb-1">{s.label}</div>
                  <div className={`font-bold text-lg ${s.alert ? 'text-red-600' : 'text-surface-900'}`}>{s.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Contributions */}
          <div className="card overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-100">
              <h2 className="font-semibold text-surface-900 text-sm">Contributions - {monthLabel} {year}</h2>
            </div>
            {data.contributions.length === 0 ? (
              <p className="text-sm text-surface-400 text-center py-8">No contributions for this period.</p>
            ) : (
              <>
                {/* Mobile cards */}
                <div className="block lg:hidden divide-y divide-surface-100">
                  {data.contributions.map(c => (
                    <div key={c.id} className="p-4 flex justify-between items-start">
                      <div>
                        <div className="font-medium text-surface-900 text-sm">{c.members?.first_name} {c.members?.last_name}</div>
                        <div className="text-xs text-surface-400">{formatDate(c.payment_date)}</div>
                        {c.late_penalty_applied && <div className="text-xs text-amber-600">Penalty: {formatCurrency(c.penalty_amount)}</div>}
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-surface-900">{formatCurrency(c.total_paid)}</div>
                        {c.late_penalty_applied ? <span className="badge-yellow text-xs">LATE</span> : <span className="badge-green text-xs">ON TIME</span>}
                      </div>
                    </div>
                  ))}
                  <div className="p-4 flex justify-between bg-surface-50 font-semibold text-sm">
                    <span>Total</span>
                    <span className="text-brand-700">{formatCurrency(totalCollected)}</span>
                  </div>
                </div>
                {/* Desktop table */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full">
                    <thead><tr>
                      <th className="table-th">Member</th>
                      <th className="table-th">Base Amount</th>
                      <th className="table-th">Penalty</th>
                      <th className="table-th">Total Paid</th>
                      <th className="table-th">Date</th>
                    </tr></thead>
                    <tbody>
                      {data.contributions.map(c => (
                        <tr key={c.id} className="hover:bg-surface-50">
                          <td className="table-td font-medium">{c.members?.first_name} {c.members?.last_name}</td>
                          <td className="table-td">{formatCurrency(c.amount)}</td>
                          <td className="table-td">{c.late_penalty_applied ? <span className="text-amber-600 font-medium">{formatCurrency(c.penalty_amount)}</span> : <span className="text-surface-300">--</span>}</td>
                          <td className="table-td font-semibold">{formatCurrency(c.total_paid)}</td>
                          <td className="table-td text-surface-400">{formatDate(c.payment_date)}{c.late_penalty_applied && <span className="ml-2 badge-yellow">Late</span>}</td>
                        </tr>
                      ))}
                      <tr className="bg-surface-50 font-semibold">
                        <td className="table-td">Total</td>
                        <td className="table-td">{formatCurrency(totalContributions)}</td>
                        <td className="table-td text-amber-600">{formatCurrency(totalPenalties)}</td>
                        <td className="table-td text-brand-700">{formatCurrency(totalCollected)}</td>
                        <td className="table-td" />
                      </tr>
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* Active Loans */}
          <div className="card overflow-hidden">
            <div className="px-4 py-3 border-b border-surface-100">
              <h2 className="font-semibold text-surface-900 text-sm">Active Loans</h2>
            </div>
            {data.loans.length === 0 ? (
              <p className="text-sm text-surface-400 text-center py-8">No active loans.</p>
            ) : (
              <>
                {/* Mobile cards */}
                <div className="block lg:hidden divide-y divide-surface-100">
                  {data.loans.map(l => {
                    const overdue = isLoanOverdue(l.due_date)
                    return (
                      <div key={l.id} className={`p-4 space-y-1 ${overdue?'bg-red-50/40':''}`}>
                        <div className="flex justify-between items-start">
                          <div className="font-medium text-surface-900 text-sm">{l.members?.first_name} {l.members?.last_name}</div>
                          {overdue ? <span className="badge-red">Overdue</span> : <span className="badge-yellow">Active</span>}
                        </div>
                        <div className="grid grid-cols-2 gap-1 text-xs text-surface-500">
                          <div>Principal: <span className="font-medium text-surface-800">{formatCurrency(l.principal_amount)}</span></div>
                          <div>Total Due: <span className="font-medium text-surface-800">{formatCurrency(l.total_amount_due)}</span></div>
                          <div>Remaining: <span className="font-semibold text-surface-900">{formatCurrency(l.remaining_balance)}</span></div>
                          <div>Due: <span className={overdue?"text-red-600 font-medium":""}>{formatDate(l.due_date)}</span></div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                {/* Desktop table */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full">
                    <thead><tr>
                      <th className="table-th">Member</th>
                      <th className="table-th">Principal</th>
                      <th className="table-th">Total Due</th>
                      <th className="table-th">Remaining</th>
                      <th className="table-th">Due Date</th>
                      <th className="table-th">Status</th>
                    </tr></thead>
                    <tbody>
                      {data.loans.map(l => {
                        const overdue = isLoanOverdue(l.due_date)
                        return (
                          <tr key={l.id} className={`hover:bg-surface-50 ${overdue?'bg-red-50/40':''}`}>
                            <td className="table-td font-medium">{l.members?.first_name} {l.members?.last_name}</td>
                            <td className="table-td">{formatCurrency(l.principal_amount)}</td>
                            <td className="table-td">{formatCurrency(l.total_amount_due)}</td>
                            <td className="table-td font-semibold">{formatCurrency(l.remaining_balance)}</td>
                            <td className="table-td text-surface-400">{formatDate(l.due_date)}</td>
                            <td className="table-td">{overdue ? <span className="badge-red">Overdue</span> : <span className="badge-yellow">Active</span>}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}
