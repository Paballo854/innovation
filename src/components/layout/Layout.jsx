import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useState } from 'react'

const navItems = [
  { to: '/', label: 'Dashboard', exact: true, icon: <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg> },
  { to: '/members', label: 'Members', icon: <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg> },
  { to: '/contributions', label: 'Contributions', icon: <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg> },
  { to: '/loans', label: 'Loans', icon: <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> },
  { to: '/reports', label: 'Reports', icon: <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg> },
]

export default function Layout() {
  const { signOut, session } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleSignOut = async () => { await signOut(); navigate('/login') }

  const Sidebar = () => (
    <aside style={{display:'flex',flexDirection:'column',height:'100%',backgroundColor:'white',borderRight:'1px solid #eef2f0',width:'224px'}}>
      <div style={{display:'flex',alignItems:'center',gap:'12px',padding:'20px',borderBottom:'1px solid #eef2f0'}}>
        <div style={{width:'32px',height:'32px',borderRadius:'10px',backgroundColor:'#188558',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </div>
        <div>
          <div style={{fontWeight:'700',fontSize:'14px',color:'#111c17',lineHeight:'1.2'}}>Innovation</div>
          <div style={{fontSize:'11px',color:'#8fa89f',lineHeight:'1.2'}}>Savings Association</div>
        </div>
      </div>
      <nav style={{flex:1,padding:'12px',overflowY:'auto'}}>
        {navItems.map(item => (
          <NavLink key={item.to} to={item.to} end={item.exact} onClick={() => setMobileOpen(false)}
            style={({ isActive }) => ({
              display:'flex',alignItems:'center',gap:'10px',padding:'10px 12px',borderRadius:'12px',
              fontSize:'14px',fontWeight:'500',textDecoration:'none',marginBottom:'2px',
              backgroundColor: isActive ? '#188558' : 'transparent',
              color: isActive ? 'white' : '#4f6b63',
              transition:'all 0.15s'
            })}
          >
            {item.icon}{item.label}
          </NavLink>
        ))}
      </nav>
      <div style={{padding:'12px',borderTop:'1px solid #eef2f0'}}>
        <div style={{padding:'8px 12px',marginBottom:'4px'}}>
          <div style={{fontSize:'12px',fontWeight:'500',color:'#3a5249',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{session?.user?.email}</div>
          <div style={{fontSize:'11px',color:'#8fa89f'}}>Administrator</div>
        </div>
        <button onClick={handleSignOut} style={{width:'100%',display:'flex',alignItems:'center',gap:'10px',padding:'8px 12px',borderRadius:'12px',fontSize:'13px',color:'#8fa89f',background:'none',border:'none',cursor:'pointer',textAlign:'left'}}>
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
          Sign out
        </button>
      </div>
    </aside>
  )

  return (
    <div style={{display:'flex',height:'100vh',backgroundColor:'#f7f9f8',overflow:'hidden'}}>
      {/* Desktop sidebar */}
      <div className="hidden md:flex" style={{flexShrink:0}}>
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div style={{position:'fixed',inset:0,zIndex:40}} className="md:hidden">
          <div style={{position:'absolute',inset:0,backgroundColor:'rgba(0,0,0,0.4)'}} onClick={() => setMobileOpen(false)} />
          <div style={{position:'absolute',left:0,top:0,bottom:0,width:'224px',zIndex:50}}>
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main content */}
      <div style={{flex:1,display:'flex',flexDirection:'column',minWidth:0,overflow:'hidden'}}>
        {/* Mobile top bar */}
        <div className="md:hidden" style={{display:'flex',alignItems:'center',gap:'12px',padding:'12px 16px',backgroundColor:'white',borderBottom:'1px solid #eef2f0'}}>
          <button onClick={() => setMobileOpen(true)} style={{padding:'6px',borderRadius:'8px',background:'none',border:'none',cursor:'pointer',color:'#4f6b63'}}>
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <span style={{fontWeight:'700',fontSize:'14px',color:'#111c17'}}>Innovation Savings</span>
        </div>

        <main style={{flex:1,overflowY:'auto'}}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
