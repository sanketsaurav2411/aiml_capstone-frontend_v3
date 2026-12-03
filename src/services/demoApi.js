import { API_BASE_URL } from '../config/appConfig'
import { createRequestId, emitUiTrace } from './traceClient'

const DEMO_ENDPOINTS = Object.freeze({
  request: '/api/request-demo',
})

async function readJsonResponse(response) {
  try {
    return await response.json()
  } catch {
    return null
  }
}

export async function submitDemoRequest({ name, email, company, message }) {
  const reqId = createRequestId()
  const body = {
    name,
    email,
    company,
    message,
  }

  emitUiTrace({
    reqId,
    stage: 'UI_DEMO',
    message: `Submitting demo request to ${DEMO_ENDPOINTS.request}`,
    data: body,
  })

  const startedAt = performance.now()
  const response = await fetch(`${API_BASE_URL}${DEMO_ENDPOINTS.request}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Request-Id': reqId,
    },
    body: JSON.stringify(body),
  })

  const payload = await readJsonResponse(response)
  emitUiTrace({
    reqId,
    stage: 'UI_DEMO',
    flow: 'FRONTEND -> BROWSER',
    level: response.ok ? 'INFO' : 'ERROR',
    message: `Demo response HTTP ${response.status} in ${(performance.now() - startedAt).toFixed(1)}ms`,
    data: payload,
  })

  if (!response.ok) {
    throw new Error(
      payload?.message || `Demo request failed with status ${response.status}. Please try again.`,
    )
  }

  return payload?.data ?? payload
}
