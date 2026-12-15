export const API_ROOT = `${(import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')}/api/v1`

export async function requestJson(path, options = {}) {
  const response = await fetch(`${API_ROOT}${path}`, {
    credentials: 'include',
    headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    ...options,
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.detail || payload?.message || `Request failed (${response.status})`)
  return payload ?? {}
}

export function collection(payload, key) {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.[key])) return payload[key]
  if (Array.isArray(payload?.data?.[key])) return payload.data[key]
  if (Array.isArray(payload?.data)) return payload.data
  return []
}

export function unwrap(payload, key) {
  return payload?.[key] ?? payload?.data?.[key] ?? payload?.data ?? payload ?? {}
}

export function viewerRole(payload) {
  return String(payload?.viewer?.role ?? payload?.viewer_role ?? payload?.meta?.viewer_role ?? payload?.role ?? '').toLowerCase()
}
