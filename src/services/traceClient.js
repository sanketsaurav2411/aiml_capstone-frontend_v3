const TRACE_ENDPOINT = '/__fe_trace'
const SENSITIVE_KEY_PATTERN = /password|secret|authorization|token|code/i

function sanitizeTraceData(value) {
  if (value === null || value === undefined) {
    return value
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map(sanitizeTraceData)
  }
  if (typeof value === 'object') {
    const out = {}
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(key) && typeof val === 'string') {
        out[key] = `*** (len=${val.length})`
      } else {
        out[key] = sanitizeTraceData(val)
      }
    }
    return out
  }
  if (typeof value === 'string' && value.length > 1000) {
    return `${value.slice(0, 1000)}... [truncated, total=${value.length} chars]`
  }
  return value
}

export function createRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `fe-${crypto.randomUUID().slice(0, 8)}`
  }
  return `fe-${Math.random().toString(16).slice(2, 10)}`
}

export function emitUiTrace({ reqId, stage, flow = 'BROWSER -> FRONTEND', level = 'INFO', message, data }) {
  if (!import.meta.env.DEV) {
    return
  }

  try {
    void fetch(TRACE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        reqId,
        stage,
        flow,
        level,
        message,
        ...(data !== undefined ? { data: sanitizeTraceData(data) } : {}),
      }),
    }).catch(() => {})
  } catch {
    // Telemetry must never interrupt UI flows.
  }
}
