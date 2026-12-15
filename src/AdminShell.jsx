import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, CalendarDays, Check, ChevronDown, ChevronRight, CircleHelp, FileText, LayoutDashboard, Menu, MessageSquare, MoreHorizontal, Settings2, Users, X } from 'lucide-react'

const navigation = [
  { label: 'Overview', href: '/', icon: LayoutDashboard },
  { label: 'Bookings', href: '/', icon: CalendarDays },
  { label: 'Customers', href: '/', icon: Users },
  { label: 'Knowledge base', href: '/', icon: FileText },
  { label: 'Approvals', href: '/approvals', icon: Check, count: '2' },
  { label: 'Chat inbox', href: '/chat', icon: MessageSquare },
]

export default function AdminShell({ active, children }) {
  const [mobileNav, setMobileNav] = useState(false)
  const navigate = useNavigate()

  return (
    <div className="app-shell d-flex min-vh-100">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <Link to="/" className="brand-lockup" aria-label="BizPilot home"><span className="brand-mark"><img src="/bizpilot-mark.png" alt="" /></span><span className="brand-copy"><span className="brand-wordmark">BizPilot<span className="brand-period">.</span></span><span className="brand-tagline">Less busywork. More business.</span></span></Link>
        <button className="workspace-switch" type="button"><span className="workspace-avatar">S</span><span className="workspace-copy"><strong>Studio Sol</strong><small>Workspace</small></span><ChevronDown size={15} /></button>
        <div className="nav-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map(({ label, href, icon: Icon, count }) => <Link key={label} to={href} className={`nav-item ${active === label ? 'active' : ''}`} onClick={() => setMobileNav(false)}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{count && <span className="nav-count">{count}</span>}</Link>)}
        </nav>
        <div className="nav-label nav-label-bottom">PREFERENCES</div>
        <Link to="/settings" className={`nav-item ${active === 'Settings' ? 'active' : ''}`} onClick={() => setMobileNav(false)}><Settings2 size={18} /><span>Settings</span></Link>
        <div className="sidebar-bottom">
          <div className="plan-card"><div className="plan-heading"><span>AI assistant</span><span className="online-dot" /></div><p>Answering customer questions around the clock.</p><div className="usage-line"><span>Knowledge used</span><strong>8 / 10 docs</strong></div><div className="usage-bar"><span /></div><button type="button" onClick={() => navigate('/')}>Manage knowledge <ChevronRight size={14} /></button></div>
          <Link className="profile-row" to="/login"><span className="profile-avatar">MC</span><span className="profile-text"><strong>Maya Chen</strong><small>Salon owner · Sign in</small></span><MoreHorizontal size={18} /></Link>
        </div>
        <button className="mobile-close" type="button" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={18} /></button>
      </aside>
      {mobileNav && <button className="nav-backdrop" type="button" aria-label="Close menu" onClick={() => setMobileNav(false)} />}
      <main className="main-area">
        <header className="topbar"><div className="topbar-left"><button className="mobile-menu" type="button" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={20} /></button><div className="breadcrumb"><span>Studio Sol</span><ChevronRight size={14} /><strong>{active}</strong></div></div><div className="topbar-actions"><button className="command-search" type="button" aria-label="Search"><span>⌕</span><span>Search</span><kbd>⌘ K</kbd></button><button className="icon-button" type="button" aria-label="Help"><CircleHelp size={18} /></button><button className="icon-button notification-button" type="button" aria-label="Notifications"><Bell size={18} /><i /></button><span className="topbar-divider" /><span className="topbar-avatar">MC</span></div></header>
        <div className="page-content admin-page-content">{children}<footer className="page-footer"><span>BizPilot keeps your salon in sync.</span><span><span className="secure-mark"><Check size={11} /></span> Your data stays yours</span></footer></div>
      </main>
    </div>
  )
}
