'use client'

import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity, ArrowDown, ArrowLeft, ArrowRight, Bell, CalendarDays, Check, ChevronDown,
  ChevronLeft, ChevronRight, CircleHelp, Clock3, Command, FileText, Filter, LayoutDashboard,
  List, Menu, MessageSquare, MoreHorizontal, Plus, Search, Settings2, Sparkles, UserRound, Users, X,
} from 'lucide-react'

type Booking = {
  id: number
  name: string
  service: string
  staff: string
  time: string
  duration: string
  status: 'Confirmed' | 'Pending' | 'Cancelled'
  initials: string
  color: string
}

const seedBookings: Booking[] = [
  { id: 1, name: 'Olivia Rhye', service: 'Signature haircut', staff: 'Maya Chen', time: '09:00', duration: '45 min', status: 'Confirmed', initials: 'OR', color: 'lavender' },
  { id: 2, name: 'Phoenix Baker', service: 'Balayage refresh', staff: 'Jules Martin', time: '09:30', duration: '2 hr', status: 'Confirmed', initials: 'PB', color: 'peach' },
  { id: 3, name: 'Lana Steiner', service: 'Classic manicure', staff: 'Maya Chen', time: '10:30', duration: '45 min', status: 'Pending', initials: 'LS', color: 'mint' },
  { id: 4, name: 'Demi Wilkinson', service: 'Blowout & style', staff: 'Renee Ellis', time: '11:00', duration: '1 hr', status: 'Confirmed', initials: 'DW', color: 'blue' },
  { id: 5, name: 'Candice Wu', service: 'Gloss treatment', staff: 'Jules Martin', time: '12:30', duration: '1 hr', status: 'Confirmed', initials: 'CW', color: 'pink' },
  { id: 6, name: 'Natali Craig', service: 'Signature haircut', staff: 'Renee Ellis', time: '13:30', duration: '45 min', status: 'Pending', initials: 'NC', color: 'yellow' },
]

const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Bookings', icon: CalendarDays },
  { label: 'Customers', icon: Users },
  { label: 'Knowledge base', icon: FileText },
  { label: 'Approvals', icon: Check, count: '2' },
  { label: 'Chat inbox', icon: MessageSquare },
]
const days = [
  { day: 'Mon', date: 14 }, { day: 'Tue', date: 15 }, { day: 'Wed', date: 16 },
  { day: 'Thu', date: 17 }, { day: 'Fri', date: 18 }, { day: 'Sat', date: 19 }, { day: 'Sun', date: 20 },
]

