import { useEffect, useMemo, useRef, useState } from 'react'
import useSWR from 'swr'
import { ArrowLeft, ArrowUp, Check, ChevronDown, CircleAlert, Clock3, MessageCircle, RefreshCw, Search, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import './chat-inbox.css'

const API_ROOT = `${(import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')}/api/v1`
const CONVERSATIONS_URL = `${API_ROOT}/chat/conversations`

async function fetchJson(url) {
  const response = await fetch(url, { credentials: 'include', headers: { Accept: 'application/json' } })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.detail || payload?.message || `Request failed (${response.status})`)
  return payload ?? {}
}

function collection(payload, name) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.[name])) return payload[name]
  if (Array.isArray(payload?.data?.[name])) return payload.data[name]
  if (Array.isArray(payload?.data)) return payload.data
  return []
}

function conversationId(conversation) {
  return String(conversation?.id ?? conversation?.conversation_id ?? '')
}

function displayTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const today = new Date()
  if (date.toDateString() === today.toDateString()) return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

function getPreview(conversation) {
  const lastMessage = conversation?.last_message
  if (typeof lastMessage === 'string') return lastMessage
  return lastMessage?.content || lastMessage?.text || conversation?.preview || 'No messages yet'
}

function getMessageText(message) {
  const value = message?.content ?? message?.text ?? message?.message ?? ''
  return typeof value === 'string' ? value : JSON.stringify(value)
}

function isAssistantMessage(message) {
  const speaker = String(message?.role ?? message?.sender_role ?? message?.sender ?? '').toLowerCase()
  return speaker.includes('assistant') || speaker === 'ai' || speaker.includes('bot')
}

