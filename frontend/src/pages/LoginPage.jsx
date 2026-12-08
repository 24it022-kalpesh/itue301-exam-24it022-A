import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const auth = await login(email.trim(), password)
      navigate(auth.role === 'agent' ? '/agent' : '/book', { replace: true })
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in. Check your connection and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-layout">
      <section className="login-intro">
        <div className="brand brand-light">
          <span className="brand-mark">S</span>
          <span>SwiftParcel</span>
        </div>
        <div className="login-message">
          <span className="eyebrow eyebrow-light">COURIER BOOKING & TRACKING</span>
          <h1>Every delivery, moving with you.</h1>
          <p>Book a shipment, follow its journey, and keep every delivery on track.</p>
        </div>
        <div className="login-decoration" aria-hidden="true">
          <span className="route-line" />
          <span className="route-dot route-dot-start" />
          <span className="route-dot route-dot-end" />
          <span className="route-package">S</span>
        </div>
      </section>
      <section className="login-form-panel">
        <div className="login-form-wrap">
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Sign in to your account</h2>
          <p className="muted-copy">Enter your details to continue to SwiftParcel.</p>
          <form className="form-stack" onSubmit={handleSubmit}>
            <label className="field">
              <span>Email address</span>
              <input
                autoComplete="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                autoComplete="current-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
              />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-primary button-wide" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <p className="form-footnote">Use your registered SwiftParcel customer or agent account.</p>
        </div>
      </section>
    </main>
  )
}

export default LoginPage
