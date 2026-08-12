import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Modal from '../components/ui/Modal'
import EmptyState from '../components/ui/EmptyState'
import { formatCurrency, formatDate, isLoanOverdue } from '../lib/utils'

const INTEREST_RATE = 0.20
const LATE_PENALTY_RATE = 0.05
const emptyLoanForm = { member_id: '', principal_amount: '', issue_date: new Date().toISOString().split('T')[0], due_date: '' }
const emptyRepayForm = { amount_paid: '', repayment_date: new Date().toISOString().split('T')[0] }

export default function Loans() {
  const [loans, setLoans] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loanModal, setLoanModal] = useState(false)
  const [repayModal, setRepayModal] = useState(false)
  const [repayHistModal, setRepayHistModal] = useState(false)
  const [selectedLoan, setSelectedLoan] = useState(null)
  const [repayments, setRepayments] = useState([])
  const [loanForm, setLoanForm] = useState(emptyLoanForm)
  const [repayForm, setRepayForm] = useState(emptyRepayForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [search, setSearch] = useState('')

  const fetchLoans = async () => {
    setLoading(true)
    const [loansRes, membersRes] = await Promise.all([
      supabase.from('loans').select('*, members(first_name, last_name)').order('issue_date', { ascending: false }),
      supabase.from('members').select('id, first_name, last_name').eq('active', true).order('first_name'),
    ])
    setLoans(loansRes.data || [])
    setMembers(membersRes.data || [])
    setLoading(false)
  }

  useEffect(() => { fetchLoans() }, [])

  const openLoan = () => { setLoanForm(emptyLoanForm); setError(''); setLoanModal(true) }
  const openRepay = (loan) => { setSelectedLoan(loan); setRepayForm(emptyRepayForm); setError(''); setRepayModal(true) }
  const openHistory = async (loan) => {
    setSelectedLoan(loan)
    const { data } = await supabase.from('loan_repayments').select('*').eq('loan_id', loan.id).order('repayment_date')
    setRepayments(data || [])
    setRepayHistModal(true)
  }

  const principalPreview = parseFloat(loanForm.principal_amount) || 0
  const interestPreview = principalPreview * INTEREST_RATE
  const totalPreview = principalPreview + interestPreview

  const handleIssueLoan = async () => {
    if (!loanForm.member_id) { setError('Please select a member.'); return }
    if (!loanForm.principal_amount || principalPreview <= 0) { setError('Enter a valid principal amount.'); return }
    if (!loanForm.due_date) { setError('Due date is required.'); return }
    if (loanForm.due_date <= loanForm.issue_date) { setError('Due date must be after issue date.'); return }
    setSaving(true); setError('')
    const { error: err } = await supabase.from('loans').insert([{ member_id: loanForm.member_id, principal_amount: principalPreview, interest_rate: INTEREST_RATE, total_interest: interestPreview, total_amount_due: totalPreview, amount_repaid: 0, remaining_balance: totalPreview, issue_date: loanForm.issue_date, due_date: loanForm.due_date, status: 'active' }])
    setSaving(false)
    if (err) { setError(err.message); return }
    setLoanModal(false); fetchLoans()
  }

  const handleRepay = async () => {
    const amount = parseFloat(repayForm.amount_paid)
    if (!amount || amount <= 0) { setError('Enter a valid repayment amount.'); return }
    if (amount > Number(selectedLoan.remaining_balance)) { setError(`Amount exceeds remaining balance of ${formatCurrency(selectedLoan.remaining_balance)}.`); return }
    setSaving(true); setError('')
    const overdue = isLoanOverdue(selectedLoan.due_date)
    const latePenalty = overdue ? amount * LATE_PENALTY_RATE : 0
    const newBalance = Number(selectedLoan.remaining_balance) - amount
    const newAmountRepaid = Number(selectedLoan.amount_repaid) + amount
    const [repayRes] = await Promise.all([
      supabase.from('loan_repayments').insert([{ loan_id: selectedLoan.id, member_id: selectedLoan.member_id, amount_paid: amount, late_penalty: latePenalty, total_paid: amount + latePenalty, repayment_date: repayForm.repayment_date, late_penalty_applied: overdue }]),
      supabase.from('loans').update({ amount_repaid: newAmountRepaid, remaining_balance: Math.max(0, newBalance), status: newBalance <= 0 ? 'paid' : 'active' }).eq('id', selectedLoan.id),
    ])
    setSaving(false)
    if (repayRes.error) { setError(repayRes.error.message); return }
    setRepayModal(false); fetchLoans()
  }

  const repayAmountNum = parseFloat(repayForm.amount_paid) || 0
  const repayOverdue = selectedLoan ? isLoanOverdue(selectedLoan.due_date) : false
  const repayPenalty = repayOverdue ? repayAmountNum * LATE_PENALTY_RATE : 0
  const repayTotal = repayAmountNum + repayPenalty

  const filtered = loans.filter(l => {
    const name = `${l.members?.first_name} ${l.members?.last_name}`.toLowerCase()
    const matchSearch = !search || name.includes(search.toLowerCase())
    const matchStatus = filterStatus === 'all' || l.status === filterStatus || (filterStatus === 'overdue' && l.status === 'active' && isLoanOverdue(l.due_date))
    return matchSearch && matchStatus
  })

  return (
    <div className="p-4 lg:p-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-xl lg:text-2xl text-surface-900">Loans</h1>
          <p className="text-surface-400 text-xs mt-0.5">20% interest - 5% late penalty</p>
        </div>
        <button onClick={openLoan} className="btn-primary text-sm">+ Issue Loan</button>
      </div>

      <div className="flex gap-2 flex-wrap">
        <input className="input flex-1 min-w-[140px]" placeholder="Search member..." value={search} onChange={e => setSearch(e.target.value)} />
        <select className="input w-32" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="overdue">Overdue</option>
          <option value="paid">Paid</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 flex justify-center"><div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <EmptyState title="No loans found" description="Issue a new loan to get started." action={<button onClick={openLoan} className="btn-primary mx-auto">Issue Loan</button>} />
        ) : (
          <>
            {/* Mobile cards */}
            <div className="block lg:hidden divide-y divide-surface-100">
              {filtered.map(l => {
                const overdue = l.status === 'active' && isLoanOverdue(l.due_date)
                const pct = l.total_amount_due > 0 ? Math.round((l.amount_repaid / l.total_amount_due) * 100) : 0
                return (
                  <div key={l.id} className="p-4 space-y-2">
                    <div className="flex justify-between items-start">
                      <div className="font-semibold text-surface-900">{l.members?.first_name} {l.members?.last_name}</div>
                      {l.status === 'paid' ? <span className="badge-green">Paid</span> : overdue ? <span className="badge-red">Overdue</span> : <span className="badge-yellow">Active</span>}
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-xs text-surface-500">
                      <div>Principal: <span className="font-medium text-surface-800">{formatCurrency(l.principal_amount)}</span></div>
                      <div>Total Due: <span className="font-medium text-surface-800">{formatCurrency(l.total_amount_due)}</span></div>
                      <div>Remaining: <span className="font-semibold text-surface-900">{formatCurrency(l.remaining_balance)}</span></div>
                      <div>Due: <span className={overdue?"text-red-600 font-medium":""}>{formatDate(l.due_date)}</span></div>
                    </div>
                    <div className="w-full h-1.5 bg-surface-100 rounded-full overflow-hidden">
                      <div className="h-full bg-brand-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex gap-2 pt-1">
                      {l.status === 'active' && <button onClick={() => openRepay(l)} style={{backgroundColor:"#188558"}} className="flex-1 py-1.5 rounded-lg text-xs font-semibold text-white">Repay</button>}
                      <button onClick={() => openHistory(l)} className="flex-1 py-1.5 rounded-lg text-xs font-semibold bg-surface-100 text-surface-700">History</button>
                    </div>
                  </div>
                )
              })}
            </div>
            {/* Desktop table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full">
                <thead><tr style={{backgroundColor:"#1e2d27"}}>
                  {["Member","Principal","Total Due","Remaining","Due Date","Status","Actions"].map(h=>(
                    <th key={h} className="text-left text-xs font-bold text-white uppercase tracking-wider px-4 py-3.5">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {filtered.map(l => {
                    const overdue = l.status === 'active' && isLoanOverdue(l.due_date)
                    const pct = l.total_amount_due > 0 ? Math.round((l.amount_repaid / l.total_amount_due) * 100) : 0
                    return (
                      <tr key={l.id} className="hover:bg-surface-50 transition-colors">
                        <td className="table-td font-medium">{l.members?.first_name} {l.members?.last_name}</td>
                        <td className="table-td">{formatCurrency(l.principal_amount)}</td>
                        <td className="table-td">{formatCurrency(l.total_amount_due)}</td>
                        <td className="table-td">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{formatCurrency(l.remaining_balance)}</span>
                            <div className="w-16 h-1.5 bg-surface-100 rounded-full overflow-hidden">
                              <div className="h-full bg-brand-500 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        </td>
                        <td className="table-td text-surface-400">{formatDate(l.due_date)}</td>
                        <td className="table-td">{l.status === 'paid' ? <span className="badge-green">Paid</span> : overdue ? <span className="badge-red">Overdue</span> : <span className="badge-yellow">Active</span>}</td>
                        <td className="table-td">
                          <div className="flex items-center gap-2">
                            {l.status === 'active' && <button onClick={() => openRepay(l)} className="text-xs text-brand-600 font-medium">Repay</button>}
                            <button onClick={() => openHistory(l)} className="text-xs text-surface-500 font-medium">History</button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <Modal open={loanModal} onClose={() => setLoanModal(false)} title="Issue New Loan">
        {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-3 py-2 mb-4">{error}</div>}
        <div className="space-y-4">
          <div><label className="label">Member *</label>
            <select className="input" value={loanForm.member_id} onChange={e => setLoanForm(f => ({...f, member_id: e.target.value}))}>
              <option value="">Select member...</option>
              {members.map(m => <option key={m.id} value={m.id}>{m.first_name} {m.last_name}</option>)}
            </select>
          </div>
          <div><label className="label">Principal Amount (M) *</label><input className="input" type="number" min="0" step="0.01" placeholder="0.00" value={loanForm.principal_amount} onChange={e => setLoanForm(f => ({...f, principal_amount: e.target.value}))} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Issue Date *</label><input className="input" type="date" value={loanForm.issue_date} onChange={e => setLoanForm(f => ({...f, issue_date: e.target.value}))} /></div>
            <div><label className="label">Due Date *</label><input className="input" type="date" value={loanForm.due_date} onChange={e => setLoanForm(f => ({...f, due_date: e.target.value}))} /></div>
          </div>
          {principalPreview > 0 && (
            <div className="rounded-xl bg-surface-50 border border-surface-200 p-4 text-sm space-y-1.5">
              <div className="flex justify-between text-surface-600"><span>Principal</span><span>{formatCurrency(principalPreview)}</span></div>
              <div className="flex justify-between text-surface-600"><span>Interest (20%)</span><span>+ {formatCurrency(interestPreview)}</span></div>
              <div className="flex justify-between font-bold text-surface-900 border-t border-surface-200 pt-1.5"><span>Total Amount Due</span><span>{formatCurrency(totalPreview)}</span></div>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setLoanModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleIssueLoan} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Issue Loan'}</button>
        </div>
      </Modal>

      <Modal open={repayModal} onClose={() => setRepayModal(false)} title="Record Repayment">
        {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-3 py-2 mb-4">{error}</div>}
        {selectedLoan && (
          <div className="space-y-4">
            <div className="rounded-xl bg-surface-50 border border-surface-200 p-4 text-sm space-y-1">
              <div className="flex justify-between"><span className="text-surface-500">Member</span><span className="font-medium">{selectedLoan.members?.first_name} {selectedLoan.members?.last_name}</span></div>
              <div className="flex justify-between"><span className="text-surface-500">Remaining Balance</span><span className="font-bold">{formatCurrency(selectedLoan.remaining_balance)}</span></div>
              <div className="flex justify-between"><span className="text-surface-500">Due Date</span>
                <span className={isLoanOverdue(selectedLoan.due_date) ? 'text-red-600 font-medium' : ''}>{formatDate(selectedLoan.due_date)} {isLoanOverdue(selectedLoan.due_date) && '(Overdue)'}</span>
              </div>
            </div>
            <div><label className="label">Amount to Repay (M) *</label><input className="input" type="number" min="0" step="0.01" placeholder="0.00" value={repayForm.amount_paid} onChange={e => setRepayForm(f => ({...f, amount_paid: e.target.value}))} /></div>
            <div><label className="label">Repayment Date *</label><input className="input" type="date" value={repayForm.repayment_date} onChange={e => setRepayForm(f => ({...f, repayment_date: e.target.value}))} /></div>
            {repayAmountNum > 0 && (
              <div className={"rounded-xl p-4 border text-sm space-y-1.5 "+(repayOverdue?"bg-amber-50 border-amber-200":"bg-brand-50 border-brand-200")}>
                {repayOverdue && <p className="text-amber-700 font-medium text-xs mb-2">Loan is overdue - 5% late penalty applies</p>}
                <div className="flex justify-between text-surface-600"><span>Repayment</span><span>{formatCurrency(repayAmountNum)}</span></div>
                {repayOverdue && <div className="flex justify-between text-amber-700"><span>Late penalty (5%)</span><span>+ {formatCurrency(repayPenalty)}</span></div>}
                <div className="flex justify-between font-bold text-surface-900 border-t pt-1.5"><span>Total collected</span><span>{formatCurrency(repayTotal)}</span></div>
                <div className="flex justify-between text-surface-500 text-xs pt-1"><span>Remaining after</span><span>{formatCurrency(Math.max(0, Number(selectedLoan.remaining_balance) - repayAmountNum))}</span></div>
              </div>
            )}
          </div>
        )}
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setRepayModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleRepay} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Record Repayment'}</button>
        </div>
      </Modal>

      <Modal open={repayHistModal} onClose={() => setRepayHistModal(false)} title="Repayment History">
        {selectedLoan && (
          <div className="space-y-4">
            <p className="text-sm text-surface-500">{selectedLoan.members?.first_name} {selectedLoan.members?.last_name} - Loan of {formatCurrency(selectedLoan.principal_amount)}</p>
            {repayments.length === 0 ? <p className="text-surface-400 text-sm text-center py-8">No repayments recorded yet.</p> : (
              <div className="space-y-2">
                {repayments.map(r => (
                  <div key={r.id} className="rounded-lg border border-surface-200 px-3 py-2 flex justify-between items-center text-sm">
                    <div>
                      <div className="font-medium">{formatDate(r.repayment_date)}</div>
                      {r.late_penalty_applied && <div className="text-xs text-amber-600">+ Penalty: {formatCurrency(r.late_penalty)}</div>}
                    </div>
                    <div className="font-bold">{formatCurrency(r.total_paid)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