export default function ChatInboxPage() {
  const [selectedConversationId, setSelectedConversationId] = useState('')
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [composerError, setComposerError] = useState('')
  const messagesEndRef = useRef(null)

  const conversationsUrl = selectedCustomerId
    ? `${CONVERSATIONS_URL}?customer_id=${encodeURIComponent(selectedCustomerId)}`
    : CONVERSATIONS_URL
  const { data: listPayload, error: listError, isLoading: listLoading, mutate: refreshConversations } = useSWR(conversationsUrl, fetchJson, { revalidateOnFocus: true })
  const conversations = useMemo(() => collection(listPayload, 'conversations'), [listPayload])
  const resolvedSelectedId = conversations.some((item) => conversationId(item) === selectedConversationId)
    ? selectedConversationId
    : conversationId(conversations[0])
  const activeConversation = conversations.find((item) => conversationId(item) === resolvedSelectedId)
  const messageUrl = resolvedSelectedId
    ? `${API_ROOT}/chat/conversations/${encodeURIComponent(resolvedSelectedId)}/messages`
    : null
  const { data: threadPayload, error: threadError, isLoading: threadLoading, mutate: refreshThread } = useSWR(messageUrl, fetchJson, { revalidateOnFocus: true })
  const messages = useMemo(() => collection(threadPayload, 'messages'), [threadPayload])
  const viewerRole = String(listPayload?.viewer?.role ?? listPayload?.viewer_role ?? listPayload?.meta?.viewer_role ?? '').toLowerCase()
  const isStaff = ['staff', 'manager', 'owner'].includes(viewerRole)
  const customers = collection(listPayload, 'customers')
  const escalated = activeConversation?.outcome === 'escalated'
    || activeConversation?.status === 'escalated'
    || activeConversation?.escalated === true
    || messages.some((message) => message?.outcome === 'escalated')
  const availableSlots = Array.isArray(threadPayload?.available_slots) ? threadPayload.available_slots : []
  const filteredConversations = conversations.filter((conversation) => {
    const matchesQuery = `${conversation?.customer?.name || ''} ${conversation?.customer_name || ''} ${getPreview(conversation)}`.toLowerCase().includes(query.toLowerCase())
    const isEscalated = conversation?.outcome === 'escalated' || conversation?.status === 'escalated' || conversation?.escalated === true
    const matchesFilter = filter === 'all' || (filter === 'escalated' ? isEscalated : !isEscalated)
    return matchesQuery && matchesFilter
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, availableSlots.length])

  async function submitMessage(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || sending) return
    const sent = await postMessage({ message: text })
    if (sent) setDraft('')
  }

  async function confirmSlot(slot) {
    const label = slot?.label || slot?.start_time || slot?.time || 'the selected time'
    await postMessage({ message: `Please confirm ${label}`, selected_slot: slot, confirm_pending_action: true })
  }

  async function postMessage(fields) {
    setComposerError('')
    setSending(true)
    try {
      const response = await fetch(`${API_ROOT}/chat/messages`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          ...fields,
          ...(resolvedSelectedId ? { conversation_id: resolvedSelectedId } : {}),
          ...(selectedCustomerId ? { customer_id: selectedCustomerId } : {}),
        }),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok) throw new Error(payload?.detail || payload?.message || `Message could not be sent (${response.status})`)
      const newConversationId = payload?.conversation_id ?? payload?.conversation?.id ?? payload?.conversation?.conversation_id
      if (newConversationId) setSelectedConversationId(String(newConversationId))
      await refreshConversations()
      await refreshThread()
      return true
    } catch (error) {
      setComposerError(error instanceof Error ? error.message : 'Message could not be sent. Please try again.')
      return false
    } finally {
      setSending(false)
    }
  }

  return (
    <main className="chat-page">
      <header className="chat-topbar">
        <a className="chat-brand" href="/" aria-label="BizPilot dashboard">
          <span className="chat-brand-mark"><img src="/bizpilot-mark.png" alt="" /></span>
          <span><strong>BizPilot<span>.</span></strong><small>Studio Sol · Customer inbox</small></span>
        </a>
        <div className="chat-topbar-actions">
          <span className="chat-session"><ShieldCheck size={15} /> Studio Sol inbox</span>
          <a className="back-dashboard" href="/"><ArrowLeft size={15} /> Dashboard</a>
          <span className="chat-avatar" aria-label="Maya Chen">MC</span>
        </div>
      </header>

      <div className="chat-workspace">
        <aside className="conversation-sidebar" aria-label="Customer conversations">
          <div className="inbox-heading">
            <div><span className="chat-eyebrow">STUDIO SOL</span><h1>Inbox</h1><p>Customer conversations, together.</p></div>
            <span className="inbox-count" aria-label={`${conversations.length} conversations`}>{conversations.length}</span>
          </div>
          {isStaff && customers.length > 0 && (
            <label className="customer-switcher">
              <span>Viewing customer</span>
              <span className="select-wrap"><UserRound size={15} /><select aria-label="Switch customer" value={selectedCustomerId} onChange={(event) => { setSelectedCustomerId(event.target.value); setSelectedConversationId('') }}><option value="">All customers</option>{customers.map((customer) => <option key={customer.id ?? customer.customer_id} value={customer.id ?? customer.customer_id}>{customer.name || customer.full_name || customer.email || 'Customer'}</option>)}</select><ChevronDown size={14} /></span>
            </label>
          )}
          <label className="conversation-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search conversations" aria-label="Search conversations" /></label>
          <div className="inbox-filters" role="group" aria-label="Filter conversations">
            <button className={filter === 'all' ? 'selected' : ''} onClick={() => setFilter('all')}>All <span>{conversations.length}</span></button>
            <button className={filter === 'active' ? 'selected' : ''} onClick={() => setFilter('active')}>Active</button>
            <button className={filter === 'escalated' ? 'selected' : ''} onClick={() => setFilter('escalated')}>Escalated</button>
          </div>
          <div className="conversation-list" aria-live="polite">
            {listLoading && <div className="list-feedback"><span className="chat-spinner" /> Loading conversations…</div>}
            {listError && <div className="list-feedback list-error"><CircleAlert size={17} /><span>Couldn&apos;t load conversations.<button onClick={() => refreshConversations()}>Try again</button></span></div>}
            {!listLoading && !listError && filteredConversations.length === 0 && <div className="list-empty"><MessageCircle size={20} /><strong>No conversations found</strong><span>New customer messages will appear here.</span></div>}
            {filteredConversations.map((conversation) => {
              const id = conversationId(conversation)
              const selected = id === resolvedSelectedId
              const isEscalated = conversation?.outcome === 'escalated' || conversation?.status === 'escalated' || conversation?.escalated === true
              const name = conversation?.customer?.name || conversation?.customer_name || conversation?.customer?.full_name || 'Customer'
              return <button key={id} className={`conversation-item ${selected ? 'is-selected' : ''}`} onClick={() => setSelectedConversationId(id)} aria-current={selected ? 'page' : undefined}>
                <span className="conversation-avatar">{name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'C'}</span>
                <span className="conversation-copy"><span className="conversation-title"><strong>{name}</strong><time>{displayTime(conversation?.updated_at || conversation?.last_message_at || conversation?.created_at)}</time></span><span className="conversation-preview">{getPreview(conversation)}</span><span className="conversation-meta"><span className={`conversation-status ${isEscalated ? 'escalated' : 'active'}`}><i />{isEscalated ? 'Escalated' : 'Active'}</span>{Number(conversation?.unread_count) > 0 && <span className="unread-count">{conversation.unread_count}</span>}</span></span>
              </button>
            })}
          </div>
          <div className="inbox-footnote"><span className="online-indicator" /> Live inbox <span>·</span> Updates automatically</div>
        </aside>

        <section className="thread-panel" aria-label="Chat message thread">
          <header className="thread-header">
            {activeConversation ? <>
              <span className="thread-avatar">{(activeConversation?.customer?.name || activeConversation?.customer_name || 'C').split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span>
              <div className="thread-person"><h2>{activeConversation?.customer?.name || activeConversation?.customer_name || 'Customer'}</h2><span><i /> {escalated ? 'Needs human follow-up' : 'Conversation active'}</span></div>
              <div className="thread-header-right">{isStaff && <span className="role-label">{viewerRole}</span>}<button className="thread-refresh" onClick={() => { refreshThread(); refreshConversations() }} aria-label="Refresh conversation"><RefreshCw size={16} /></button></div>
            </> : <div className="thread-empty-heading"><span className="thread-avatar"><MessageCircle size={17} /></span><div className="thread-person"><h2>Start a conversation</h2><span>Send a message to the BizPilot assistant.</span></div></div>}
          </header>

          {escalated && <EscalationBanner />}
          {listError && <div className="api-notice" role="alert"><CircleAlert size={17} /><span>The inbox API is unavailable. Check the server connection, then retry.</span><button onClick={() => refreshConversations()}>Retry</button></div>}
          {threadError && <div className="api-notice" role="alert"><CircleAlert size={17} /><span>Couldn&apos;t load this conversation&apos;s messages.</span><button onClick={() => refreshThread()}>Retry</button></div>}

          <div className="thread-messages" aria-live="polite" aria-busy={threadLoading}>
            {!resolvedSelectedId && !listLoading && !listError && <div className="thread-welcome"><span className="welcome-sparkle"><Sparkles size={18} /></span><h3>How can we help?</h3><p>Send a message to start a new assistant conversation.</p></div>}
            {threadLoading && <div className="thread-loading"><span className="chat-spinner" /> Loading messages…</div>}
            {!threadLoading && messages.map((message, index) => <ChatMessageBubble key={message?.id ?? message?.message_id ?? `${index}-${getMessageText(message)}`} message={message} onConfirmSlot={confirmSlot} disabled={sending} />)}
            {!threadLoading && availableSlots.length > 0 && <SlotOfferCard slots={availableSlots} onConfirm={confirmSlot} disabled={sending} />}
            <div ref={messagesEndRef} />
          </div>

          <footer className="composer-area">
            {composerError && <div className="composer-error" role="alert"><CircleAlert size={15} />{composerError}</div>}
            <form className="chat-composer" onSubmit={submitMessage}>
              <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); event.currentTarget.form?.requestSubmit() } }} placeholder="Write a message…" aria-label="Write a message" rows={2} />
              <div className="composer-controls"><span><Sparkles size={14} /> BizPilot assistant</span><div><small>Enter to send · Shift + Enter for a new line</small><button type="submit" aria-label="Send message" disabled={!draft.trim() || sending}>{sending ? <span className="send-spinner" /> : <ArrowUp size={17} />}</button></div></div>
            </form>
            <p className="composer-privacy"><ShieldCheck size={12} /> Messages are handled by your salon&apos;s assistant.</p>
          </footer>
        </section>
      </div>
    </main>
  )
}