export function BizPilotDashboard() {
  const navigate = useNavigate()
  const [bookings, setBookings] = useState(seedBookings)
  const [activeNav, setActiveNav] = useState('Bookings')
  const [statusFilter, setStatusFilter] = useState('All bookings')
  const [view, setView] = useState<'calendar' | 'list'>('calendar')
  const [modalOpen, setModalOpen] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [newName, setNewName] = useState('')
  const [newService, setNewService] = useState('Signature haircut')
  const [newTime, setNewTime] = useState('14:30')
  const visibleBookings = useMemo(() => bookings.filter((item) => statusFilter === 'All bookings' || item.status === statusFilter), [bookings, statusFilter])

  function addBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!newName.trim()) return
    const initials = newName.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
    setBookings((current) => [...current, { id: Date.now(), name: newName.trim(), service: newService, staff: 'Maya Chen', time: newTime, duration: newService.includes('color') ? '2 hr' : '45 min', status: 'Confirmed' as const, initials, color: 'lavender' }].sort((a, b) => a.time.localeCompare(b.time)))
    setNewName('')
    setModalOpen(false)
  }

  function cancelBooking(id: number) {
    setBookings((current) => current.map((booking) => booking.id === id ? { ...booking, status: 'Cancelled' } : booking))
  }

  return (
    <div className="app-shell d-flex min-vh-100">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup"><span className="brand-mark"><img src="/bizpilot-mark.png" alt="" /></span><span className="brand-copy"><span className="brand-wordmark">BizPilot<span className="brand-period">.</span></span><span className="brand-tagline">Less busywork. More business.</span></span><button className="mobile-close" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={18} /></button></div>
        <button className="workspace-switch"><span className="workspace-avatar">S</span><span className="workspace-copy"><strong>Studio Sol</strong><small>Workspace</small></span><ChevronDown size={15} /></button>
        <div className="nav-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navItems.map(({ label, icon: Icon, count }) => <button key={label} className={`nav-item ${activeNav === label ? 'active' : ''}`} onClick={() => { if (label === 'Chat inbox') navigate('/chat'); else if (label === 'Approvals') navigate('/approvals'); else setActiveNav(label); setMobileNav(false) }}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{count && <span className="nav-count">{count}</span>}</button>)}
        </nav>
        <div className="nav-label nav-label-bottom">PREFERENCES</div>
        <button className="nav-item" onClick={() => navigate('/settings')}><Settings2 size={18} /><span>Settings</span></button>
        <div className="sidebar-bottom">
          <div className="plan-card"><div className="plan-heading"><span>AI assistant</span><span className="online-dot" /></div><p>Answering customer questions around the clock.</p><div className="usage-line"><span>Knowledge used</span><strong>8 / 10 docs</strong></div><div className="usage-bar"><span /></div><button onClick={() => setActiveNav('Knowledge base')}>Manage knowledge <ArrowRight size={14} /></button></div>
          <a className="profile-row" href="/login"><span className="profile-avatar">MC</span><span className="profile-text"><strong>Maya Chen</strong><small>Salon owner · Sign in</small></span><MoreHorizontal size={18} /></a>
        </div>
      </aside>
      {mobileNav && <button className="nav-backdrop" aria-label="Close menu" onClick={() => setMobileNav(false)} />}
      <main className="main-area">
        <header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={20} /></button><div className="breadcrumb"><span>Studio Sol</span><ChevronRight size={14} /><strong>{activeNav}</strong></div></div><div className="topbar-actions"><button className="command-search" aria-label="Search"><Search size={16} /><span>Search</span><kbd><Command size={11} /> K</kbd></button><button className="icon-button" aria-label="Help"><CircleHelp size={18} /></button><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button><span className="topbar-divider" /><span className="topbar-avatar">MC</span></div></header>
        <div className="page-content">
          <section className="welcome-row"><div><div className="eyebrow"><span className="pulse-dot" /> TUESDAY, DECEMBER 15, 2026</div><h1>{activeNav === 'Bookings' ? 'Your day, in sync.' : `${activeNav}, in sync.`}</h1><p className="welcome-subtitle">A little more flow. A lot less back-and-forth.</p></div><div className="welcome-actions"><button className="secondary-button" onClick={() => setView(view === 'calendar' ? 'list' : 'calendar')}><List size={16} />{view === 'calendar' ? 'List view' : 'Calendar view'}</button><button className="primary-button" onClick={() => setModalOpen(true)}><Plus size={17} />New booking</button></div></section>
          <section className="metric-grid" aria-label="Today's salon metrics"><article className="metric-card"><div className="metric-top"><span>Today&apos;s bookings</span><span className="metric-icon"><CalendarDays size={17} /></span></div><div className="metric-value">24 <span className="metric-change positive"><ArrowDown size={12} /> 12%</span></div><div className="metric-foot">vs. 21 last Tuesday</div><div className="mini-bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></article><article className="metric-card"><div className="metric-top"><span>Expected revenue</span><span className="metric-icon"><Activity size={17} /></span></div><div className="metric-value">$1,840 <span className="metric-change positive">+8.4%</span></div><div className="metric-foot">$320 more than yesterday</div><div className="revenue-line" aria-hidden="true"><svg viewBox="0 0 200 34" preserveAspectRatio="none"><path d="M0 29 C18 24 20 28 36 20 S61 24 76 16 S101 21 116 12 S145 18 160 7 S185 11 200 2" /></svg></div></article><article className="metric-card"><div className="metric-top"><span>AI conversations</span><span className="metric-icon"><Sparkles size={17} /></span></div><div className="metric-value">38 <span className="metric-change neutral">today</span></div><div className="metric-foot">31 resolved without your help</div><div className="resolved-track"><span /></div></article><article className="metric-card attention-card"><div className="metric-top"><span>Needs your attention</span><span className="attention-icon"><Bell size={16} /></span></div><div className="metric-value">2 <span className="metric-change alert-change">to review</span></div><div className="metric-foot">One approval, one customer question</div><button className="text-link" onClick={() => navigate('/approvals')}>Review now <ArrowRight size={14} /></button></article></section>
          <section className="operations-grid">
            <div className="schedule-panel panel"><div className="panel-header"><div><div className="panel-title-row"><h2>Bookings</h2><span className="today-count">{visibleBookings.length} today</span></div><p>Your appointments, all in one place.</p></div><button className="dots-button" aria-label="More booking actions"><MoreHorizontal size={20} /></button></div>
              <div className="calendar-toolbar"><div className="calendar-date"><button aria-label="Previous week"><ChevronLeft size={17} /></button><strong>Dec 14 – 20, 2026</strong><button aria-label="Next week"><ChevronRight size={17} /></button><button className="today-button">Today</button></div><div className="calendar-options"><label className="filter-select"><Filter size={14} /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter bookings by status"><option>All bookings</option><option>Confirmed</option><option>Pending</option><option>Cancelled</option></select><ChevronDown size={13} /></label><button className="staff-filter"><span className="tiny-avatar">M</span>All staff<ChevronDown size={13} /></button></div></div>
              <div className={`calendar-body ${view === 'list' ? 'list-view' : ''}`}>
                <div className="calendar-head"><div className="time-spacer" />{days.map(({ day, date }) => <div key={day} className={`day-heading ${date === 15 ? 'selected-day' : ''}`}><span>{day}</span><strong>{date}</strong></div>)}</div>
                {view === 'calendar' ? <div className="calendar-grid"><div className="time-column">{['9 AM', '10 AM', '11 AM', '12 PM', '1 PM', '2 PM', '3 PM', '4 PM'].map((time) => <span key={time}>{time}</span>)}</div><div className="day-columns">{days.map(({ date }) => <div className={`day-column ${date === 15 ? 'current-day' : ''}`} key={date}>{Array.from({ length: 7 }).map((_, index) => <div className="hour-cell" key={index} />)}{date === 15 && visibleBookings.map((booking) => <article key={booking.id} className={`booking-block booking-${booking.color}`} style={{ top: `${(Number(booking.time.slice(0, 2)) - 9) * 57 + (Number(booking.time.slice(3)) / 60) * 57}px`, height: booking.duration === '2 hr' ? 100 : booking.duration === '1 hr' ? 55 : 44 }}><strong>{booking.time} · {booking.name}</strong><span>{booking.service}</span><small>{booking.staff}</small></article>)}</div>)}</div><div className="current-time-line"><span>10:42</span><i /></div></div> : <div className="booking-list">{visibleBookings.map((booking) => <BookingRow key={booking.id} booking={booking} onCancel={cancelBooking} />)}</div>}
              </div>
              <div className="schedule-footer"><span><span className="legend-dot confirmed-dot" />Confirmed <span className="legend-dot pending-dot" />Pending <span className="legend-dot cancelled-dot" />Cancelled</span><button onClick={() => setView(view === 'calendar' ? 'list' : 'calendar')}>View all bookings <ArrowRight size={14} /></button></div>
            </div>
            <aside className="insights-column"><section className="assistant-card"><div className="assistant-top"><span className="assistant-icon"><Sparkles size={16} /></span><span className="assistant-label">BIZPILOT AI</span><span className="assistant-status"><i /> Live</span></div><h2>Your salon is<br />running smoothly.</h2><p>I answered 31 customer questions today and helped fill 3 open slots.</p><div className="assistant-highlight"><span className="highlight-icon"><Check size={14} /></span><span><strong>One less thing to think about</strong><small>Your 2:30 PM cancellation was rebooked.</small></span></div><button className="assistant-link" onClick={() => setActiveNav('Overview')}>See assistant activity <ArrowRight size={14} /></button><div className="assistant-orbit orbit-one" /><div className="assistant-orbit orbit-two" /></section>
              <section className="upcoming-panel panel"><div className="upcoming-header"><div><h2>Up next</h2><p>Coming up in your salon</p></div><button aria-label="More upcoming appointments"><MoreHorizontal size={18} /></button></div><div className="next-appointment"><div className="next-time"><strong>10:30</strong><span>in 18 min</span></div><div className="appointment-person"><span className="person-avatar mint">LS</span><span><strong>Lana Steiner</strong><small>Classic manicure</small></span></div><span className="status-pill pending">Pending</span></div><div className="next-appointment"><div className="next-time"><strong>11:00</strong><span>in 48 min</span></div><div className="appointment-person"><span className="person-avatar blue">DW</span><span><strong>Demi Wilkinson</strong><small>Blowout & style</small></span></div><span className="status-pill confirmed">Confirmed</span></div><button className="all-appointments" onClick={() => { setActiveNav('Bookings'); setView('list') }}>See all appointments <ArrowRight size={14} /></button></section>
              <section className="approval-notice"><span className="approval-bell"><Bell size={16} /></span><div><strong>2 items need a look</strong><p>A booking request and a question about your return policy.</p></div><button aria-label="Review items" onClick={() => navigate('/approvals')}><ArrowRight size={16} /></button></section>
            </aside>
          </section>
          <footer className="page-footer"><span>BizPilot keeps your salon in sync.</span><span><span className="secure-mark"><Check size={11} /></span> Your data stays yours</span></footer>
        </div>
      </main>
      {modalOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false) }}><section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><div><span className="modal-kicker">NEW APPOINTMENT</span><h2 id="modal-title">Make a little time.</h2><p>Book an appointment at Studio Sol.</p></div><button className="modal-close" onClick={() => setModalOpen(false)} aria-label="Close modal"><X size={19} /></button></div><form onSubmit={addBooking}><label className="form-label">Customer name<input autoFocus value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="e.g. Alex Morgan" required /></label><label className="form-label">Service<select value={newService} onChange={(event) => setNewService(event.target.value)}><option>Signature haircut</option><option>Classic manicure</option><option>Balayage color</option><option>Blowout & style</option></select></label><div className="form-two"><label className="form-label">Date<input type="date" defaultValue="2026-12-15" /></label><label className="form-label">Available time<select value={newTime} onChange={(event) => setNewTime(event.target.value)}><option>14:30</option><option>15:00</option><option>15:30</option><option>16:00</option></select></label></div><div className="slot-note"><Check size={15} />Live availability is checked before a booking is confirmed.</div><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModalOpen(false)}>Cancel</button><button type="submit" className="primary-button"><Check size={16} />Confirm booking</button></div></form></section></div>}
    </div>
  )
}

