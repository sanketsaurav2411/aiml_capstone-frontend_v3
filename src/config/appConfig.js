const DEFAULT_API_BASE_URL = ''

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL
).replace(/\/$/, '')

export const TOKEN_STORAGE_KEY = 'tariff_token'
export const CHAT_STORAGE_PREFIX = 'tariff_conversations_'

export const ROUTES = Object.freeze({
  home: '/',
  login: '/login',
  requestDemo: '/request-demo',
  chat: '/chat',
})

export const DEFAULT_USER = Object.freeze({
  name: 'Aarav Mehta',
  company: 'Export Logistics Pvt Ltd',
  email: '',
  avatar: '',
  provider: 'local',
})

export const DEFAULT_LOGIN_FORM = Object.freeze({
  email: '',
  password: '',
})
