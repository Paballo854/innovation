import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Modal from '../components/ui/Modal'
import EmptyState from '../components/ui/EmptyState'
import { formatDate, formatCurrency, MONTHS } from '../lib/utils'

const emptyForm = { first_name: '', last_name: '', phone_number: '', email: '', join_date: new Date().toISOString().split("T")[0] }

export default function Members() {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [modalOpen, setModalOpen] = useState(false)
  const [statementModal, setStatementModal] = useState(false)
  const [selectedMember, setSelectedMember] = useState(null)
  const [statement, setStatement] = useState({ contributions: [], loans: [] })
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const fetchMembers = async () => {
    setLoading(true)
    const { data } = await supabase.from("members").select("*").order("member_no", { ascending: true })
    setMembers(data || [])
    setLoading(false)
  }

  useEffect(() => { fetchMembers() }, [])

  const openAdd = () => { setEditing(null); setForm(emptyForm); setError(""); setModalOpen(true) }
  const openEdit = (m) => { setEditing(m); setForm({ first_name: m.first_name, last_name: m.last_name, phone_number: m.phone_number || "", email: m.email || "", join_date: m.join_date }); setError(""); setModalOpen(true) }

  const openStatement = async (m) => {
    setSelectedMember(m)
    const [c, l] = await Promise.all([
      supabase.from("contributions").select("*").eq("member_id", m.id).order("year", { ascending: false }).order("month", { ascending: false }),
      supabase.from("loans").select("*").eq("member_id", m.id).order("issue_date", { ascending: false }),
    ])
    setStatement({ contributions: c.data || [], loans: l.data || [] })
    setStatementModal(true)
  }

  const handleSave = async () => {
    if (!form.first_name.trim() || !form.last_name.trim()) { setError("First and last name are required."); return }
    setSaving(true); setError("")
    if (editing) {
      const { error } = await supabase.from("members").update({ ...form }).eq("id", editing.id)
      if (error) { setError(error.message); setSaving(false); return }
    } else {
      const { error } = await supabase.from("members").insert([{ ...form, active: true }])
      if (error) { setError(error.message); setSaving(false); return }
    }
    setSaving(false); setModalOpen(false); fetchMembers()
  }

  const handleDelete = async (id) => {
    await supabase.from("members").delete().eq("id", id)
    setDeleteConfirm(null); fetchMembers()
  }

  const exportStatementPDF = async () => {
    const { default: jsPDF } = await import("jspdf")
    const { default: autoTable } = await import("jspdf-autotable")
    const m = selectedMember
    const doc = new jsPDF()
    const pageW = doc.internal.pageSize.getWidth()
    doc.setFillColor(21, 45, 39); doc.rect(0, 0, pageW, 45, "F")
    doc.setTextColor(255,255,255); doc.setFontSize(18); doc.setFont("helvetica","bold")
    doc.text((m.first_name + " " + m.last_name).toUpperCase(), 14, 18)
    doc.setFontSize(9); doc.setFont("helvetica","normal")
    doc.text("Phone: "+(m.phone_number||"N/A")+"   |   Email: "+(m.email||"N/A")+"   |   Join Date: "+formatDate(m.join_date)+"   |   Status: "+(m.active?"ACTIVE":"INACTIVE"), 14, 28)
    doc.setFontSize(11); doc.setFont("helvetica","bold"); doc.text("Member Statement", 14, 38)
    const totalContrib = statement.contributions.reduce((s,c)=>s+Number(c.amount||0),0)
    const totalPenalties = statement.contributions.reduce((s,c)=>s+Number(c.penalty_amount||0),0)
    const totalLoans = statement.loans.reduce((s,l)=>s+Number(l.principal_amount||0),0)
    const outstandingBalance = statement.loans.filter(l=>l.status==="active").reduce((s,l)=>s+Number(l.remaining_balance||0),0)
    doc.setTextColor(30,45,39); doc.setFontSize(10); doc.setFont("helvetica","bold"); doc.text("Summary", 14, 56)
    autoTable(doc, { startY:60, body:[["Total Contributions","M "+totalContrib.toFixed(2),"Penalties Paid","M "+totalPenalties.toFixed(2)],["Total Loans Taken","M "+totalLoans.toFixed(2),"Outstanding Balance","M "+outstandingBalance.toFixed(2)]], styles:{fontSize:9}, columnStyles:{0:{fontStyle:"bold",cellWidth:60},1:{cellWidth:40},2:{fontStyle:"bold",cellWidth:60},3:{cellWidth:40}}, margin:{left:14} })
    doc.setFont("helvetica","bold"); doc.setFontSize(10); doc.text("Contribution History", 14, doc.lastAutoTable.finalY+10)
    autoTable(doc, { startY:doc.lastAutoTable.finalY+14, head:[["Period","Payment Date","Base Amount","Penalty","Total Paid","Status"]], body:statement.contributions.map(c=>[(MONTHS.find(mm=>mm.value===c.month)?.label||"")+" "+c.year,formatDate(c.payment_date),"M "+Number(c.amount).toFixed(2),"M "+Number(c.penalty_amount||0).toFixed(2),"M "+Number(c.total_paid).toFixed(2),c.late_penalty_applied?"LATE":"ON TIME"]), headStyles:{fillColor:[21,45,39],textColor:255,fontSize:8}, styles:{fontSize:8}, didParseCell:(d)=>{if(d.column.index===5){if(d.cell.raw==="LATE"){d.cell.styles.textColor=[180,30,30];d.cell.styles.fontStyle="bold"}else if(d.cell.raw==="ON TIME"){d.cell.styles.textColor=[21,128,84];d.cell.styles.fontStyle="bold"}}}, margin:{left:14} })
    doc.setFont("helvetica","bold"); doc.setFontSize(10); doc.text("Loan History", 14, doc.lastAutoTable.finalY+10)
    autoTable(doc, { startY:doc.lastAutoTable.finalY+14, head:[["Issue Date","Principal","Total Due","Repaid","Balance","Due Date","Status"]], body:statement.loans.map(l=>[formatDate(l.issue_date),"M "+Number(l.principal_amount).toFixed(2),"M "+Number(l.total_amount_due).toFixed(2),"M "+Number(l.amount_repaid||0).toFixed(2),"M "+Number(l.remaining_balance).toFixed(2),formatDate(l.due_date),l.status.toUpperCase()]), headStyles:{fillColor:[21,45,39],textColor:255,fontSize:8}, styles:{fontSize:8}, margin:{left:14} })
    doc.save("Statement_"+m.first_name+"_"+m.last_name+".pdf")
  }

  const filtered = members.filter(m => (m.first_name+" "+m.last_name+" "+m.email+" "+m.phone_number).toLowerCase().includes(search.toLowerCase()))
  const totalContrib = statement.contributions.reduce((s,c)=>s+Number(c.amount||0),0)
  const totalPenalties = statement.contributions.reduce((s,c)=>s+Number(c.penalty_amount||0),0)
  const totalLoans = statement.loans.reduce((s,l)=>s+Number(l.principal_amount||0),0)
  const outstandingBalance = statement.loans.filter(l=>l.status==="active").reduce((s,l)=>s+Number(l.remaining_balance||0),0)

  return (
    <div className="p-4 lg:p-8 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display font-bold text-xl lg:text-2xl text-surface-900">Members</h1>
        <button onClick={openAdd} className="btn-primary text-sm">+ Add Member</button>
      </div>
      <input className="input w-full" placeholder="Search members..." value={search} onChange={e => setSearch(e.target.value)} />

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 flex justify-center"><div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <EmptyState title="No members found" description="Add your first member to get started." action={<button onClick={openAdd} className="btn-primary mx-auto">+ Add Member</button>} />
        ) : (
          <>
            {/* Mobile card view */}
            <div className="block lg:hidden divide-y divide-surface-100">
              {filtered.map(m => (
                <div key={m.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-surface-900">{m.first_name} {m.last_name}</div>
                      <div className="text-xs text-surface-400">ID: {m.member_no} - {formatDate(m.join_date)}</div>
                    </div>
                    {m.active ? <span className="badge-green">Active</span> : <span className="badge-gray">Inactive</span>}
                  </div>
                  <div className="text-xs text-surface-500">{m.phone_number || "No phone"} {m.email ? "- "+m.email : ""}</div>
                  <div className="flex gap-2 pt-1">
                    <button onClick={()=>openStatement(m)} style={{backgroundColor:"#7c3aed"}} className="flex-1 py-1.5 rounded-lg text-xs font-semibold text-white">Statement</button>
                    <button onClick={()=>openEdit(m)} style={{backgroundColor:"#188558"}} className="flex-1 py-1.5 rounded-lg text-xs font-semibold text-white">Edit</button>
                    <button onClick={()=>setDeleteConfirm(m)} style={{backgroundColor:"#dc2626"}} className="flex-1 py-1.5 rounded-lg text-xs font-semibold text-white">Delete</button>
                  </div>
                </div>
              ))}
            </div>
            {/* Desktop table view */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{backgroundColor:"#1e2d27"}}>
                    {["ID","First Name","Last Name","Phone","Email","Join Date","Status","Actions"].map(h => (
                      <th key={h} className="text-left text-xs font-bold text-white uppercase tracking-wider px-4 py-3.5">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m, idx) => (
                    <tr key={m.id} className={"hover:bg-brand-50 transition-colors "+(idx%2===0?"bg-white":"bg-surface-50")}>
                      <td className="table-td font-mono font-bold text-surface-500">{m.member_no}</td>
                      <td className="table-td font-medium text-surface-900">{m.first_name}</td>
                      <td className="table-td text-surface-700">{m.last_name}</td>
                      <td className="table-td font-mono text-surface-600">{m.phone_number||"—"}</td>
                      <td className="table-td text-surface-500">{m.email||"—"}</td>
                      <td className="table-td text-surface-500">{formatDate(m.join_date)}</td>
                      <td className="table-td">{m.active?<span className="badge-green">Active</span>:<span className="badge-gray">Inactive</span>}</td>
                      <td className="table-td">
                        <div className="flex items-center gap-2">
                          <button onClick={()=>openStatement(m)} style={{backgroundColor:"#7c3aed"}} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white">Statement</button>
                          <button onClick={()=>openEdit(m)} style={{backgroundColor:"#188558"}} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white">Edit</button>
                          <button onClick={()=>setDeleteConfirm(m)} style={{backgroundColor:"#dc2626"}} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <Modal open={modalOpen} onClose={()=>setModalOpen(false)} title={editing?"Edit Member":"Add New Member"}>
        {error&&<div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-3 py-2 mb-4">{error}</div>}
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">First Name *</label><input className="input" value={form.first_name} onChange={e=>setForm(f=>({...f,first_name:e.target.value}))} placeholder="Thabo" /></div>
          <div><label className="label">Last Name *</label><input className="input" value={form.last_name} onChange={e=>setForm(f=>({...f,last_name:e.target.value}))} placeholder="Mokoena" /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone_number} onChange={e=>setForm(f=>({...f,phone_number:e.target.value}))} placeholder="59000000" /></div>
          <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="thabo@example.com" /></div>
          <div className="col-span-2"><label className="label">Join Date</label><input className="input" type="date" value={form.join_date} onChange={e=>setForm(f=>({...f,join_date:e.target.value}))} /></div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={()=>setModalOpen(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">{saving?"Saving...":editing?"Save Changes":"Add Member"}</button>
        </div>
      </Modal>

      <Modal open={!!deleteConfirm} onClose={()=>setDeleteConfirm(null)} title="Delete Member" size="sm">
        <p className="text-sm text-surface-600 mb-6">Delete <strong>{deleteConfirm?.first_name} {deleteConfirm?.last_name}</strong>?</p>
        <div className="flex justify-end gap-3">
          <button onClick={()=>setDeleteConfirm(null)} className="btn-secondary">Cancel</button>
          <button onClick={()=>handleDelete(deleteConfirm.id)} style={{backgroundColor:"#dc2626"}} className="px-4 py-2 rounded-xl text-white text-sm font-medium">Delete</button>
        </div>
      </Modal>

      <Modal open={statementModal} onClose={()=>setStatementModal(false)} title={"Statement - "+(selectedMember?.first_name+" "+selectedMember?.last_name)} size="xl">
        {selectedMember && (
          <div className="space-y-5">
            <div style={{backgroundColor:"#1e2d27"}} className="rounded-xl p-4 text-white">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="font-bold text-lg text-white">{(selectedMember.first_name+" "+selectedMember.last_name).toUpperCase()}</h2>
                  <p className="text-xs mt-1 opacity-80">{selectedMember.phone_number||"N/A"} | {selectedMember.email||"N/A"} | {formatDate(selectedMember.join_date)}</p>
                </div>
                <button onClick={exportStatementPDF} style={{backgroundColor:"#188558"}} className="px-3 py-2 rounded-xl text-white text-xs font-semibold">Export PDF</button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="card p-3 border-l-4 border-brand-500"><div className="text-xs text-surface-400 mb-1">Contributions</div><div className="font-bold text-lg text-brand-600">{formatCurrency(totalContrib)}</div></div>
              <div className="card p-3 border-l-4 border-red-400"><div className="text-xs text-surface-400 mb-1">Penalties</div><div className="font-bold text-lg text-red-500">{formatCurrency(totalPenalties)}</div></div>
              <div className="card p-3 border-l-4 border-blue-400"><div className="text-xs text-surface-400 mb-1">Total Loans</div><div className="font-bold text-lg text-blue-500">{formatCurrency(totalLoans)}</div></div>
              <div className="card p-3 border-l-4 border-amber-400"><div className="text-xs text-surface-400 mb-1">Outstanding</div><div className="font-bold text-lg text-amber-500">{formatCurrency(outstandingBalance)}</div></div>
            </div>
            <div>
              <h3 className="font-bold text-surface-900 mb-2 text-sm">Contribution History</h3>
              {statement.contributions.length===0 ? <p className="text-sm text-surface-400 text-center py-4">No contributions.</p> : (
                <div className="space-y-2">
                  {statement.contributions.map((c,i)=>(
                    <div key={c.id} className="rounded-lg border border-surface-200 px-3 py-2 flex justify-between items-center text-sm">
                      <div>
                        <div className="font-medium">{MONTHS.find(mm=>mm.value===c.month)?.label} {c.year}</div>
                        <div className="text-xs text-surface-400">{formatDate(c.payment_date)}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{formatCurrency(c.total_paid)}</div>
                        <div className="text-xs font-bold">{c.late_penalty_applied?<span className="text-red-500">LATE</span>:<span className="text-brand-600">ON TIME</span>}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <h3 className="font-bold text-surface-900 mb-2 text-sm">Loan History</h3>
              {statement.loans.length===0 ? <p className="text-sm text-surface-400 text-center py-4">No loans.</p> : (
                <div className="space-y-2">
                  {statement.loans.map((l,i)=>(
                    <div key={l.id} className="rounded-lg border border-surface-200 px-3 py-2 flex justify-between items-center text-sm">
                      <div>
                        <div className="font-medium">{formatCurrency(l.principal_amount)}</div>
                        <div className="text-xs text-surface-400">Due: {formatDate(l.due_date)}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{formatCurrency(l.remaining_balance)} left</div>
                        <div className="text-xs font-bold">{l.status==="paid"?<span className="text-brand-600">PAID</span>:<span className="text-amber-500">ACTIVE</span>}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
