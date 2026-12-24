import { useState } from 'react'
import { Eye, EyeOff, LockKeyhole, Mail, ArrowRight, Camera } from 'lucide-react'

interface Props {
  onLogin: () => void
}

export default function LoginPage({ onLogin }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (
      email.trim().toLowerCase() === 'demo@storyteller.studio' &&
      password === 'Studio@123'
    ) {
      onLogin()
      return
    }

    setError('Invalid demo credentials. Please try again.')
  }

  return (
    <main className="login-page">
      <section className="login-brand-panel">
        <div className="login-brand">
          <div className="login-brand-mark">ST</div>
          <div>
            <strong>STORY TELLER</strong>
            <span>STUDIO OS</span>
          </div>
        </div>

        <div className="login-brand-content">
          <span className="login-eyebrow">THE CREATIVE BUSINESS WORKSPACE</span>
          <h1>Every moment.<br /><em>Beautifully managed.</em></h1>
          <p>
            From the first enquiry to the final delivery,
            bring your entire photography studio into one elegant workspace.
          </p>
        </div>

        <div className="login-brand-footer">
          <Camera size={15} />
          <span>THE ART OF PRESERVING MOMENTS</span>
        </div>
      </section>

      <section className="login-form-panel">
        <div className="login-form-wrap">
          <div className="login-mobile-brand">STORY TELLER · STUDIO OS</div>
          <span className="login-eyebrow">WELCOME BACK</span>
          <h2>Sign in to your studio.</h2>
          <p className="login-description">
            Enter your credentials to access your workspace.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="login-email">EMAIL ADDRESS</label>
            <div className="login-input-wrap">
              <Mail size={17} />
              <input
                id="login-email"
                type="email"
                placeholder="you@yourstudio.com"
                value={email}
                onChange={event => setEmail(event.target.value)}
                required
              />
            </div>

            <label htmlFor="login-password">PASSWORD</label>
            <div className="login-input-wrap">
              <LockKeyhole size={17} />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={event => setPassword(event.target.value)}
                required
              />
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            <div className="login-options">
              <label className="login-remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={event => setRemember(event.target.checked)}
                />
                Remember me
              </label>
              <span>Demo access</span>
            </div>

            {error && <p className="login-error">{error}</p>}

            <button type="submit" className="login-submit">
              Sign in to workspace <ArrowRight size={16} />
            </button>
          </form>

          <div className="login-demo-credentials">
            <span>DEMO ACCOUNT</span>
            <strong>demo@storyteller.studio</strong>
            <strong>Studio@123</strong>
          </div>

          <p className="login-copyright">© 2026 Story Teller Studio OS</p>
        </div>
      </section>
    </main>
  )
}
