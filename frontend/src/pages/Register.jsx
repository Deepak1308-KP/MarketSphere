import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  UserRound,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Store,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  RefreshCw
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function Register() {
  const navigate = useNavigate()

  // Store registration form values.
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    password: '',
    confirm_password: '',
    role: 'buyer',
    store_name: '',
    description: ''
  })

  // Restore the saved Light/Dark theme when Register opens.
useEffect(() => {
  const savedTheme = localStorage.getItem('marketsphere-theme')
  document.documentElement.classList.toggle('dark', savedTheme === 'dark')
}, [])

  const [otp, setOtp] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [verificationMode, setVerificationMode] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [resendSeconds, setResendSeconds] = useState(60)

  // Update the selected form field.
  const handleChange = (event) => {
    const { name, value } = event.target

    setForm(previous => ({
      ...previous,
      [name]: value
    }))
  }

  // Start the resend countdown after entering OTP screen.
  const startCountdown = () => {
    setResendSeconds(60)

    const interval = setInterval(() => {
      setResendSeconds(previous => {
        if (previous <= 1) {
          clearInterval(interval)
          return 0
        }

        return previous - 1
      })
    }, 1000)
  }

  // Register buyer or seller.
  const handleRegister = async (event) => {
    event.preventDefault()

    setError('')
    setMessage('')

    if (form.password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.')
      return
    }

    if (form.role === 'seller' && !form.store_name.trim()) {
      setError('Please enter your store name.')
      return
    }

    setLoading(true)

    try {
      // Select the correct backend registration endpoint.
      const endpoint = form.role === 'seller'
        ? `${API_URL}/api/seller/register`
        : `${API_URL}/api/auth/register`

      const payload = {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        password: form.password
      }

      // Add seller-specific information.
      if (form.role === 'seller') {
        payload.store_name = form.store_name.trim()
        payload.description = form.description.trim()
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed.')
      }

      // Display the OTP verification screen.
      setVerificationMode(true)
      setMessage(data.message || 'OTP sent to your email.')

      startCountdown()

    } catch (err) {
      setError(err.message || 'Unable to register. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Verify the six-digit email OTP.
  const handleVerifyOtp = async (event) => {
    event.preventDefault()

    setError('')
    setMessage('')

    if (!/^[0-9]{6}$/.test(otp)) {
      setError('Please enter a valid six-digit OTP.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/auth/verify-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          email: form.email.trim(),
          otp
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'OTP verification failed.')
      }

      setMessage('Email verified successfully! Redirecting to login...')

      setTimeout(() => {
        navigate('/login', {
          state: {
            email: form.email.trim(),
            verified: true
          }
        })
      }, 1200)

    } catch (err) {
      setError(err.message || 'OTP verification failed.')
    } finally {
      setLoading(false)
    }
  }

  // Request a new verification OTP.
  const handleResendOtp = async () => {
    setError('')
    setMessage('')
    setResendLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/auth/resend-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          email: form.email.trim()
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to resend OTP.')
      }

      setOtp('')
      setMessage('A new OTP has been sent to your email.')
      startCountdown()

    } catch (err) {
      setError(err.message || 'Unable to resend OTP.')
    } finally {
      setResendLoading(false)
    }
  }

  return (
    <main className="ms-register-page">
      <div className="ms-register-orb ms-register-orb-one" />
      <div className="ms-register-orb ms-register-orb-two" />

      <div className="ms-register-container">

        {/* Brand section */}
        <Link to="/" className="ms-register-brand">
          <span className="ms-register-brand-icon">
            <Store size={23} />
          </span>

          <span>
            <strong>MarketSphere</strong>
            <small>DISCOVER BETTER. SHOP THOUGHTFULLY.</small>
          </span>
        </Link>

        <div className="ms-register-card">

          {!verificationMode ? (
            <>
              {/* Registration heading */}
              <div className="ms-register-heading">
                <span className="ms-register-eyebrow">
                  JOIN OUR MARKETPLACE
                </span>

                <h1>Create your account.</h1>

                <p>
                  Discover products, connect with sellers and
                  experience better shopping.
                </p>
              </div>

              {/* Buyer and seller selection */}
              <div className="ms-register-role">
                <button
                  type="button"
                  className={form.role === 'buyer' ? 'active' : ''}
                  onClick={() => setForm(previous => ({
                    ...previous,
                    role: 'buyer'
                  }))}
                >
                  <UserRound size={17} />
                  I'm a Buyer
                </button>

                <button
                  type="button"
                  className={form.role === 'seller' ? 'active' : ''}
                  onClick={() => setForm(previous => ({
                    ...previous,
                    role: 'seller'
                  }))}
                >
                  <Store size={17} />
                  I'm a Seller
                </button>
              </div>

              <form onSubmit={handleRegister} className="ms-register-form">

                {/* Full name */}
                <label>Full name</label>
                <div className="ms-register-input">
                  <UserRound size={18} />
                  <input
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    maxLength={100}
                    required
                  />
                </div>

                {/* Phone number */}
                <label>Phone number</label>
                <div className="ms-register-input">
                  <Phone size={18} />
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 9876543210"
                    maxLength={20}
                    required
                  />
                </div>

                {/* Email address */}
                <label>Email address</label>
                <div className="ms-register-input">
                  <Mail size={18} />
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    maxLength={150}
                    required
                  />
                </div>

                {/* Seller-only fields */}
                {form.role === 'seller' && (
                  <>
                    <label>Store name</label>
                    <div className="ms-register-input">
                      <Store size={18} />
                      <input
                        name="store_name"
                        value={form.store_name}
                        onChange={handleChange}
                        placeholder="Your store name"
                        maxLength={100}
                        required
                      />
                    </div>

                    <label>Store description</label>
                    <textarea
                      className="ms-register-textarea"
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      placeholder="Tell customers about your store..."
                      rows={3}
                    />
                  </>
                )}

                {/* Password */}
                <label>Password</label>
                <div className="ms-register-input">
                  <Lock size={18} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Minimum 8 characters"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="ms-register-eye"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {/* Confirm password */}
                <label>Confirm password</label>
                <div className="ms-register-input">
                  <Lock size={18} />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirm_password"
                    value={form.confirm_password}
                    onChange={handleChange}
                    placeholder="Re-enter your password"
                    required
                  />

                  <button
                    type="button"
                    className="ms-register-eye"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />
                    }
                  </button>
                </div>

                {error && (
                  <div className="ms-register-error">{error}</div>
                )}

                <button
                  type="submit"
                  className="ms-register-submit"
                  disabled={loading}
                >
                  {loading ? 'Creating account...' : 'Create account'}
                  {!loading && <ArrowRight size={18} />}
                </button>

              </form>

              <div className="ms-register-login">
                Already have an account?
                <Link to="/login"> Sign in</Link>
              </div>
            </>
          ) : (
            <>
              {/* Email verification screen */}
              <div className="ms-register-verify-icon">
                <ShieldCheck size={35} />
              </div>

              <div className="ms-register-heading ms-register-verify-heading">
                <span className="ms-register-eyebrow">
                  EMAIL VERIFICATION
                </span>

                <h1>Check your inbox.</h1>

                <p>
                  We've sent a six-digit verification code to
                  <strong> {form.email}</strong>.
                </p>
              </div>

              <form onSubmit={handleVerifyOtp} className="ms-register-form">

                <label>Enter verification code</label>

                <input
                  className="ms-register-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(event) => {
                    setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
                  }}
                  placeholder="000000"
                  required
                />

                {error && (
                  <div className="ms-register-error">{error}</div>
                )}

                {message && (
                  <div className="ms-register-success">
                    <CheckCircle2 size={17} />
                    {message}
                  </div>
                )}

                <button
                  type="submit"
                  className="ms-register-submit"
                  disabled={loading}
                >
                  {loading ? 'Verifying...' : 'Verify email'}
                  {!loading && <ArrowRight size={18} />}
                </button>

              </form>

              <div className="ms-register-resend">
                {resendSeconds > 0 ? (
                  <p>Resend available in {resendSeconds}s</p>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resendLoading}
                  >
                    <RefreshCw size={16} />
                    {resendLoading ? 'Sending...' : 'Resend OTP'}
                  </button>
                )}
              </div>

              <button
                type="button"
                className="ms-register-back"
                onClick={() => {
                  setVerificationMode(false)
                  setOtp('')
                  setError('')
                  setMessage('')
                }}
              >
                Back to registration
              </button>
            </>
          )}

        </div>

        <p className="ms-register-footer">
          SECURE REGISTRATION · MARKETSPHERE © 2026
        </p>

      </div>
    </main>
  )
}

export default Register
