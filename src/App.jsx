import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { logoutFirebase } from './lib/firebase'
import { DEFAULT_USER, ROUTES, TOKEN_STORAGE_KEY } from './config/appConfig'
import { getCurrentUser, logoutUser } from './services/authApi'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import ChatPage from './pages/ChatPage'
import RequestDemoPage from './pages/RequestDemoPage'
import './App.css'

function ProtectedRoute({ isLoggedIn, isLoading, children }) {
  if (isLoading) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', color: 'var(--text-muted)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '24px',
              height: '24px',
              border: '2.5px solid rgba(148, 163, 184, 0.25)',
              borderTopColor: '#3b82f6',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
            }}
          />
          <span style={{ fontSize: '0.84rem' }}>Verifying session...</span>
        </div>
      </div>
    )
  }

  if (!isLoggedIn) {
    return <Navigate to={ROUTES.login} replace />
  }

  return children
}

function App() {
  const [authToken, setAuthToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '')
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [user, setUser] = useState(DEFAULT_USER)
  const [isLoadingAuth, setIsLoadingAuth] = useState(true)

  useEffect(() => {
    let mounted = true

    async function verifySession() {
      const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY)
      if (!storedToken) {
        if (mounted) setIsLoadingAuth(false)
        return
      }

      try {
        const verifiedUser = await getCurrentUser(storedToken)
        if (mounted) {
          setUser((current) => ({ ...DEFAULT_USER, ...current, ...verifiedUser }))
          setAuthToken(storedToken)
          setIsLoggedIn(true)
        }
      } catch {
        localStorage.removeItem(TOKEN_STORAGE_KEY)
        if (mounted) {
          setAuthToken('')
          setUser(DEFAULT_USER)
          setIsLoggedIn(false)
        }
      } finally {
        if (mounted) setIsLoadingAuth(false)
      }
    }

    verifySession()
    return () => {
      mounted = false
    }
  }, [])

  const handleLogin = useCallback(({ user: loggedInUser, token }) => {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
      setAuthToken(token)
    }
    setUser((current) => ({
      ...DEFAULT_USER,
      ...current,
      ...loggedInUser,
    }))
    setIsLoggedIn(true)
  }, [])

  const handleLogout = useCallback(async () => {
    const activeToken = authToken || localStorage.getItem(TOKEN_STORAGE_KEY)

    try {
      await logoutFirebase()
    } catch {
      // Ignore Firebase client sign-out error
    }

    try {
      if (activeToken) {
        await logoutUser(activeToken)
      }
    } catch (err) {
      console.warn('Backend logout notice:', err)
    }

    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setAuthToken('')
    setUser(DEFAULT_USER)
    setIsLoggedIn(false)
  }, [authToken])

  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path={ROUTES.home} element={<HomePage isLoggedIn={isLoggedIn} />} />
          <Route
            path={ROUTES.login}
            element={<LoginPage onLogin={handleLogin} isLoggedIn={isLoggedIn} />}
          />
          <Route
            path={ROUTES.requestDemo}
            element={<RequestDemoPage authToken={authToken} />}
          />
          <Route
            path={ROUTES.chat}
            element={
              <ProtectedRoute isLoggedIn={isLoggedIn} isLoading={isLoadingAuth}>
                <ChatPage user={user} authToken={authToken} onLogout={handleLogout} />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
