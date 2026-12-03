import { useState } from 'react'
import { Link } from 'react-router-dom'
import ThemeToggle from '../components/ThemeToggle'
import { ROUTES } from '../config/appConfig'
import { submitDemoRequest } from '../services/chatApi'

const initialForm = {
  name: '',
  email: '',
  mobile: '',
  company: '',
  message:
    'We require automated tariff estimation and statutory customs notice review for our cross-border operations.',
}

function RequestDemoPage({ authToken }) {
  const [formData, setFormData] = useState(initialForm)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
    if (error) {
      setError('')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      await submitDemoRequest({
        token: authToken,
        name: formData.name,
        email: formData.email,
        mobile: formData.mobile,
        company: formData.company,
        message: formData.message,
      })
      setSubmitted(true)
    } catch (err) {
      setError(err?.message || 'Unable to submit demo request. Please try again.')
    } finally {
      setIsLoading(false)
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

        <h1>Request a Demo</h1>
        <p className="auth-subtitle">
          Schedule a personalized walkthrough of TariffFlow AI&apos;s customs duty engine and compliance tools.
        </p>

        {submitted ? (
          <div className="success-box">
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Request Submitted Successfully</div>
            <div style={{ fontSize: '0.82rem', opacity: 0.9 }}>
              Thank you! Our trade solutions team will contact you shortly at <code>{formData.email}</code>.
            </div>
            <Link to={ROUTES.login} className="primary-button" style={{ marginTop: '12px', width: '100%' }}>
              Proceed to Sign In
            </Link>
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            {error && <div className="error-message">{error}</div>}

            <label>
              Full Name
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Jane Doe"
                required
              />
            </label>

            <label>
              Work Email Address
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@company.com"
                required
              />
            </label>

            <label>
              Mobile Number
              <input
                type="tel"
                name="mobile"
                value={formData.mobile}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                required
              />
            </label>

            <label>
              Company / Organization
              <input
                type="text"
                name="company"
                value={formData.company}
                onChange={handleChange}
                placeholder="Your company name"
              />
            </label>

            <label>
              Requirements &amp; Scope
              <textarea
                name="message"
                value={formData.message}
                onChange={handleChange}
                rows={3}
                placeholder="Describe your product categories, trade lanes, or customs compliance goals..."
                required
              />
            </label>

            <button
              type="submit"
              className="primary-button"
              style={{ width: '100%' }}
              disabled={isLoading}
            >
              {isLoading ? 'Submitting Request...' : 'Submit Request'}
            </button>
          </form>
        )}

        <p className="login-footer">
          Return to <Link to={ROUTES.home}>Home</Link>
        </p>
      </div>
    </div>
  )
}

export default RequestDemoPage