function ChatMessageBubble({ message, onConfirmSlot, disabled }) {
  const assistant = isAssistantMessage(message)
  const citations = message?.citations || message?.sources || []
  const slots = message?.available_slots || message?.booking?.available_slots || []
  return <article className={`message-row ${assistant ? 'assistant-message' : 'customer-message'}`}>
    <span className={`message-avatar ${assistant ? 'assistant-avatar' : ''}`} aria-hidden="true">{assistant ? <Sparkles size={14} /> : <UserRound size={14} />}</span>
    <div className="message-content"><div className="message-meta"><strong>{assistant ? 'BizPilot assistant' : message?.sender_name || 'Customer'}</strong><time>{displayTime(message?.created_at || message?.timestamp)}</time></div>
      <div className="message-bubble">{getMessageText(message)}</div>
      {slots.length > 0 && <SlotOfferCard slots={slots} onConfirm={onConfirmSlot} disabled={disabled} />}
      {citations.length > 0 && <CitationAccordion citations={citations} />}
    </div>
  </article>
}

function SlotOfferCard({ slots, onConfirm, disabled }) {
  return <section className="slot-offer" aria-label="Available appointment times"><div className="slot-offer-heading"><span className="slot-icon"><Clock3 size={15} /></span><span><strong>Available times</strong><small>Choose a time to confirm your booking</small></span></div><div className="slot-options">{slots.map((slot, index) => {
    const label = slot?.label || slot?.start_time || slot?.time || slot?.datetime || `Option ${index + 1}`
    return <button key={slot?.id ?? slot?.slot_id ?? label} onClick={() => onConfirm?.(slot)} disabled={disabled || !onConfirm} className="slot-option"><span>{label}</span><span className="slot-confirm">Confirm <Check size={13} /></span></button>
  })}</div></section>
}

function CitationAccordion({ citations }) {
  return <details className="citation-accordion"><summary>Sources <span>{citations.length}</span><ChevronDown size={14} /></summary><div className="citation-list">{citations.map((citation, index) => {
    const score = Number(citation?.similarity_score ?? citation?.similarity)
    return <div className="citation-item" key={citation?.id ?? `${citation?.title}-${index}`}><span className="citation-file"><span>{citation?.title || citation?.source_title || 'Knowledge base'}</span><small>{citation?.section_title || citation?.section || 'Reference'}{citation?.page_number ? ` · p. ${citation.page_number}` : ''}</small></span>{Number.isFinite(score) && <span className="citation-score">{Math.round(score <= 1 ? score * 100 : score)}% match</span>}</div>
  })}</div></details>
}

function EscalationBanner() {
  return <div className="escalation-banner" role="status"><span className="escalation-mark"><UserRound size={16} /></span><span><strong>Human follow-up needed</strong><small>This conversation was escalated. Please review and reply when you can.</small></span><span className="escalation-pill">Escalated</span></div>
}
