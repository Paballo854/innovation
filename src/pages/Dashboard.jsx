import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatCurrency, formatDate, isLoanOverdue } from '../lib/utils'
import { Link } from 'react-router-dom'

const StatCard = ({ label, value, sub, color, icon }) => {
  const colors = {
    brand: { bg:'#eefbf3', text:'#188558', icon:'#188558' },
    blue:  { bg:'#eff6ff', text:'#1d4ed8', icon:'#3b82f6' },
    amber: { bg:'#fffbeb', text:'#b45309', icon:'#f59e0b' },
    red:   { bg:'#fef2f2', text:'#dc2626', icon:'#ef4444' },
    purple:{ bg:'#f5f3ff', text:'#7c3aed', icon:'#8b5cf6' },
    green: { bg:'#f0fdf4', text:'#15803d', icon:'#22c55e' },
  }
  const c = colors[color] || colors.brand
  return (
    <div style={{backgroundColor:'white',borderRadius:'16px',border:'1px solid #eef2f0',padding:'16px',display:'flex',alignItems:'flex-start',gap:'12px'}}>
      <div style={{width:'40px',height:'40px',borderRadius:'12px',backgroundColor:c.bg,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,color:c.icon}}>
        {icon}
      </div>
      <div style={{minWidth:0}}>
        <div style={{fontSize:'11px',fontWeight:'600',color:'#8fa89f',textTransform:'uppercase',letterSpacing:'0.05em',marginBottom:'2px'}}>{label}</div>
        <div style={{fontWeight:'700',fontSize:'18px',color:'#111c17',lineHeight:'1.2',wordBreak:'break-word'}}>{value}</div>
        {sub && <div style={{fontSize:'11px',color:'#8fa89f',marginTop:'2px'}}>{sub}</div>}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState({ totalMembers:0, activeMembers:0, totalContributions:0, activeLoans:0, totalLoanBalance:0, overdueLoans:0, penaltiesCollected:0, totalLoansIssued:0, availableBalance:0 })
  const [recentContributions, setRecentContributions] = useState([])
  const [recentLoans, setRecentLoans] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      const [membersRes, contribRes, loansRes] = await Promise.all([
        supabase.from('members').select('id, active'),
        supabase.from('contributions').select('total_paid, penalty_amount'),
        supabase.from('loans').select('*, members(first_name, last_name)').order('issue_date', { ascending: false }),
      ])
      const members = membersRes.data || []
      const contributions = contribRes.data || []
      const loans = loansRes.data || []
      const activeLoans = loans.filter(l => l.status === 'active')
      const overdueLoans = activeLoans.filter(l => isLoanOverdue(l.due_date))
      const totalContributions = contributions.reduce((s,c) => s + Number(c.total_paid||0), 0)
      const totalLoansIssued = activeLoans.reduce((s,l) => s + Number(l.principal_amount||0), 0)
      const availableBalance = totalContributions - totalLoansIssued
      setStats({
        totalMembers: members.length,
        activeMembers: members.filter(m => m.active).length,
        totalContributions,
        activeLoans: activeLoans.length,
        totalLoanBalance: activeLoans.reduce((s,l) => s + Number(l.remaining_balance||0), 0),
        overdueLoans: overdueLoans.length,
        penaltiesCollected: contributions.reduce((s,c) => s + Number(c.penalty_amount||0), 0),
        totalLoansIssued,
        availableBalance,
      })
      const recentC = await supabase.from('contributions').select('*, members(first_name, last_name)').order('payment_date', { ascending: false }).limit(5)
      setRecentContributions(recentC.data || [])
      setRecentLoans(loans.slice(0, 5))
      setLoading(false)
    }
    fetchData()
  }, [])

  if (loading) return (
    <div style={{padding:'40px',display:'flex',justifyContent:'center'}}>
      <div style={{width:'24px',height:'24px',border:'2px solid #188558',borderTopColor:'transparent',borderRadius:'50%',animation:'spin 0.8s linear infinite'}} />
    </div>
  )

  return (
    <div style={{padding:'16px',maxWidth:'100%'}} className="lg:p-8">
      <div style={{marginBottom:'20px'}}>
        <h1 style={{fontWeight:'800',fontSize:'22px',color:'#111c17',margin:0,fontFamily:'Sora, sans-serif'}}>Dashboard</h1>
        <p style={{fontSize:'13px',color:'#8fa89f',margin:'2px 0 0'}}>Innovation Savings Association - Overview</p>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px',marginBottom:'20px'}}>
        <StatCard label="Active Members" value={stats.activeMembers} sub={`${stats.totalMembers} total`} color="brand"
          icon={<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>}
        />
        <StatCard label="Contributions" value={formatCurrency(stats.totalContributions)} sub={`${formatCurrency(stats.penaltiesCollected)} penalties`} color="blue"
          icon={<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>}
        />
        <StatCard label="Loans Issued" value={formatCurrency(stats.totalLoansIssued)} sub={`${stats.activeLoans} active`} color="amber"
          icon={<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>}
        />
        <StatCard label="Available Balance" value={formatCurrency(stats.availableBalance)} sub="After active loans" color={stats.availableBalance >= 0 ? 'green' : 'red'}
          icon={<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>}
        />
        <StatCard label="Outstanding" value={formatCurrency(stats.totalLoanBalance)} sub="Yet to be repaid" color="purple"
          icon={<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z"/></svg>}
        />
        <StatCard label="Overdue Loans" value={stats.overdueLoans} sub="Require attention" color={stats.overdueLoans > 0 ? 'red' : 'brand'}
          icon={<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>}
        />
      </div>

      <div style={{display:'flex',flexDirection:'column',gap:'16px'}}>
        <div style={{backgroundColor:'white',borderRadius:'16px',border:'1px solid #eef2f0',overflow:'hidden'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 16px',borderBottom:'1px solid #eef2f0'}}>
            <span style={{fontWeight:'600',fontSize:'14px',color:'#111c17'}}>Recent Contributions</span>
            <Link to="/contributions" style={{fontSize:'12px',color:'#188558',fontWeight:'600',textDecoration:'none'}}>View all</Link>
          </div>
          {recentContributions.length === 0 ? (
            <p style={{textAlign:'center',color:'#8fa89f',fontSize:'13px',padding:'24px'}}>No contributions yet</p>
          ) : (
            <div>
              {recentContributions.map((c, idx) => (
                <div key={c.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 16px',borderTop: idx===0?'none':'1px solid #eef2f0',backgroundColor: idx%2===0?'white':'#f7f9f8'}}>
                  <div>
                    <div style={{fontWeight:'600',fontSize:'13px',color:'#111c17'}}>{c.members?.first_name} {c.members?.last_name}</div>
                    <div style={{fontSize:'11px',color:'#8fa89f'}}>{formatDate(c.payment_date)}</div>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <div style={{fontWeight:'700',fontSize:'13px',color:'#111c17'}}>{formatCurrency(c.total_paid)}</div>
                    {c.late_penalty_applied && <span style={{fontSize:'10px',backgroundColor:'#fef9c3',color:'#854d0e',padding:'1px 6px',borderRadius:'999px',fontWeight:'600'}}>LATE</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{backgroundColor:'white',borderRadius:'16px',border:'1px solid #eef2f0',overflow:'hidden'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 16px',borderBottom:'1px solid #eef2f0'}}>
            <span style={{fontWeight:'600',fontSize:'14px',color:'#111c17'}}>Recent Loans</span>
            <Link to="/loans" style={{fontSize:'12px',color:'#188558',fontWeight:'600',textDecoration:'none'}}>View all</Link>
          </div>
          {recentLoans.length === 0 ? (
            <p style={{textAlign:'center',color:'#8fa89f',fontSize:'13px',padding:'24px'}}>No loans yet</p>
          ) : (
            <div>
              {recentLoans.map((l, idx) => {
                const overdue = l.status === 'active' && isLoanOverdue(l.due_date)
                return (
                  <div key={l.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 16px',borderTop: idx===0?'none':'1px solid #eef2f0',backgroundColor: idx%2===0?'white':'#f7f9f8'}}>
                    <div>
                      <div style={{fontWeight:'600',fontSize:'13px',color:'#111c17'}}>{l.members?.first_name} {l.members?.last_name}</div>
                      <div style={{fontSize:'11px',color:'#8fa89f'}}>{formatDate(l.issue_date)}</div>
                    </div>
                    <div style={{textAlign:'right'}}>
                      <div style={{fontWeight:'700',fontSize:'13px',color:'#111c17'}}>{formatCurrency(l.total_amount_due)}</div>
                      {l.status === 'paid'
                        ? <span style={{fontSize:'10px',backgroundColor:'#eefbf3',color:'#188558',padding:'1px 6px',borderRadius:'999px',fontWeight:'600'}}>PAID</span>
                        : overdue
                        ? <span style={{fontSize:'10px',backgroundColor:'#fef2f2',color:'#dc2626',padding:'1px 6px',borderRadius:'999px',fontWeight:'600'}}>OVERDUE</span>
                        : <span style={{fontSize:'10px',backgroundColor:'#fef9c3',color:'#854d0e',padding:'1px 6px',borderRadius:'999px',fontWeight:'600'}}>ACTIVE</span>
                      }
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