function BookingRow({ booking, onCancel }: { booking: Booking; onCancel: (id: number) => void }) {
  return <div className="booking-row"><div className="booking-row-time"><strong>{booking.time}</strong><small>{booking.duration}</small></div><span className={`person-avatar ${booking.color}`}>{booking.initials}</span><div className="booking-row-name"><strong>{booking.name}</strong><small>{booking.service}</small></div><span className="booking-row-staff">{booking.staff}</span><span className={`status-pill ${booking.status.toLowerCase()}`}>{booking.status}</span>{booking.status !== 'Cancelled' && <button className="row-cancel" onClick={() => onCancel(booking.id)}>Cancel</button>}</div>
}

export function BizPilotLogin({ initialMode = 'signin' }: { initialMode?: 'signin' | 'register' }) {
  const [mode, setMode] = useState<'signin' | 'register'>(initialMode)
  const [submitted, setSubmitted] = useState(false)
  const [workspacePrompt, setWorkspacePrompt] = useState(false)
  return <main className="auth-screen"><div className="auth-brand"><a href="/" className="brand-lockup"><span className="brand-mark"><img src="/bizpilot-mark.png" alt="" /></span><span className="brand-copy"><span className="brand-wordmark">BizPilot<span className="brand-period">.</span></span><span className="brand-tagline">Less busywork. More business.</span></span></a><div className="auth-story"><span className="auth-eyebrow"><Sparkles size={14} /> YOUR SALON, IN SYNC</span><h1>More time for<br />the <em>good stuff.</em></h1><p>Bookings, customer questions, and the little things that keep your salon moving — all in one calm place.</p><div className="auth-story-proof"><span className="proof-stack"><i>MC</i><i>JR</i><i>SK</i></span><span>Made for the people<br />behind the chair.</span></div></div><div className="auth-bottom-note">Thoughtful operations for independent businesses.</div></div><section className="auth-form-side"><div className="auth-form-wrap"><a href="/" className="auth-back"><ArrowLeft size={15} /> Back to dashboard preview</a><div className="auth-tabs"><button className={mode === 'signin' ? 'selected' : ''} onClick={() => { setMode('signin'); setSubmitted(false) }}>Sign in</button><button className={mode === 'register' ? 'selected' : ''} onClick={() => { setMode('register'); setSubmitted(false) }}>Create workspace</button></div><h2>{mode === 'signin' ? 'Welcome back.' : 'Your salon starts here.'}</h2><p className="auth-form-subtitle">{mode === 'signin' ? 'Pick up right where your salon left off.' : 'Set up your workspace in just a few moments.'}</p>{submitted ? <div className="auth-success"><span><Check size={19} /></span><strong>{mode === 'signin' ? 'You’re all set.' : 'Workspace created.'}</strong><p>This frontend preview is ready to connect to your authentication API.</p></div> : <form onSubmit={(event) => { event.preventDefault(); if (mode === 'signin' && !workspacePrompt) setWorkspacePrompt(true); else setSubmitted(true) }}><label className="form-label">Email address<input type="email" placeholder="you@yourstudio.com" required /></label><label className="form-label">Password<input type="password" placeholder="At least 8 characters" minLength={8} required /></label>{workspacePrompt && mode === 'signin' && <label className="form-label">Choose a workspace<select required defaultValue=""><option value="" disabled>Select your salon</option><option>Studio Sol</option><option>Olive & June</option></select></label>}{mode === 'register' && <><label className="form-label">Salon name<input placeholder="e.g. Studio Sol" required /></label><div className="form-two"><label className="form-label">Timezone<select defaultValue="Asia/Kolkata"><option>Asia/Kolkata</option><option>America/New_York</option><option>Europe/London</option><option>Australia/Sydney</option></select></label><label className="form-label">Language<select defaultValue="English"><option>English</option><option>Hindi</option><option>French</option><option>Spanish</option></select></label></div></>}{mode === 'signin' && <button type="button" className="forgot-link">Forgot password?</button>}<button type="submit" className="primary-button auth-submit">{mode === 'signin' ? workspacePrompt ? 'Continue to Studio Sol' : 'Continue with email' : 'Create my workspace'}<ArrowRight size={16} /></button></form>}<div className="auth-security"><span className="secure-mark"><Check size={11} /></span> Your salon data is private and secure</div></div><div className="auth-legal">By continuing, you agree to BizPilot&apos;s <a href="#terms">Terms</a> and <a href="#privacy">Privacy Policy</a>.</div></section></main>
}
