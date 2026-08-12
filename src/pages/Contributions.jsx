import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Modal from '../components/ui/Modal'
import { formatCurrency, formatDate, isLatePayment, MONTHS } from '../lib/utils'

const currentYear = new Date().getFullYear()
const years = Array.from({ length: 5 }, (_, i) => currentYear - i)
const LATE_PENALTY_RATE = 0.05
const emptyForm = { member_id: '', amount: '', month: new Date().getMonth()+1, year: currentYear, payment_date: new Date().toISOString().split("T")[0] }

export default function Contributions() {
  const [contributions, setContributions] = useState([])
  const [members, setMembers] = useState([])
  const [allMembers, setAllMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth()+1)
  const [filterYear, setFilterYear] = useState(currentYear)
  const [appliedMonth, setAppliedMonth] = useState(new Date().getMonth()+1)
  const [appliedYear, setAppliedYear] = useState(currentYear)
  const [activeTab, setActiveTab] = useState("paid")

  const fetchAll = async (month, year) => {
    setLoading(true)
    const [contribRes, membersRes] = await Promise.all([
      supabase.from("contributions").select("*, members(first_name, last_name)").eq("month", month).eq("year", year).order("payment_date", { ascending: false }),
      supabase.from("members").select("id, first_name, last_name").eq("active", true).order("first_name"),
    ])
    setContributions(contribRes.data || [])
    setAllMembers(membersRes.data || [])
    setMembers(membersRes.data || [])
    setLoading(false)
  }

  useEffect(() => { fetchAll(appliedMonth, appliedYear) }, [])

  const handleApply = () => { setAppliedMonth(filterMonth); setAppliedYear(filterYear); fetchAll(filterMonth, filterYear) }
  const handleClear = () => { const m=new Date().getMonth()+1; setFilterMonth(m); setFilterYear(currentYear); setAppliedMonth(m); setAppliedYear(currentYear); fetchAll(m, currentYear) }

  const paidMemberIds = contributions.map(c => c.member_id)
  const unpaidMembers = allMembers.filter(m => !paidMemberIds.includes(m.id))

  const calcPenalty = () => {
    const amount = parseFloat(form.amount) || 0
    const late = form.payment_date && form.month && form.year ? isLatePayment(form.payment_date, form.month, form.year) : false
    const penalty = late ? amount * LATE_PENALTY_RATE : 0
    return { late, penalty, total: amount + penalty }
  }

  const openAdd = () => { setEditing(null); setForm(emptyForm); setError(""); setModalOpen(true) }
  const openEdit = (c) => {
    setEditing(c)
    setForm({ member_id: c.member_id, amount: c.amount, month: c.month, year: c.year, payment_date: c.payment_date })
    setError("")
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!form.member_id) { setError("Please select a member."); return }
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) { setError("Please enter a valid amount."); return }
    if (!form.payment_date) { setError("Payment date is required."); return }
    setSaving(true); setError("")
    const { late, penalty, total } = calcPenalty()
    if (editing) {
      const { error: err } = await supabase.from("contributions").update({ member_id: form.member_id, amount: parseFloat(form.amount), month: parseInt(form.month), year: parseInt(form.year), payment_date: form.payment_date, late_penalty_applied: late, penalty_amount: penalty, total_paid: total }).eq("id", editing.id)
      setSaving(false)
      if (err) { setError(err.message); return }
    } else {
      const { error: err } = await supabase.from("contributions").insert([{ member_id: form.member_id, amount: parseFloat(form.amount), month: parseInt(form.month), year: parseInt(form.year), payment_date: form.payment_date, late_penalty_applied: late, penalty_amount: penalty, total_paid: total }])
      setSaving(false)
      if (err) { setError(err.message); return }
    }
    setModalOpen(false); fetchAll(appliedMonth, appliedYear)
  }

  const handleDelete = async (id) => {
    if (!confirm("Delete this record?")) return
    await supabase.from("contributions").delete().eq("id", id)
    fetchAll(appliedMonth, appliedYear)
  }

  const { late, penalty, total } = calcPenalty()
  const monthLabel = MONTHS.find(m => m.value === parseInt(appliedMonth))?.label

  return (
    <div className="p-4 lg:p-8 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display font-bold text-xl lg:text-2xl text-surface-900">Contributions</h1>
        <button onClick={openAdd} className="btn-primary text-sm">+ Record</button>
      </div>

      <div className="card p-3 flex flex-wrap items-center gap-2">
        <select className="input flex-1 min-w-[120px]" value={filterMonth} onChange={e => setFilterMonth(parseInt(e.target.value))}>
          {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
        <select className="input w-24" value={filterYear} onChange={e => setFilterYear(parseInt(e.target.value))}>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <button onClick={handleApply} style={{backgroundColor:"#1e2d27"}} className="px-4 py-2 rounded-xl text-white text-sm font-semibold">Apply</button>
        <button onClick={handleClear} className="px-4 py-2 rounded-xl text-sm font-semibold bg-surface-200 text-surface-700">Clear</button>
      </div>

      <div className="card overflow-hidden">
        <div className="flex border-b border-surface-200">
          <button onClick={() => setActiveTab("paid")} className={"px-4 py-3 text-sm font-semibold border-b-2 transition-colors " + (activeTab==="paid" ? "border-brand-600 text-brand-700 bg-brand-50" : "border-transparent text-surface-500")}>
            Paid ({contributions.length})
          </button>
          <button onClick={() => setActiveTab("unpaid")} className={"px-4 py-3 text-sm font-semibold border-b-2 transition-colors " + (activeTab==="unpaid" ? "border-amber-500 text-amber-700 bg-amber-50" : "border-transparent text-surface-500")}>
            Unpaid ({unpaidMembers.length})
          </button>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center"><div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" /></div>
        ) : activeTab === "paid" ? (
          contributions.length === 0 ? (
            <p className="text-sm text-surface-400 text-center py-12">No payments recorded for this period.</p>
          ) : (
            <>
              <div className="block lg:hidden divide-y divide-surface-100">
                {contributions.map(c => (
                  <div key={c.id} className="p-4 space-y-1">
                    <div className="flex justify-between items-start">
                      <div className="font-semibold text-surface-900 text-sm">{c.members?.first_name} {c.members?.last_name}</div>
                      {c.late_penalty_applied ? <span className="badge-yellow">LATE</span> : <span className="badge-green">ON TIME</span>}
                    </div>
                    <div className="text-xs text-surface-400">{MONTHS.find(m=>m.value===c.month)?.label} {c.year} - {formatDate(c.payment_date)}</div>
                    <div className="flex justify-between items-center pt-1">
                      <div className="text-xs text-surface-500">Base: {formatCurrency(c.amount)} {c.late_penalty_applied && "+ Penalty: "+formatCurrency(c.penalty_amount)}</div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-surface-900">{formatCurrency(c.total_paid)}</span>
                        <button onClick={() => openEdit(c)} style={{backgroundColor:"#188558"}} className="px-2 py-1 rounded text-xs text-white">Edit</button>
                        <button onClick={() => handleDelete(c.id)} style={{backgroundColor:"#dc2626"}} className="px-2 py-1 rounded text-xs text-white">Del</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full">
                  <thead><tr style={{backgroundColor:"#1e2d27"}}>
                    {["Member","Period","Payment Date","Base Amount","Penalty (5%)","Total Paid","Status","Actions"].map(h=>(
                      <th key={h} className="text-left text-xs font-bold text-white uppercase tracking-wider px-4 py-3.5">{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {contributions.map((c, idx) => (
                      <tr key={c.id} className={"hover:bg-brand-50 transition-colors "+(idx%2===0?"bg-white":"bg-surface-50")}>
                        <td className="table-td font-medium">{c.members?.first_name} {c.members?.last_name}</td>
                        <td className="table-td text-surface-500">{MONTHS.find(m=>m.value===c.month)?.label} {c.year}</td>
                        <td className="table-td text-surface-500">{formatDate(c.payment_date)}</td>
                        <td className="table-td">{formatCurrency(c.amount)}</td>
                        <td className="table-td">{c.late_penalty_applied ? <span className="text-amber-600 font-semibold">{formatCurrency(c.penalty_amount)}</span> : <span className="text-surface-300">M 0.00</span>}</td>
                        <td className="table-td font-semibold">{formatCurrency(c.total_paid)}</td>
                        <td className="table-td">{c.late_penalty_applied ? <span className="badge-yellow">LATE</span> : <span className="badge-green">ON TIME</span>}</td>
                        <td className="table-td">
                          <div className="flex gap-2">
                            <button onClick={() => openEdit(c)} style={{backgroundColor:"#188558"}} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white">Edit</button>
                            <button onClick={() => handleDelete(c.id)} style={{backgroundColor:"#dc2626"}} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )
        ) : (
          unpaidMembers.length === 0 ? (
            <p className="text-sm text-brand-600 font-medium text-center py-12">All members paid for {monthLabel} {appliedYear}!</p>
          ) : (
            <div className="divide-y divide-surface-100">
              {unpaidMembers.map(m => (
                <div key={m.id} className="p-4 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-surface-900 text-sm">{m.first_name} {m.last_name}</div>
                    <span className="badge-red text-xs">NOT PAID</span>
                  </div>
                  <button onClick={() => { setEditing(null); setForm({...emptyForm, member_id: m.id, month: appliedMonth, year: appliedYear}); setError(""); setModalOpen(true) }} style={{backgroundColor:"#188558"}} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white">Record Payment</button>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Contribution" : "Record Contribution"}>
        {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-3 py-2 mb-4">{error}</div>}
        <div className="space-y-4">
          <div><label className="label">Member *</label>
            <select className="input" value={form.member_id} onChange={e => setForm(f => ({...f, member_id: e.target.value}))}>
              <option value="">Select member...</option>
              {members.map(m => <option key={m.id} value={m.id}>{m.first_name} {m.last_name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Month *</label>
              <select className="input" value={form.month} onChange={e => setForm(f => ({...f, month: e.target.value}))}>
                {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div><label className="label">Year *</label>
              <select className="input" value={form.year} onChange={e => setForm(f => ({...f, year: e.target.value}))}>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div><label className="label">Base Amount (M) *</label><input className="input" type="number" min="0" step="0.01" placeholder="0.00" value={form.amount} onChange={e => setForm(f => ({...f, amount: e.target.value}))} /></div>
          <div><label className="label">Payment Date *</label><input className="input" type="date" value={form.payment_date} onChange={e => setForm(f => ({...f, payment_date: e.target.value}))} /></div>
          {form.amount && parseFloat(form.amount) > 0 && (
            <div className={"rounded-xl p-4 border text-sm space-y-1.5 "+(late?"bg-amber-50 border-amber-200":"bg-brand-50 border-brand-200")}>
              <p className={"font-medium text-xs mb-2 "+(late?"text-amber-700":"text-brand-700")}>{late?"Late payment - 5% penalty applies":"On-time payment - no penalty"}</p>
              <div className="flex justify-between text-surface-600"><span>Base amount</span><span>{formatCurrency(form.amount)}</span></div>
              {late && <div className="flex justify-between text-amber-700"><span>Late penalty (5%)</span><span>+ {formatCurrency(penalty)}</span></div>}
              <div className="flex justify-between font-semibold text-surface-900 border-t pt-1"><span>Total due</span><span>{formatCurrency(total)}</span></div>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? "Saving..." : editing ? "Save Changes" : "Record Payment"}</button>
        </div>
      </Modal>
    </div>
  )
}
