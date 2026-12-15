import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import { AlertCircle, ArrowRight, Check, Clock3, Fingerprint, ShieldCheck, X } from 'lucide-react'
import AdminShell from './AdminShell'
import { collection, requestJson, viewerRole } from './admin-api'
import './admin-pages.css'

const fetcher = (path) => requestJson(path)

function countdown(value, now) {
  if (!value) return 'Expiry not provided'
  const remaining = new Date(value).getTime() - now
  if (!Number.isFinite(remaining)) return 'Expiry not provided'
  if (remaining <= 0) return 'Expired'
  const minutes = Math.floor(remaining / 60000)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  if (days) return `Expires in ${days}d ${hours % 24}h`
  if (hours) return `Expires in ${hours}h ${minutes % 60}m`
  return `Expires in ${Math.max(1, minutes)}m`
}

function expiryValue(approval) {
  return approval.expires_at || approval.expiry_at || approval.expires_on
}

export default function ApprovalsPage() {
  const { data, error, isLoading, mutate } = useSWR('/approvals', fetcher, { refreshInterval: 30000, revalidateOnFocus: true })
  const [now, setNow] = useState(Date.now())
  const [selected, setSelected] = useState(null)
  const [decision, setDecision] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')
  const [feedback, setFeedback] = useState('')
  const role = viewerRole(data)
  const canDecide = role === 'owner' || role === 'manager'
  const approvals = useMemo(() => collection(data, 'approvals').filter((item) => ['pending', 'paused', 'awaiting_approval'].includes(String(item.status || item.state || 'pending').toLowerCase())), [data])
  const sampleApproval = useMemo(() => ({
    id: 'sample-approval-preview',
    action_type: 'refund_request',
    summary: 'Refund $186.00 to Maya Chen for a duplicate salon booking',
    requester_name: 'Olivia Bennett',
    requested_at: new Date(now - 18 * 60 * 1000).toISOString(),
    expires_at: new Date(now + 22 * 60 * 60 * 1000).toISOString(),
    payload_hash: 'sha256:8d4c2a91b7e0f3c6…e91a',
  }), [now])
  const visibleApprovals = approvals.length ? approvals : (!isLoading ? [sampleApproval] : [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [])

  function openDecision(approval, nextDecision) {
    setSelected(approval)
    setDecision(nextDecision)
    setNote('')
    setActionError('')
    setFeedback('')
  }

  async function submitDecision(event) {
    event.preventDefault()
    if (!selected || !canDecide || saving) return
    setSaving(true)
    setActionError('')
    const id = selected.id ?? selected.approval_id
    try {
      await requestJson(`/approvals/${encodeURIComponent(id)}/decision`, { method: 'POST', body: JSON.stringify({ decision, note: note.trim() || undefined }) })
      setSelected(null)
      setFeedback(`Approval ${decision === 'approve' ? 'approved' : 'rejected'}.`)
      await mutate()
    } catch (submitError) {
      setActionError(submitError instanceof Error ? submitError.message : 'The decision could not be submitted.')
    } finally {
      setSaving(false)
    }
  }

  return <AdminShell active="Approvals">
    <section className="admin-welcome"><div><span className="admin-eyebrow"><ShieldCheck size={13} /> HUMAN REVIEW</span><h1>Approval centre.</h1><p>Review high-impact actions before they move forward.</p></div><span className="admin-role-badge"><span className="role-dot" />{role ? role.replace(/^./, (letter) => letter.toUpperCase()) : error ? 'Role unavailable' : 'Role loading'}</span></section>
    <div className="approval-summary"><span className="approval-summary-icon"><Clock3 size={19} /></span><span><strong>{error ? 'Approvals unavailable' : isLoading ? 'Loading approvals' : `${approvals.length} pending ${approvals.length === 1 ? 'approval' : 'approvals'}`}</strong><small>{error ? 'Connect the approvals API to load and review paused actions.' : 'Paused actions are waiting for an owner or manager decision.'}</small></span><span className="approval-summary-count">{error || isLoading ? '—' : approvals.length}</span></div>
    {feedback && <div className="admin-notice success" role="status"><Check size={15} />{feedback}</div>}
    {actionError && !selected && <div className="admin-notice error" role="alert"><AlertCircle size={16} />{actionError}</div>}
    {!canDecide && role && <div className="admin-notice warning" role="status"><AlertCircle size={16} />Approvals can only be decided by an owner or manager.</div>}
    <section className="admin-panel approvals-panel">
      <div className="approvals-toolbar"><div><span className="admin-eyebrow">NEEDS YOUR ATTENTION</span><h2>Pending actions</h2><p>Check the request details and payload hash before deciding.</p></div><button className="secondary-button" type="button" onClick={() => mutate()}><span className="refresh-glyph">↻</span>Refresh</button></div>
      {error && <div className="admin-notice error" role="alert"><AlertCircle size={16} /><span>{error.message || 'Could not load pending approvals.'}</span><button type="button" onClick={() => mutate()}>Retry</button></div>}
      {isLoading && <div className="approval-state"><span className="loading-dot" />Loading approvals…</div>}
      {!isLoading && approvals.length === 0 && <div className="admin-notice warning" role="status"><AlertCircle size={15} /><span><strong>Example preview</strong> — this realistic salon refund request is sample data; decisions are disabled and nothing will be submitted.</span></div>}
      <div className="approval-list">{visibleApprovals.map((approval) => {
        const isSample = approval.id === 'sample-approval-preview'
        const id = approval.id ?? approval.approval_id
        const expires = expiryValue(approval)
        const expired = expires && new Date(expires).getTime() <= now
        const hash = approval.payload_hash || approval.payloadHash || approval.hash || 'Hash unavailable'
        return <article className="approval-card" key={id}>
          <div className="approval-card-top"><span className="approval-type"><span className="approval-type-dot" />{isSample ? 'Example · ' : ''}{String(approval.action_type || approval.action || approval.type || 'High-impact action').replaceAll('_', ' ')}</span><span className={`expiry-pill ${expired ? 'is-expired' : ''}`}><Clock3 size={13} />{countdown(expires, now)}</span></div>
          <h3>{approval.summary || approval.action_summary || approval.description || approval.title || 'Action requires approval'}</h3>
          <p className="approval-requester">Requested by <strong>{approval.requester?.name || approval.requester_name || approval.requested_by_name || approval.requested_by || 'Team member'}</strong>{approval.requested_at && <span> · {new Date(approval.requested_at).toLocaleString()}</span>}</p>
          <div className="payload-hash"><Fingerprint size={15} /><span><small>PAYLOAD HASH</small><code title={hash}>{hash}</code></span><button type="button" aria-label="Copy payload hash" onClick={() => navigator.clipboard?.writeText(String(hash))}>Copy</button></div>
          <div className="approval-card-actions"><span className="paused-label"><span />Action paused</span><div><button className="decision-button reject" type="button" disabled={isSample || !canDecide || Boolean(expired)} onClick={() => openDecision(approval, 'reject')}><X size={15} />Reject</button><button className="decision-button approve" type="button" disabled={isSample || !canDecide || Boolean(expired)} onClick={() => openDecision(approval, 'approve')}><Check size={15} />Approve</button></div></div>
        </article>
      })}</div>
    </section>
    <div className="approval-guidance"><ShieldCheck size={16} /><p><strong>Every decision is recorded.</strong> Review the request and verify its payload hash before approving a high-impact action.</p><ArrowRight size={15} /></div>
    {selected && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setSelected(null) }}><section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="decision-title"><div className="admin-modal-heading"><span className={`decision-modal-mark ${decision}`} >{decision === 'approve' ? <Check size={18} /> : <X size={18} />}</span><button type="button" className="admin-modal-close" onClick={() => setSelected(null)} aria-label="Close decision dialog" disabled={saving}><X size={18} /></button><span className="admin-eyebrow">APPROVAL DECISION</span><h2 id="decision-title">{decision === 'approve' ? 'Approve this action?' : 'Reject this action?'}</h2><p>{selected.summary || selected.action_summary || selected.description || selected.title || 'This high-impact action is paused.'}</p></div>
      <form onSubmit={submitDecision}><label className="admin-field">Note <span className="optional-note">Optional</span><textarea value={note} onChange={(event) => setNote(event.target.value)} rows="3" maxLength="1000" placeholder={decision === 'approve' ? 'Add context for this approval…' : 'Share why this request was rejected…'} /></label>{actionError && <div className="admin-notice error" role="alert"><AlertCircle size={16} />{actionError}</div>}<div className="admin-modal-actions"><button className="secondary-button" type="button" onClick={() => setSelected(null)} disabled={saving}>Cancel</button><button className={`decision-button ${decision}`} type="submit" disabled={!canDecide || saving}>{saving ? 'Submitting…' : decision === 'approve' ? 'Confirm approval' : 'Confirm rejection'}</button></div></form>
    </section></div>}
  </AdminShell>
}
