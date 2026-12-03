import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ThemeToggle from '../components/ThemeToggle'
import { DEFAULT_LOGIN_FORM, ROUTES } from '../config/appConfig'
import { loginUser, loginWithGoogle } from '../services/authApi'
import {
  isFirebaseClientConfigured,
  signInWithGooglePopup,
  signInWithGoogleRedirect,
  checkRedirectResult,
  subscribeToAuthState,
} from '../lib/firebase'

const LOGIN_COPY = Object.freeze({
  missingCredentials: 'Email and password are required.',
  genericError: 'Unable to log in. Please try again.',
  submitLabel: 'Sign In',
  submittingLabel: 'Signing In...',
})

function LoginPage({ onLogin, isLoggedIn }) {
  const navigate = useNavigate()
  const googleExchangeInFlightRef = useRef(false)
  const [formData, setFormData] = useState(DEFAULT_LOGIN_FORM)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [showRedirectOption, setShowRedirectOption] = useState(false)

  useEffect(() => {
    if (isLoggedIn) {
      navigate(ROUTES.chat, { replace: true })
    }
  }, [isLoggedIn, navigate])

  const completeGoogleLogin = useCallback(
    async (googleUser) => {
      if (!googleUser?.email || googleExchangeInFlightRef.current) {
        return
      }
      googleExchangeInFlightRef.current = true
      setIsGoogleLoading(true)
      setError('')

      try {
        const authResult = await loginWithGoogle(googleUser)
        setSuccessMsg('Authentication successful. Redirecting...')
        onLogin(authResult)
        navigate(ROUTES.chat, { replace: true })
      } catch (err) {
        setError(err?.message || 'Unable to verify Google login with backend server.')
      } finally {
        googleExchangeInFlightRef.current = false
        setIsGoogleLoading(false)
      }
    },
    [navigate, onLogin]
  )

  useEffect(() => {
    let active = true
    checkRedirectResult().then((googleUser) => {
      if (active && googleUser) {
        completeGoogleLogin(googleUser)
      }
    })
    return () => {
      active = false
    }
  }, [completeGoogleLogin])

  useEffect(() => {
    if (isLoggedIn) return
    const unsubscribe = subscribeToAuthState((googleUser) => {
      if (googleUser) {
        completeGoogleLogin(googleUser)
      }
    })
    return unsubscribe
  }, [isLoggedIn, completeGoogleLogin])

  const handleGoogleAuth = async () => {
    if (!isFirebaseClientConfigured()) {
      setError('Google authentication is currently unavailable.')
      return
    }

    setIsGoogleLoading(true)
    setError('')
    setShowRedirectOption(false)

    try {
      const googleUser = await signInWithGooglePopup()
      if (googleUser) {
        await completeGoogleLogin(googleUser)
      }
    } catch (err) {
      if (err?.code === 'auth/popup-closed-by-user') {
        setShowRedirectOption(true)
      } else if (err?.code === 'auth/unauthorized-domain') {
        setError(
          'Google Sign-In is restricted on this domain. Please sign in using your email and password.'
        )
      } else {
        setShowRedirectOption(true)
        setError(
          err?.message?.includes('popup')
            ? 'Popup window was interrupted by browser settings. Use the redirect option below to sign in.'
            : err?.message || 'Google authentication failed. Please try again.'
        )
      }
    } finally {
      if (!googleExchangeInFlightRef.current) {
        setIsGoogleLoading(false)
      }
    }
  }

  const handleGoogleRedirect = async () => {
    setIsGoogleLoading(true)
    setError('')
    try {
      await signInWithGoogleRedirect()
    } catch (err) {
      setError(err?.message || 'Failed to initialize redirect login.')
      setIsGoogleLoading(false)
    }
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))

    if (error) {
      setError('')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const email = formData.email.trim()
    const password = formData.password

    if (!email || !password) {
      setError(LOGIN_COPY.missingCredentials)
      return
    }

    setIsSubmitting(true)
    setError('')
    setSuccessMsg('')

    try {
      const authResult = await loginUser({ email, password })
      onLogin(authResult)
      navigate(ROUTES.chat, { replace: true })
    } catch (loginError) {
      setError(loginError?.message || LOGIN_COPY.genericError)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header-row">
          <Link to={ROUTES.home} className="brand-wrap">
            <div className="brand-mark">TF</div>
            <div className="brand-text">
              <span className="brand-name">TariffFlow AI</span>
              <span className="brand-tag">Customs &amp; Trade Intelligence</span>
            </div>
          </Link>
          <ThemeToggle />
        </div>

        <h1>Welcome Back</h1>
        <p className="auth-subtitle">
          Sign in to access your customs classifications, landed duty calculations, and compliance audit trail.
        </p>

        {error && <div className="error-message" style={{ marginBottom: '16px' }}>{error}</div>}
        {successMsg && <div className="success-message" style={{ marginBottom: '16px' }}>{successMsg}</div>}

        <button
          type="button"
          className="google-btn"
          onClick={handleGoogleAuth}
          disabled={isGoogleLoading || isSubmitting}
        >
          <svg className="google-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>{isGoogleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>

        {showRedirectOption && (
          <div style={{ textAlign: 'center', marginTop: '8px' }}>
            <button
              type="button"
              onClick={handleGoogleRedirect}
              disabled={isGoogleLoading}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--accent-primary, #3b82f6)',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Popups blocked? Click here to sign in with Google via redirect ➔
            </button>
          </div>
        )}

        <div className="auth-divider">
          <span>or sign in with email</span>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Email Address
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@company.com"
              autoComplete="email"
              aria-invalid={Boolean(error)}
              disabled={isSubmitting || isGoogleLoading}
            />
          </label>

          <label>
            Password
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Enter your password"
              autoComplete="current-password"
              aria-invalid={Boolean(error)}
              disabled={isSubmitting || isGoogleLoading}
            />
          </label>

          <div className="form-options">
            <label className="remember-me">
              <input type="checkbox" defaultChecked />
              <span>Keep me signed in</span>
            </label>
            <a
              href="#forgot-password"
              className="forgot-password-link"
              onClick={(e) => {
                e.preventDefault()
                setError('Please contact your administrator to reset your password.')
              }}
            >
              Forgot password?
            </a>
          </div>

          <button
            type="submit"
            className="primary-button"
            style={{ width: '100%' }}
            disabled={isSubmitting || isGoogleLoading}
          >
            {isSubmitting ? LOGIN_COPY.submittingLabel : LOGIN_COPY.submitLabel}
          </button>
        </form>

        <p className="login-footer">
          Return to <Link to={ROUTES.home}>Home</Link>
        </p>
      </div>
    </div>
  )
}

export default LoginPage
