import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import { AlertCircle, CalendarDays, Check, Clock3, Plus, RefreshCw, Scissors, Settings2, UserRound, Users } from 'lucide-react'
import AdminShell from './AdminShell'
import { collection, requestJson, unwrap, viewerRole } from './admin-api'
import './admin-pages.css'

const fetcher = (path) => requestJson(path)
const weekdays = [
  { key: 'monday', label: 'Monday' }, { key: 'tuesday', label: 'Tuesday' }, { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' }, { key: 'friday', label: 'Friday' }, { key: 'saturday', label: 'Saturday' }, { key: 'sunday', label: 'Sunday' },
]
const defaultHours = Object.fromEntries(weekdays.map(({ key }) => [key, { is_closed: key === 'sunday', open_time: '09:00', close_time: '17:00' }]))
const blankService = { name: '', duration_minutes: '45', price: '', buffer_minutes: '0' }
const blankStaff = { name: '', email: '', role: 'stylist' }

function Notice({ error, onRetry }) {
  if (!error) return null
  return <div className="admin-notice error" role="alert"><AlertCircle size={16} /><span>{error.message || 'Could not load this section.'}</span>{onRetry && <button type="button" onClick={onRetry}>Retry</button>}</div>
}

function SectionHeading({ eyebrow, title, description, action }) {
  return <div className="admin-section-heading"><div><span className="admin-eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>{action}</div>
}

export default function SettingsPage() {
  const businessQuery = useSWR('/businesses/me', fetcher)
  const servicesQuery = useSWR('/services', fetcher)
  const staffQuery = useSWR('/staff', fetcher)
  const hoursQuery = useSWR('/businesses/me/hours', fetcher)
  const exceptionsQuery = useSWR('/businesses/me/exceptions', fetcher)
  const businessPayload = businessQuery.data
  const business = unwrap(businessPayload, 'business')
  const role = viewerRole(businessPayload)
  const isOwner = role === 'owner'
  const canManage = role === 'owner' || role === 'manager'
  const services = collection(servicesQuery.data, 'services')
  const staff = collection(staffQuery.data, 'staff')
  const exceptions = collection(exceptionsQuery.data, 'exceptions')
  const [profile, setProfile] = useState({ name: '', timezone: 'America/Los_Angeles', locale: 'en-US', email: '', phone: '', cancellation_notice_hours: 24 })
  const [hours, setHours] = useState(defaultHours)
  const [serviceForm, setServiceForm] = useState(blankService)
  const [staffForm, setStaffForm] = useState(blankStaff)
  const [holidayForm, setHolidayForm] = useState({ date: '', name: '', is_closed: true, open_time: '09:00', close_time: '17:00' })
  const [saving, setSaving] = useState('')
  const [feedback, setFeedback] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    if (!businessQuery.data) return
    const source = unwrap(businessQuery.data, 'business')
    const policy = source.booking_policy || {}
    setProfile({
      name: source.name || source.business_name || '',
      timezone: source.timezone || 'America/Los_Angeles',
      locale: source.locale || 'en-US',
      email: source.email || source.contact_email || '',
      phone: source.phone || source.contact_phone || '',
      cancellation_notice_hours: policy.cancellation_notice_hours ?? source.cancellation_notice_hours ?? 24,
    })
  }, [businessQuery.data])

  useEffect(() => {
    if (!hoursQuery.data) return
    const payload = unwrap(hoursQuery.data, 'hours')
    const source = Array.isArray(payload) ? Object.fromEntries(payload.map((item) => [String(item.day || item.day_of_week || '').toLowerCase(), item])) : payload
    setHours((current) => Object.fromEntries(weekdays.map(({ key }, index) => {
      const day = source?.[key] ?? source?.[index] ?? source?.[String(index)] ?? current[key]
      return [key, { is_closed: day?.is_closed ?? day?.closed ?? false, open_time: day?.open_time || day?.opens_at || day?.open || '09:00', close_time: day?.close_time || day?.closes_at || day?.close || '17:00' }]
    })))
  }, [hoursQuery.data])

  const serviceNameById = useMemo(() => new Map(services.map((service) => [String(service.id ?? service.service_id), service.name])), [services])

  async function runAction(name, action) {
    setSaving(name)
    setActionError('')
    setFeedback('')
    try {
      await action()
      setFeedback('Changes saved.')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'The request could not be completed.')
    } finally {
      setSaving('')
    }
  }

  function saveProfile(event) {
    event.preventDefault()
    if (!isOwner) return
    runAction('profile', async () => {
      await requestJson('/businesses/me', { method: 'PATCH', body: JSON.stringify({ name: profile.name, timezone: profile.timezone, locale: profile.locale, contact_email: profile.email, contact_phone: profile.phone, booking_policy: { ...(business.booking_policy || {}), cancellation_notice_hours: Number(profile.cancellation_notice_hours) } }) })
      await businessQuery.mutate()
    })
  }

  function saveHours(event) {
    event.preventDefault()
    runAction('hours', async () => {
      await requestJson('/businesses/me/hours', { method: 'PUT', body: JSON.stringify({ hours: weekdays.map(({ key }, day_of_week) => ({ day_of_week, is_closed: hours[key].is_closed, open_time: hours[key].open_time, close_time: hours[key].close_time })) }) })
      await hoursQuery.mutate()
    })
  }

  function addService(event) {
    event.preventDefault()
    runAction('service', async () => {
      await requestJson('/services', { method: 'POST', body: JSON.stringify({ name: serviceForm.name.trim(), duration_minutes: Number(serviceForm.duration_minutes), price: Number(serviceForm.price), buffer_minutes: Number(serviceForm.buffer_minutes), is_active: true }) })
      setServiceForm(blankService)
      await servicesQuery.mutate()
    })
  }

  function addStaff(event) {
    event.preventDefault()
    runAction('staff', async () => {
      await requestJson('/staff', { method: 'POST', body: JSON.stringify({ name: staffForm.name.trim(), email: staffForm.email.trim() || undefined, role: staffForm.role }) })
      setStaffForm(blankStaff)
      await staffQuery.mutate()
    })
  }

  function assignService(staffMember, service, checked) {
    if (!checked) return
    const staffId = staffMember.id ?? staffMember.staff_id
    const serviceId = service.id ?? service.service_id
    runAction(`matrix-${staffId}-${serviceId}`, async () => {
      await requestJson(`/staff/${encodeURIComponent(staffId)}/services/${encodeURIComponent(serviceId)}`, { method: 'POST' })
      await staffQuery.mutate()
    })
  }

  function addException(event) {
    event.preventDefault()
    runAction('holiday', async () => {
      await requestJson('/businesses/me/exceptions', { method: 'POST', body: JSON.stringify({ date: holidayForm.date, name: holidayForm.name.trim(), is_closed: holidayForm.is_closed, ...(!holidayForm.is_closed ? { open_time: holidayForm.open_time, close_time: holidayForm.close_time } : {}) }) })
      setHolidayForm({ date: '', name: '', is_closed: true, open_time: '09:00', close_time: '17:00' })
      await exceptionsQuery.mutate()
    })
  }

  return <AdminShell active="Settings">
    <section className="admin-welcome"><div><span className="admin-eyebrow"><Settings2 size={13} /> SALON PREFERENCES</span><h1>Set your studio up.</h1><p>Keep your services, team, and schedule in step.</p></div><span className="admin-role-badge"><span className="role-dot" />{role ? role.replace(/^./, (letter) => letter.toUpperCase()) : businessQuery.error ? 'Role unavailable' : 'Role loading'}</span></section>
    {actionError && <Notice error={{ message: actionError }} />}{feedback && <div className="admin-notice success" role="status"><Check size={15} />{feedback}</div>}
    {!canManage && role && <div className="admin-notice warning" role="status"><AlertCircle size={16} />Your account can view salon settings but cannot manage them.</div>}
    <div className="settings-layout">
      <div className="settings-main-column">
        <section className="admin-panel">
          <SectionHeading eyebrow="YOUR BUSINESS" title="Studio profile" description="The details customers see when they book." />
          <Notice error={businessQuery.error} onRetry={() => businessQuery.mutate()} />
          <form className="admin-form-grid" onSubmit={saveProfile}>
            <label className="admin-field span-two">Salon name<input required value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} placeholder="Studio Sol" disabled={!isOwner} /></label>
            <label className="admin-field">Timezone<select value={profile.timezone} onChange={(event) => setProfile({ ...profile, timezone: event.target.value })} disabled={!isOwner}><option value="America/Los_Angeles">Pacific Time</option><option value="America/Denver">Mountain Time</option><option value="America/Chicago">Central Time</option><option value="America/New_York">Eastern Time</option><option value="UTC">UTC</option></select></label>
            <label className="admin-field">Locale<select value={profile.locale} onChange={(event) => setProfile({ ...profile, locale: event.target.value })} disabled={!isOwner}><option value="en-US">English (US)</option><option value="en-GB">English (UK)</option><option value="fr-FR">Français</option><option value="es-ES">Español</option></select></label>
            <label className="admin-field">Contact email<input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} placeholder="hello@studiosol.com" disabled={!isOwner} /></label>
            <label className="admin-field">Contact phone<input type="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="(555) 000-0000" disabled={!isOwner} /></label>
            <label className="admin-field">Cancellation notice<input type="number" min="0" max="720" value={profile.cancellation_notice_hours} onChange={(event) => setProfile({ ...profile, cancellation_notice_hours: event.target.value })} disabled={!isOwner} /><small>Hours before an appointment</small></label>
            <div className="admin-form-footer span-two"><span>{isOwner ? 'Only owners can edit business profile details.' : 'Owner access is required to change this profile.'}</span><button className="primary-button" type="submit" disabled={!isOwner || saving === 'profile'}>{saving === 'profile' ? 'Saving…' : 'Save profile'}</button></div>
          </form>
        </section>
        <section className="admin-panel">
          <SectionHeading eyebrow="SERVICE MENU" title="Services" description="Manage what customers can book." action={<span className="admin-count">{services.length} total</span>} />
          <Notice error={servicesQuery.error} onRetry={() => servicesQuery.mutate()} />
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Service</th><th>Duration</th><th>Price</th><th>Buffer</th><th>Status</th></tr></thead><tbody>
            {servicesQuery.isLoading && <tr><td colSpan="5" className="admin-table-empty">Loading services…</td></tr>}
            {!servicesQuery.isLoading && services.length === 0 && <tr><td colSpan="5" className="admin-table-empty">No services yet. Add your first service below.</td></tr>}
            {services.map((service) => <tr key={service.id ?? service.service_id}><td><span className="table-primary"><Scissors size={15} />{service.name || 'Untitled service'}</span></td><td>{service.duration_minutes ?? service.duration ?? '—'} min</td><td>{service.price == null ? '—' : new Intl.NumberFormat(undefined, { style: 'currency', currency: service.currency || 'USD' }).format(Number(service.price))}</td><td>{service.buffer_minutes ?? 0} min</td><td><span className={`status-tag ${service.is_active === false || service.active === false ? 'inactive' : 'active'}`}><i />{service.is_active === false || service.active === false ? 'Inactive' : 'Active'}</span></td></tr>)}
          </tbody></table></div>
          <form className="admin-inline-form service-create-form" onSubmit={addService}>
            <div className="inline-form-title"><Plus size={16} /><strong>Add a service</strong></div>
            <div className="inline-form-fields"><label className="admin-field">Name<input required value={serviceForm.name} onChange={(event) => setServiceForm({ ...serviceForm, name: event.target.value })} placeholder="e.g. Signature haircut" /></label><label className="admin-field">Duration (min)<input required type="number" min="5" max="720" value={serviceForm.duration_minutes} onChange={(event) => setServiceForm({ ...serviceForm, duration_minutes: event.target.value })} /></label><label className="admin-field">Price<input required type="number" min="0" step="0.01" value={serviceForm.price} onChange={(event) => setServiceForm({ ...serviceForm, price: event.target.value })} placeholder="68.00" /></label><label className="admin-field">Buffer (min)<input type="number" min="0" max="180" value={serviceForm.buffer_minutes} onChange={(event) => setServiceForm({ ...serviceForm, buffer_minutes: event.target.value })} /></label><button className="primary-button" type="submit" disabled={!canManage || saving === 'service'}><Plus size={15} />Add service</button></div>
          </form>
        </section>
        <section className="admin-panel">
          <SectionHeading eyebrow="YOUR TEAM" title="Staff & service access" description="Choose which services each team member can perform." action={<span className="admin-count">{staff.length} people</span>} />
          <Notice error={staffQuery.error} onRetry={() => staffQuery.mutate()} />
          <form className="admin-inline-form staff-create-form" onSubmit={addStaff}><div className="inline-form-title"><UserRound size={16} /><strong>Add a team member</strong></div><div className="inline-form-fields"><label className="admin-field">Name<input required value={staffForm.name} onChange={(event) => setStaffForm({ ...staffForm, name: event.target.value })} placeholder="Full name" /></label><label className="admin-field">Email<input type="email" value={staffForm.email} onChange={(event) => setStaffForm({ ...staffForm, email: event.target.value })} placeholder="name@studiosol.com" /></label><label className="admin-field">Role<select value={staffForm.role} onChange={(event) => setStaffForm({ ...staffForm, role: event.target.value })}><option value="stylist">Stylist</option><option value="manager">Manager</option><option value="resource">Resource</option></select></label><button className="primary-button" type="submit" disabled={!canManage || saving === 'staff'}><Plus size={15} />Add person</button></div></form>
          <div className="matrix-wrap"><table className="admin-table staff-matrix"><thead><tr><th>Team member</th>{services.map((service) => <th key={service.id ?? service.service_id}>{service.name}</th>)}</tr></thead><tbody>{staffQuery.isLoading && <tr><td colSpan={Math.max(2, services.length + 1)} className="admin-table-empty">Loading team…</td></tr>}{!staffQuery.isLoading && staff.length === 0 && <tr><td colSpan={Math.max(2, services.length + 1)} className="admin-table-empty">Add a team member to assign services.</td></tr>}{staff.map((member) => { const memberServices = member.services || member.service_ids || []; return <tr key={member.id ?? member.staff_id}><td><span className="staff-cell"><span className="mini-person">{(member.name || 'S').split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span><span><strong>{member.name || member.full_name || 'Team member'}</strong><small>{member.role || 'Staff'}</small></span></span></td>{services.map((service) => { const serviceId = String(service.id ?? service.service_id); const linked = memberServices.some((entry) => String(entry?.id ?? entry?.service_id ?? entry) === serviceId); const busy = saving === `matrix-${member.id ?? member.staff_id}-${service.id ?? service.service_id}`; return <td key={serviceId}><label className="matrix-check" title={`${linked ? 'Assigned' : 'Assign'} ${serviceNameById.get(serviceId)} to ${member.name}`}><input type="checkbox" checked={linked} disabled={!canManage || linked || busy} onChange={(event) => assignService(member, service, event.target.checked)} aria-label={`${service.name} for ${member.name}`} /><span /></label></td>})}</tr>})}</tbody></table>{services.length === 0 && !servicesQuery.isLoading && <p className="matrix-hint">Add services to manage team assignments.</p>}</div>
        </section>
      </div>
      <div className="settings-side-column">
        <section className="admin-panel">
          <SectionHeading eyebrow="WEEKLY SCHEDULE" title="Business hours" description="Set when your studio welcomes guests." />
          <Notice error={hoursQuery.error} onRetry={() => hoursQuery.mutate()} />
          <form onSubmit={saveHours} className="hours-form">{weekdays.map(({ key, label }) => <div className="hours-row" key={key}><strong>{label}</strong><label className="closed-toggle"><input type="checkbox" checked={hours[key].is_closed} onChange={(event) => setHours({ ...hours, [key]: { ...hours[key], is_closed: event.target.checked } })} /><span>Closed</span></label>{!hours[key].is_closed && <div className="hours-times"><input type="time" aria-label={`${label} opens`} value={hours[key].open_time} onChange={(event) => setHours({ ...hours, [key]: { ...hours[key], open_time: event.target.value } })} /><span>to</span><input type="time" aria-label={`${label} closes`} value={hours[key].close_time} onChange={(event) => setHours({ ...hours, [key]: { ...hours[key], close_time: event.target.value } })} /></div>}</div>)}<div className="panel-action-row"><span><Clock3 size={14} /> Local time · {profile.timezone}</span><button className="primary-button" type="submit" disabled={!canManage || saving === 'hours'}>{saving === 'hours' ? 'Saving…' : 'Save hours'}</button></div></form>
        </section>
        <section className="admin-panel">
          <SectionHeading eyebrow="SPECIAL DATES" title="Holiday exceptions" description="Add a closure or special schedule." />
          <Notice error={exceptionsQuery.error} onRetry={() => exceptionsQuery.mutate()} />
          <div className="exception-list">{exceptionsQuery.isLoading && <p className="empty-inline">Loading exceptions…</p>}{!exceptionsQuery.isLoading && exceptions.length === 0 && <p className="empty-inline">No special dates added yet.</p>}{exceptions.map((exception) => <div className="exception-item" key={exception.id ?? `${exception.date}-${exception.name}`}><span className="exception-icon"><CalendarDays size={15} /></span><span><strong>{exception.name || exception.label || 'Special hours'}</strong><small>{exception.date || exception.starts_at || 'Date not set'}{exception.is_closed ? ' · Closed' : exception.open_time ? ` · ${exception.open_time}–${exception.close_time}` : ''}</small></span></div>)}</div>
          <form className="holiday-form" onSubmit={addException}><label className="admin-field">Date<input required type="date" value={holidayForm.date} onChange={(event) => setHolidayForm({ ...holidayForm, date: event.target.value })} /></label><label className="admin-field">Label<input required value={holidayForm.name} onChange={(event) => setHolidayForm({ ...holidayForm, name: event.target.value })} placeholder="e.g. Holiday closure" /></label><label className="closed-toggle holiday-closed"><input type="checkbox" checked={holidayForm.is_closed} onChange={(event) => setHolidayForm({ ...holidayForm, is_closed: event.target.checked })} /><span>Closed all day</span></label>{!holidayForm.is_closed && <div className="hours-times holiday-times"><input type="time" aria-label="Exception opens" value={holidayForm.open_time} onChange={(event) => setHolidayForm({ ...holidayForm, open_time: event.target.value })} /><span>to</span><input type="time" aria-label="Exception closes" value={holidayForm.close_time} onChange={(event) => setHolidayForm({ ...holidayForm, close_time: event.target.value })} /></div>}<button className="secondary-button full-width-button" type="submit" disabled={!canManage || saving === 'holiday'}><Plus size={15} />Add exception</button></form>
        </section>
        <div className="settings-help"><Users size={17} /><span><strong>Keep your team in sync</strong><small>Service assignments help customers book with the right person.</small></span></div>
      </div>
    </div>
    {saving && saving.startsWith('matrix-') && <span className="sr-only" role="status">Updating service assignment</span>}
    <button className="admin-refresh" type="button" onClick={() => { businessQuery.mutate(); servicesQuery.mutate(); staffQuery.mutate(); hoursQuery.mutate(); exceptionsQuery.mutate() }} aria-label="Refresh settings data"><RefreshCw size={15} /></button>
  </AdminShell>
}
