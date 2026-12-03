import { API_BASE_URL } from '../config/appConfig'
import { createRequestId, emitUiTrace } from './traceClient'

const AUTH_ENDPOINTS = Object.freeze({
  login: '/api/auth/login',
  google: '/api/auth/google',
  me: '/api/auth/me',
  logout: '/api/auth/logout',
})

async function readJsonResponse(response) {
  try {
    return await response.json()
  } catch {
    return null
  }
}

function getErrorMessage(response, payload, fallbackPrefix) {
  if (payload?.details && Array.isArray(payload.details)) {
    const detailMsgs = payload.details.map((d) => d.message).filter(Boolean).join(', ')
    if (detailMsgs) return detailMsgs
  }
  return (
    payload?.message ||
    `${fallbackPrefix} (status ${response.status}). Please try again.`
  )
}

async function performAuthRequest({ endpoint, method, body, token, reqId }) {
  const headers = {
    'Content-Type': 'application/json',
    'X-Request-Id': reqId,
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const payload = await readJsonResponse(response)
  return { response, payload }
}

export async function loginUser({ email, password }) {
  const reqId = createRequestId()
  emitUiTrace({
    reqId,
    stage: 'AUTH_REQ',
    flow: 'BROWSER -> FRONTEND',
    message: `POST ${AUTH_ENDPOINTS.login} (email=${email})`,
  })

  const { response, payload } = await performAuthRequest({
    endpoint: AUTH_ENDPOINTS.login,
    method: 'POST',
    body: { email, password },
    reqId,
  })

  if (!response.ok || !payload?.success) {
    const msg = getErrorMessage(response, payload, 'Login failed')
    emitUiTrace({
      reqId,
      stage: 'AUTH_ERR',
      flow: 'BACKEND -> BROWSER',
      level: 'ERROR',
      message: `Login failed HTTP ${response.status}: ${msg}`,
    })
    throw new Error(msg)
  }

  const user = payload?.data?.user
  const token = payload?.data?.token

  if (!user || !token) {
    throw new Error('Login response is missing required user or token data.')
  }

  emitUiTrace({
    reqId,
    stage: 'AUTH_OK',
    flow: 'BACKEND -> BROWSER',
    message: `Login succeeded for user=${user.email}`,
  })
  return { user, token }
}

export async function loginWithGoogle({ idToken, uid, email, name, avatar }) {
  const reqId = createRequestId()
  emitUiTrace({
    reqId,
    stage: 'OAUTH_REQ',
    flow: 'BROWSER -> FRONTEND',
    message: `POST ${AUTH_ENDPOINTS.google} (email=${email || 'token-only'})`,
  })

  const { response, payload } = await performAuthRequest({
    endpoint: AUTH_ENDPOINTS.google,
    method: 'POST',
    body: { idToken, uid, email, name, avatar },
    reqId,
  })

  if (!response.ok || !payload?.success) {
    const msg = getErrorMessage(response, payload, 'Google login failed')
    emitUiTrace({
      reqId,
      stage: 'OAUTH_ERR',
      flow: 'BACKEND -> BROWSER',
      level: 'ERROR',
      message: `Google login failed HTTP ${response.status}: ${msg}`,
    })
    throw new Error(msg)
  }

  const user = payload?.data?.user
  const token = payload?.data?.token

  if (!user || !token) {
    throw new Error('Google login response is missing required user or token data.')
  }

  emitUiTrace({
    reqId,
    stage: 'OAUTH_OK',
    flow: 'BACKEND -> BROWSER',
    message: `Google login succeeded for user=${user.email}`,
  })
  return { user, token }
}

export async function getCurrentUser(token) {
  const reqId = createRequestId()
  const { response, payload } = await performAuthRequest({
    endpoint: AUTH_ENDPOINTS.me,
    method: 'GET',
    token,
    reqId,
  })

  if (!response.ok || !payload?.success || !payload?.data?.user) {
    const err = new Error(getErrorMessage(response, payload, 'Session check failed'))
    err.status = response.status
    throw err
  }

  return payload.data.user
}

export async function logoutUser(token) {
  if (!token) return
  const reqId = createRequestId()
  emitUiTrace({
    reqId,
    stage: 'LOGOUT_REQ',
    flow: 'BROWSER -> FRONTEND',
    message: `POST ${AUTH_ENDPOINTS.logout}`,
  })
  const { response, payload } = await performAuthRequest({
    endpoint: AUTH_ENDPOINTS.logout,
    method: 'POST',
    token,
    reqId,
  })

  if (!response.ok) {
    throw new Error(getErrorMessage(response, payload, 'Logout failed'))
  }
}
