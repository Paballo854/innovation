import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatCurrency, formatDate, MONTHS } from '../lib/utils'

export default function MemberPortal() {
  const [phone, setPhone] = useState('')
  const [member, setMember] = useState(null)
  const [statement, setStatement] = useState({ contributions: [], loans: [] })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!phone.trim()) { setError('Please enter your phone number.'); return }
    setLoading(true); setError(''); setMember(null); setSearched(true)
    const { data: members } = await supabase.from('members').select('*').eq('phone_number', phone.trim()).eq('active', true)
    if (!members || members.length === 0) { setError('No member found with that phone number. Please contact your administrator.'); setLoading(false); return }
    const m = members[0]
    setMember(m)
    const [contribRes, loansRes] = await Promise.all([
      supabase.from('contributions').select('*').eq('member_id', m.id).order('year', { ascending: false }).order('month', { ascending: false }),
      supabase.from('loans').select('*').eq('member_id', m.id).order('issue_date', { ascending: false }),
    ])
    setStatement({ contributions: contribRes.data || [], loans: loansRes.data || [] })
    setLoading(false)
  }

  const totalContrib = statement.contributions.reduce((s,c) => s + Number(c.amount||0), 0)
  const totalPenalties = statement.contributions.reduce((s,c) => s + Number(c.penalty_amount||0), 0)
  const totalLoans = statement.loans.reduce((s,l) => s + Number(l.principal_amount||0), 0)
  const outstanding = statement.loans.filter(l => l.status==='active').reduce((s,l) => s + Number(l.remaining_balance||0), 0)

  const exportPDF = async () => {
    const { default: jsPDF } = await import('jspdf')
    const { default: autoTable } = await import('jspdf-autotable')
    const doc = new jsPDF()
    const pageW = doc.internal.pageSize.getWidth()
    doc.setFillColor(21, 45, 39)
    doc.rect(0, 0, pageW, 45, 'F')
    doc.setTextColor(255,255,255)
    doc.setFontSize(18); doc.setFont('helvetica','bold')
    doc.text((member.first_name+' '+member.last_name).toUpperCase(), 14, 18)
    doc.setFontSize(9); doc.setFont('helvetica','normal')
    doc.text('Phone: '+(member.phone_number||'N/A')+'   |   Join Date: '+formatDate(member.join_date)+'   |   Status: '+(member.active?'ACTIVE':'INACTIVE'), 14, 28)
    doc.setFontSize(11); doc.setFont('helvetica','bold')
    doc.text('Member Statement', 14, 38)
    doc.setTextColor(30,45,39)
    autoTable(doc, {
      startY: 55,
      body: [
        ['Total Contributions','M '+totalContrib.toFixed(2),'Penalties Paid','M '+totalPenalties.toFixed(2)],
        ['Total Loans Taken','M '+totalLoans.toFixed(2),'Outstanding Balance','M '+outstanding.toFixed(2)],
      ],
      styles: { fontSize: 9 },
      columnStyles: { 0:{fontStyle:'bold',cellWidth:60},1:{cellWidth:40},2:{fontStyle:'bold',cellWidth:60},3:{cellWidth:40} },
      margin: { left: 14 },
    })
    doc.setFont('helvetica','bold'); doc.setFontSize(10)
    doc.text('Contribution History', 14, doc.lastAutoTable.finalY + 10)
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 14,
      head: [['Period','Payment Date','Amount','Penalty','Total','Status']],
      body: statement.contributions.map(c => [
        (MONTHS.find(m=>m.value===c.month)?.label||'')+' '+c.year,
        formatDate(c.payment_date),
        'M '+Number(c.amount).toFixed(2),
        'M '+Number(c.penalty_amount||0).toFixed(2),
        'M '+Number(c.total_paid).toFixed(2),
        c.late_penalty_applied?'LATE':'ON TIME',
      ]),
      headStyles: { fillColor:[21,45,39], textColor:255, fontSize:8 },
      styles: { fontSize:8 },
      margin: { left:14 },
    })
    doc.setFont('helvetica','bold'); doc.setFontSize(10)
    doc.text('Loan History', 14, doc.lastAutoTable.finalY + 10)
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 14,
      head: [['Issue Date','Principal','Total Due','Repaid','Balance','Due Date','Status']],
      body: statement.loans.map(l => [
        formatDate(l.issue_date),
        'M '+Number(l.principal_amount).toFixed(2),
        'M '+Number(l.total_amount_due).toFixed(2),
        'M '+Number(l.amount_repaid||0).toFixed(2),
        'M '+Number(l.remaining_balance).toFixed(2),
        formatDate(l.due_date),
        l.status.toUpperCase(),
      ]),
      headStyles: { fillColor:[21,45,39], textColor:255, fontSize:8 },
      styles: { fontSize:8 },
      margin: { left:14 },
    })
    doc.save('Statement_'+member.first_name+'_'+member.last_name+'.pdf')
  }

  return (
    <div style={{minHeight:'100vh',backgroundColor:'#f7f9f8',fontFamily:'DM Sans, sans-serif'}}>
      <div style={{backgroundColor:'#1e2d27',padding:'16px 20px',display:'flex',alignItems:'center',gap:'12px'}}>
        <div style={{width:'36px',height:'36px',borderRadius:'10px',backgroundColor:'#188558',display:'flex',alignItems:'center',justifyContent:'center'}}>
          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        </div>
        <div>
          <div style={{fontWeight:'700',fontSize:'15px',color:'white'}}>Innovation Savings</div>
          <div style={{fontSize:'11px',color:'rgba(255,255,255,0.6)'}}>Member Portal</div>
        </div>
      </div>

      <div style={{maxWidth:'600px',margin:'0 auto',padding:'24px 16px'}}>
        {!member ? (
          <div>
            <div style={{textAlign:'center',marginBottom:'32px'}}>
              <div style={{width:'64px',height:'64px',borderRadius:'20px',backgroundColor:'#188558',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 16px'}}>
                <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
              </div>
              <h1 style={{fontSize:'24px',fontWeight:'800',color:'#111c17',margin:'0 0 8px',fontFamily:'Sora, sans-serif'}}>Member Portal</h1>
              <p style={{fontSize:'14px',color:'#8fa89f',margin:0}}>Enter your phone number to view your statement</p>
            </div>

            <div style={{backgroundColor:'white',borderRadius:'20px',border:'1px solid #eef2f0',padding:'24px'}}>
              <form onSubmit={handleSearch} style={{display:'flex',flexDirection:'column',gap:'16px'}}>
                <div>
                  <label style={{display:'block',fontSize:'12px',fontWeight:'600',color:'#1e2d27',marginBottom:'8px',textTransform:'uppercase',letterSpacing:'0.05em'}}>Your Phone Number</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="e.g. 59000000"
                    style={{width:'100%',border:'1.5px solid #dde6e2',borderRadius:'12px',padding:'13px 16px',fontSize:'16px',outline:'none',boxSizing:'border-box',backgroundColor:'#f7f9f8'}}
                    onFocus={e => e.target.style.borderColor='#188558'}
                    onBlur={e => e.target.style.borderColor='#dde6e2'}
                  />
                </div>
                {error && <div style={{backgroundColor:'#fef2f2',border:'1px solid #fecaca',color:'#dc2626',fontSize:'13px',borderRadius:'10px',padding:'10px 14px'}}>{error}</div>}
                <button type="submit" disabled={loading} style={{backgroundColor:loading?'#7dd9ac':'#188558',color:'white',border:'none',borderRadius:'12px',padding:'14px',fontSize:'15px',fontWeight:'700',cursor:loading?'not-allowed':'pointer'}}>
                  {loading ? 'Searching...' : 'View My Statement'}
                </button>
              </form>
            </div>

            <p style={{textAlign:'center',fontSize:'12px',color:'#8fa89f',marginTop:'20px'}}>
              Use the phone number registered with Innovation Savings Association
            </p>
          </div>
        ) : (
          <div style={{display:'flex',flexDirection:'column',gap:'16px'}}>
            <div style={{backgroundColor:'#1e2d27',borderRadius:'20px',padding:'20px'}}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:'12px'}}>
                <div>
                  <h2 style={{fontSize:'20px',fontWeight:'800',color:'white',margin:'0 0 4px',fontFamily:'Sora, sans-serif'}}>{member.first_name} {member.last_name}</h2>
                  <p style={{fontSize:'12px',color:'rgba(255,255,255,0.6)',margin:0}}>Phone: {member.phone_number} - Joined: {formatDate(member.join_date)}</p>
                </div>
                <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
                  <button onClick={exportPDF} style={{backgroundColor:'#188558',color:'white',border:'none',borderRadius:'10px',padding:'10px 16px',fontSize:'13px',fontWeight:'600',cursor:'pointer'}}>
                    Download PDF
                  </button>
                  <button onClick={() => { setMember(null); setPhone(''); setSearched(false) }} style={{backgroundColor:'rgba(255,255,255,0.15)',color:'white',border:'1px solid rgba(255,255,255,0.3)',borderRadius:'10px',padding:'10px 16px',fontSize:'13px',fontWeight:'600',cursor:'pointer'}}>
                    Sign Out
                  </button>
                </div>
              </div>
            </div>

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px'}}>
              {[
                { label:'Total Contributions', value: formatCurrency(totalContrib), color:'#188558', bg:'#eefbf3' },
                { label:'Penalties Paid', value: formatCurrency(totalPenalties), color:'#dc2626', bg:'#fef2f2' },
                { label:'Total Loans', value: formatCurrency(totalLoans), color:'#1d4ed8', bg:'#eff6ff' },
                { label:'Outstanding', value: formatCurrency(outstanding), color:'#b45309', bg:'#fffbeb' },
              ].map(s => (
                <div key={s.label} style={{backgroundColor:'white',borderRadius:'16px',border:'1px solid #eef2f0',padding:'16px'}}>
                  <div style={{fontSize:'11px',color:'#8fa89f',marginBottom:'4px',fontWeight:'600'}}>{s.label}</div>
                  <div style={{fontSize:'20px',fontWeight:'800',color:s.color}}>{s.value}</div>
                </div>
              ))}
            </div>

            <div style={{backgroundColor:'white',borderRadius:'16px',border:'1px solid #eef2f0',overflow:'hidden'}}>
              <div style={{padding:'14px 16px',borderBottom:'1px solid #eef2f0',fontWeight:'700',fontSize:'14px',color:'#111c17'}}>Contribution History</div>
              {statement.contributions.length === 0 ? (
                <p style={{textAlign:'center',color:'#8fa89f',fontSize:'13px',padding:'24px'}}>No contributions recorded.</p>
              ) : statement.contributions.map((c, idx) => (
                <div key={c.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 16px',borderTop: idx===0?'none':'1px solid #eef2f0',backgroundColor: idx%2===0?'white':'#f7f9f8'}}>
                  <div>
                    <div style={{fontWeight:'600',fontSize:'13px',color:'#111c17'}}>{MONTHS.find(m=>m.value===c.month)?.label} {c.year}</div>
                    <div style={{fontSize:'11px',color:'#8fa89f'}}>{formatDate(c.payment_date)}</div>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <div style={{fontWeight:'700',fontSize:'13px',color:'#111c17'}}>{formatCurrency(c.total_paid)}</div>
                    <span style={{fontSize:'10px',padding:'1px 8px',borderRadius:'999px',fontWeight:'600',backgroundColor: c.late_penalty_applied?'#fef9c3':'#eefbf3',color: c.late_penalty_applied?'#854d0e':'#188558'}}>
                      {c.late_penalty_applied ? 'LATE' : 'ON TIME'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div style={{backgroundColor:'white',borderRadius:'16px',border:'1px solid #eef2f0',overflow:'hidden'}}>
              <div style={{padding:'14px 16px',borderBottom:'1px solid #eef2f0',fontWeight:'700',fontSize:'14px',color:'#111c17'}}>Loan History</div>
              {statement.loans.length === 0 ? (
                <p style={{textAlign:'center',color:'#8fa89f',fontSize:'13px',padding:'24px'}}>No loans recorded.</p>
              ) : statement.loans.map((l, idx) => (
                <div key={l.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 16px',borderTop: idx===0?'none':'1px solid #eef2f0',backgroundColor: idx%2===0?'white':'#f7f9f8'}}>
                  <div>
                    <div style={{fontWeight:'600',fontSize:'13px',color:'#111c17'}}>M {Number(l.principal_amount).toFixed(2)} Loan</div>
                    <div style={{fontSize:'11px',color:'#8fa89f'}}>Due: {formatDate(l.due_date)}</div>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <div style={{fontWeight:'700',fontSize:'13px',color:'#111c17'}}>{formatCurrency(l.remaining_balance)} left</div>
                    <span style={{fontSize:'10px',padding:'1px 8px',borderRadius:'999px',fontWeight:'600',backgroundColor: l.status==='paid'?'#eefbf3':'#fffbeb',color: l.status==='paid'?'#188558':'#854d0e'}}>
                      {l.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
