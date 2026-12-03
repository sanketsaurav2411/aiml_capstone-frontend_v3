import { API_BASE_URL } from '../config/appConfig'
import { createRequestId, emitUiTrace } from './traceClient'

async function readJsonResponse(response) {
  try {
    return await response.json()
  } catch {
    return null
  }
}

function formatError(response, payload, fallback) {
  if (payload?.details && Array.isArray(payload.details)) {
    const detailText = payload.details.map((d) => d.message).filter(Boolean).join(', ')
    if (detailText) return detailText
  }
  return payload?.message || `${fallback} (HTTP ${response.status})`
}

export async function sendChatMessage({ token, message, conversationId, mode = 'agent', files = [] }) {
  const reqId = createRequestId()
  const formData = new FormData()
  const trimmed = (message || '').trim()
  if (trimmed) {
    formData.append('message', trimmed)
  }
  if (conversationId) {
    formData.append('conversationId', conversationId)
  }
  if (mode) {
    formData.append('mode', mode)
  }
  files.slice(0, 3).forEach((file) => {
    formData.append('files', file)
  })

  const headers = {
    'X-Request-Id': reqId,
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  emitUiTrace({
    reqId,
    stage: 'CHAT_REQ',
    flow: 'BROWSER -> FRONTEND',
    message: `POST /api/chat (mode=${mode}, conv=${conversationId || '-'}, files=${files.length})`,
    data: { message: trimmed, mode, files: files.map((f) => ({ name: f.name, size: f.size })) },
  })

  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers,
    body: formData,
  })

  const payload = await readJsonResponse(response)
  if (!response.ok || !payload?.success || !payload?.data) {
    const errMsg = formatError(response, payload, 'Unable to process chat request')
    emitUiTrace({
      reqId,
      stage: 'CHAT_ERR',
      flow: 'BACKEND -> BROWSER',
      level: 'ERROR',
      message: `Chat failed HTTP ${response.status}: ${errMsg}`,
    })
    const err = new Error(errMsg)
    err.status = response.status
    throw err
  }

  const data = payload.data
  const meta = data.ragResponse && typeof data.ragResponse === 'object' ? data.ragResponse : {}
  const reply = data.message || meta.answer || data.reply || ''

  emitUiTrace({
    reqId,
    stage: 'CHAT_RES',
    flow: 'BACKEND -> BROWSER',
    message: `Chat response received (mode=${meta.mode || mode}, chars=${reply.length})`,
  })

  return {
    reply,
    meta,
    sources: Array.isArray(meta.sources) ? meta.sources : [],
    conversationId: data.conversationId || meta.conversation_id || conversationId,
    uploadedFiles: Array.isArray(data.uploadedFiles) ? data.uploadedFiles : [],
    createdAt: data.createdAt || new Date().toISOString(),
  }
}

export async function resetChatSession({ token, conversationId }) {
  if (!conversationId) return
  const reqId = createRequestId()
  const headers = {
    'X-Request-Id': reqId,
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  emitUiTrace({
    reqId,
    stage: 'SESS_DEL',
    flow: 'BROWSER -> FRONTEND',
    message: `DELETE /api/chat/session/${conversationId}`,
  })

  const response = await fetch(`${API_BASE_URL}/api/chat/session/${encodeURIComponent(conversationId)}`, {
    method: 'DELETE',
    headers,
  })
  const payload = await readJsonResponse(response)
  if (!response.ok) {
    throw new Error(formatError(response, payload, 'Unable to clear chat session'))
  }
  return payload?.data || { cleared: true }
}

export async function submitDemoRequest({ token, name, email, mobile, company, message }) {
  const reqId = createRequestId()
  const headers = {
    'Content-Type': 'application/json',
    'X-Request-Id': reqId,
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  emitUiTrace({
    reqId,
    stage: 'DEMO_REQ',
    flow: 'BROWSER -> FRONTEND',
    message: `POST /api/request-demo (email=${email})`,
  })

  const response = await fetch(`${API_BASE_URL}/api/request-demo`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      name: (name || '').trim() || 'Trade Representative',
      email: (email || '').trim(),
      mobile: (mobile || '').trim() || undefined,
      company: (company || '').trim() || undefined,
      message: (message || '').trim() || undefined,
    }),
  })

  const payload = await readJsonResponse(response)
  if (!response.ok || !payload?.success) {
    throw new Error(formatError(response, payload, 'Could not submit demo request'))
  }

  return payload.data
}
