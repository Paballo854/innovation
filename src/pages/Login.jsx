import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [showMemberModal, setShowMemberModal] = useState(false)
  const [phone, setPhone] = useState('')
  const [memberLoading, setMemberLoading] = useState(false)
  const [memberError, setMemberError] = useState('')
  const [member, setMember] = useState(null)
  const [statement, setStatement] = useState({ contributions: [], loans: [] })

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

  const formatCurrency = (amount) => `M ${Number(amount||0).toLocaleString('en-LS', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }) : '-'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await signIn(email, password)
    setLoading(false)
    if (error) { setError('Invalid credentials. Please try again.') } else { navigate('/') }
  }

  const handleMemberSearch = async (e) => {
    e.preventDefault()
    if (!phone.trim()) { setMemberError('Please enter your phone number.'); return }
    setMemberLoading(true); setMemberError(''); setMember(null)
    const { supabase } = await import('../lib/supabase')
    const { data: members } = await supabase.from('members').select('*').eq('phone_number', phone.trim()).eq('active', true)
    if (!members || members.length === 0) { setMemberError('No member found. Please contact your administrator.'); setMemberLoading(false); return }
    const m = members[0]
    setMember(m)
    const [contribRes, loansRes] = await Promise.all([
      supabase.from('contributions').select('*').eq('member_id', m.id).order('year', { ascending: false }).order('month', { ascending: false }),
      supabase.from('loans').select('*').eq('member_id', m.id).order('issue_date', { ascending: false }),
    ])
    setStatement({ contributions: contribRes.data || [], loans: loansRes.data || [] })
    setMemberLoading(false)
  }

  const totalContrib = statement.contributions.reduce((s,c) => s + Number(c.amount||0), 0)
  const totalPenalties = statement.contributions.reduce((s,c) => s + Number(c.penalty_amount||0), 0)
  const totalLoans = statement.loans.reduce((s,l) => s + Number(l.principal_amount||0), 0)
  const outstanding = statement.loans.filter(l => l.status==='active').reduce((s,l) => s + Number(l.remaining_balance||0), 0)

  return (
    <div style={{minHeight:'100vh',position:'relative',display:'flex',flexDirection:'column',fontFamily:'DM Sans, sans-serif'}}>
      <img src="/innovation.png" alt="bg" style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',zIndex:0}} />
      <div style={{position:'absolute',inset:0,background:'rgba(10,30,20,0.65)',zIndex:1}} />

      <nav style={{position:'relative',zIndex:3,display:'flex',alignItems:'center',justifyContent:'space-between',padding:'16px 20px',borderBottom:'1px solid rgba(255,255,255,0.1)'}}>
        <div style={{display:'flex',alignItems:'center',gap:'12px'}}>
          <div style={{width:'40px',height:'40px',borderRadius:'10px',backgroundColor:'#188558',display:'flex',alignItems:'center',justifyContent:'center'}}>
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <div>
            <div style={{fontWeight:'800',fontSize:'15px',color:'white',fontFamily:'Sora, sans-serif'}}>Innovation Savings</div>
            <div style={{fontSize:'11px',color:'rgba(255,255,255,0.6)'}}>Association - Lesotho</div>
          </div>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
          <button onClick={() => { setShowMemberModal(true); setMember(null); setPhone(''); setMemberError('') }}
            style={{display:'flex',alignItems:'center',gap:'6px',color:'white',fontSize:'13px',fontWeight:'600',background:'rgba(255,255,255,0.1)',border:'1px solid rgba(255,255,255,0.2)',borderRadius:'10px',padding:'9px 14px',cursor:'pointer'}}>
            <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
            Member Portal
          </button>
          <button onClick={() => setShowModal(true)}
            style={{display:'flex',alignItems:'center',gap:'6px',color:'white',fontSize:'13px',fontWeight:'600',background:'rgba(255,255,255,0.15)',border:'1px solid rgba(255,255,255,0.3)',borderRadius:'10px',padding:'9px 14px',cursor:'pointer'}}>
            <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>
            Admin Login
          </button>
        </div>
      </nav>

      <div style={{position:'relative',zIndex:2,flex:1,display:'flex',alignItems:'center',justifyContent:'center',padding:'40px 16px',textAlign:'center'}}>
        <div>
          <p style={{color:'rgba(255,255,255,0.7)',fontSize:'13px',letterSpacing:'0.15em',textTransform:'uppercase',marginBottom:'16px',fontWeight:'600'}}>Innovation Savings Association</p>
          <h1 style={{fontSize:'clamp(2.2rem,6vw,3.5rem)',fontWeight:'800',color:'white',fontFamily:'Sora, sans-serif',lineHeight:'1.15',margin:'0 0 20px'}}>
            Managing Savings,<br/>Building Futures.
          </h1>
          <p style={{color:'rgba(255,255,255,0.7)',fontSize:'15px',maxWidth:'480px',margin:'0 auto 32px',lineHeight:'1.7'}}>
            A complete management system for contributions, loans and member statements - built for Lesotho.
          </p>
          <div style={{display:'flex',gap:'16px',justifyContent:'center',flexWrap:'wrap'}}>
            <button onClick={() => { setShowMemberModal(true); setMember(null); setPhone(''); setMemberError('') }}
              style={{backgroundColor:'white',color:'#188558',border:'none',borderRadius:'12px',padding:'14px 28px',fontSize:'15px',fontWeight:'700',cursor:'pointer'}}>
              Member Portal
            </button>
            <button onClick={() => setShowModal(true)}
              style={{backgroundColor:'#188558',color:'white',border:'none',borderRadius:'12px',padding:'14px 28px',fontSize:'15px',fontWeight:'700',cursor:'pointer'}}>
              Admin Login
            </button>
          </div>
        </div>
      </div>

      <div style={{position:'relative',zIndex:3,textAlign:'center',padding:'16px',display:'flex',alignItems:'center',justifyContent:'center',gap:'8px'}}>
        <div style={{width:'8px',height:'8px',borderRadius:'50%',backgroundColor:'#25a56d'}}></div>
        <span style={{fontSize:'12px',color:'rgba(255,255,255,0.5)'}}>System Online - Innovation Savings Association - Lesotho</span>
      </div>

      {showModal && (
        <div style={{position:'fixed',inset:0,zIndex:50,display:'flex',alignItems:'center',justifyContent:'center',padding:'16px'}}>
          <div style={{position:'absolute',inset:0,backgroundColor:'rgba(0,0,0,0.5)'}} onClick={() => setShowModal(false)} />
          <div style={{position:'relative',backgroundColor:'white',borderRadius:'20px',padding:'32px',width:'100%',maxWidth:'380px',boxShadow:'0 25px 50px rgba(0,0,0,0.4)'}}>
            <button onClick={() => setShowModal(false)} style={{position:'absolute',top:'12px',right:'12px',background:'#f0f0f0',border:'none',cursor:'pointer',color:'#555',fontSize:'18px',width:'32px',height:'32px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:'bold'}}>x</button>
            <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'20px'}}>
              <div style={{width:'36px',height:'36px',borderRadius:'9px',backgroundColor:'#188558',display:'flex',alignItems:'center',justifyContent:'center'}}>
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <div>
                <div style={{fontWeight:'700',fontSize:'14px',color:'#111c17'}}>Admin Login</div>
                <div style={{fontSize:'11px',color:'#8fa89f'}}>Administrator access only</div>
              </div>
            </div>
            {error && <div style={{backgroundColor:'#fef2f2',border:'1px solid #fecaca',color:'#dc2626',fontSize:'13px',borderRadius:'10px',padding:'10px 14px',marginBottom:'16px'}}>{error}</div>}
            <form onSubmit={handleSubmit} style={{display:'flex',flexDirection:'column',gap:'14px'}}>
              <div>
                <label style={{display:'block',fontSize:'12px',fontWeight:'600',color:'#1e2d27',marginBottom:'6px',textTransform:'uppercase',letterSpacing:'0.05em'}}>Email</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="admin@innovation.com"
                  style={{width:'100%',border:'1.5px solid #dde6e2',borderRadius:'10px',padding:'11px 14px',fontSize:'14px',outline:'none',boxSizing:'border-box',backgroundColor:'#f7f9f8'}}
                  onFocus={e => e.target.style.borderColor='#188558'} onBlur={e => e.target.style.borderColor='#dde6e2'} />
              </div>
              <div>
                <label style={{display:'block',fontSize:'12px',fontWeight:'600',color:'#1e2d27',marginBottom:'6px',textTransform:'uppercase',letterSpacing:'0.05em'}}>Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="........"
                  style={{width:'100%',border:'1.5px solid #dde6e2',borderRadius:'10px',padding:'11px 14px',fontSize:'14px',outline:'none',boxSizing:'border-box',backgroundColor:'#f7f9f8'}}
                  onFocus={e => e.target.style.borderColor='#188558'} onBlur={e => e.target.style.borderColor='#dde6e2'} />
              </div>
              <button type="submit" disabled={loading}
                style={{backgroundColor:loading?'#7dd9ac':'#188558',color:'white',border:'none',borderRadius:'10px',padding:'13px',fontSize:'15px',fontWeight:'700',cursor:loading?'not-allowed':'pointer'}}
                onMouseEnter={e => { if(!loading) e.target.style.backgroundColor='#146a48' }}
                onMouseLeave={e => { if(!loading) e.target.style.backgroundColor='#188558' }}>
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          </div>
        </div>
      )}

      {showMemberModal && (
        <div style={{position:'fixed',inset:0,zIndex:50,display:'flex',alignItems:'center',justifyContent:'center',padding:'16px',overflowY:'auto'}}>
          <div style={{position:'absolute',inset:0,backgroundColor:'rgba(0,0,0,0.5)'}} onClick={() => { setShowMemberModal(false); setMember(null) }} />
          <div style={{position:'relative',backgroundColor:'white',borderRadius:'20px',padding:'24px',width:'100%',maxWidth:'420px',boxShadow:'0 25px 50px rgba(0,0,0,0.4)',margin:'auto'}}>
            <button onClick={() => { setShowMemberModal(false); setMember(null) }} style={{position:'absolute',top:'12px',right:'12px',background:'#f0f0f0',border:'none',cursor:'pointer',color:'#555',fontSize:'18px',width:'32px',height:'32px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:'bold'}}>x</button>

            {!member ? (
              <div>
                <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'20px'}}>
                  <div style={{width:'36px',height:'36px',borderRadius:'9px',backgroundColor:'#188558',display:'flex',alignItems:'center',justifyContent:'center'}}>
                    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                  </div>
                  <div>
                    <div style={{fontWeight:'700',fontSize:'14px',color:'#111c17'}}>Member Portal</div>
                    <div style={{fontSize:'11px',color:'#8fa89f'}}>View your statement</div>
                  </div>
                </div>
                {memberError && <div style={{backgroundColor:'#fef2f2',border:'1px solid #fecaca',color:'#dc2626',fontSize:'13px',borderRadius:'10px',padding:'10px 14px',marginBottom:'16px'}}>{memberError}</div>}
                <form onSubmit={handleMemberSearch} style={{display:'flex',flexDirection:'column',gap:'14px'}}>
                  <div>
                    <label style={{display:'block',fontSize:'12px',fontWeight:'600',color:'#1e2d27',marginBottom:'6px',textTransform:'uppercase',letterSpacing:'0.05em'}}>Your Phone Number</label>
                    <input type="text" value={phone} onChange={e => setPhone(e.target.value)} required placeholder="e.g. 59000000"
                      style={{width:'100%',border:'1.5px solid #dde6e2',borderRadius:'10px',padding:'11px 14px',fontSize:'14px',outline:'none',boxSizing:'border-box',backgroundColor:'#f7f9f8'}}
                      onFocus={e => e.target.style.borderColor='#188558'} onBlur={e => e.target.style.borderColor='#dde6e2'} />
                  </div>
                  <button type="submit" disabled={memberLoading}
                    style={{backgroundColor:memberLoading?'#7dd9ac':'#188558',color:'white',border:'none',borderRadius:'10px',padding:'13px',fontSize:'15px',fontWeight:'700',cursor:memberLoading?'not-allowed':'pointer'}}>
                    {memberLoading ? 'Searching...' : 'View My Statement'}
                  </button>
                </form>
              </div>
            ) : (
              <div>
                <div style={{backgroundColor:'#1e2d27',borderRadius:'14px',padding:'16px',marginBottom:'16px'}}>
                  <div style={{fontWeight:'800',fontSize:'16px',color:'white',marginBottom:'4px'}}>{member.first_name} {member.last_name}</div>
                  <div style={{fontSize:'11px',color:'rgba(255,255,255,0.6)'}}>Phone: {member.phone_number} - Joined: {formatDate(member.join_date)}</div>
                </div>

                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'8px',marginBottom:'16px'}}>
                  {[
                    { label:'Contributions', value: formatCurrency(totalContrib), color:'#188558' },
                    { label:'Penalties', value: formatCurrency(totalPenalties), color:'#dc2626' },
                    { label:'Total Loans', value: formatCurrency(totalLoans), color:'#1d4ed8' },
                    { label:'Outstanding', value: formatCurrency(outstanding), color:'#b45309' },
                  ].map(s => (
                    <div key={s.label} style={{backgroundColor:'#f7f9f8',borderRadius:'12px',padding:'12px'}}>
                      <div style={{fontSize:'10px',color:'#8fa89f',marginBottom:'2px',fontWeight:'600'}}>{s.label}</div>
                      <div style={{fontSize:'16px',fontWeight:'800',color:s.color}}>{s.value}</div>
                    </div>
                  ))}
                </div>

                <div style={{marginBottom:'12px'}}>
                  <div style={{fontWeight:'700',fontSize:'13px',color:'#111c17',marginBottom:'8px'}}>Contributions</div>
                  <div style={{maxHeight:'180px',overflowY:'auto',borderRadius:'12px',border:'1px solid #eef2f0'}}>
                    {statement.contributions.length === 0 ? (
                      <p style={{textAlign:'center',color:'#8fa89f',fontSize:'12px',padding:'16px'}}>No contributions yet.</p>
                    ) : statement.contributions.map((c, idx) => (
                      <div key={c.id} style={{display:'flex',justifyContent:'space-between',padding:'10px 12px',borderTop:idx===0?'none':'1px solid #eef2f0',backgroundColor:idx%2===0?'white':'#f7f9f8'}}>
                        <div>
                          <div style={{fontSize:'12px',fontWeight:'600',color:'#111c17'}}>{MONTHS[c.month-1]} {c.year}</div>
                          <div style={{fontSize:'10px',color:'#8fa89f'}}>{formatDate(c.payment_date)}</div>
                        </div>
                        <div style={{textAlign:'right'}}>
                          <div style={{fontSize:'12px',fontWeight:'700',color:'#111c17'}}>{formatCurrency(c.total_paid)}</div>
                          <span style={{fontSize:'9px',padding:'1px 6px',borderRadius:'999px',fontWeight:'600',backgroundColor:c.late_penalty_applied?'#fef9c3':'#eefbf3',color:c.late_penalty_applied?'#854d0e':'#188558'}}>
                            {c.late_penalty_applied ? 'LATE' : 'ON TIME'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div style={{fontWeight:'700',fontSize:'13px',color:'#111c17',marginBottom:'8px'}}>Loans</div>
                  <div style={{maxHeight:'150px',overflowY:'auto',borderRadius:'12px',border:'1px solid #eef2f0'}}>
                    {statement.loans.length === 0 ? (
                      <p style={{textAlign:'center',color:'#8fa89f',fontSize:'12px',padding:'16px'}}>No loans yet.</p>
                    ) : statement.loans.map((l, idx) => (
                      <div key={l.id} style={{display:'flex',justifyContent:'space-between',padding:'10px 12px',borderTop:idx===0?'none':'1px solid #eef2f0',backgroundColor:idx%2===0?'white':'#f7f9f8'}}>
                        <div>
                          <div style={{fontSize:'12px',fontWeight:'600',color:'#111c17'}}>M {Number(l.principal_amount).toFixed(2)}</div>
                          <div style={{fontSize:'10px',color:'#8fa89f'}}>Due: {formatDate(l.due_date)}</div>
                        </div>
                        <div style={{textAlign:'right'}}>
                          <div style={{fontSize:'12px',fontWeight:'700',color:'#111c17'}}>{formatCurrency(l.remaining_balance)} left</div>
                          <span style={{fontSize:'9px',padding:'1px 6px',borderRadius:'999px',fontWeight:'600',backgroundColor:l.status==='paid'?'#eefbf3':'#fffbeb',color:l.status==='paid'?'#188558':'#854d0e'}}>
                            {l.status.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button onClick={() => { setMember(null); setPhone('') }} style={{width:'100%',marginTop:'16px',backgroundColor:'#f7f9f8',color:'#8fa89f',border:'1px solid #eef2f0',borderRadius:'10px',padding:'10px',fontSize:'13px',fontWeight:'600',cursor:'pointer'}}>
                  Search Another Member
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
