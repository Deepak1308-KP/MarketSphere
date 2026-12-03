
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Mail,
  ShieldCheck,
  LockKeyhole,
  Eye,
  EyeOff,
  CheckCircle,
  RefreshCw
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function ForgotPassword() {

  const navigate = useNavigate()

  // Track the current password-reset stage.
  const [step, setStep] = useState(1)

  // Store form values.
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Track password visibility.
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // Track loading and feedback messages.
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Track the resend OTP countdown.
  const [resendTimer, setResendTimer] = useState(0)

  // Run the countdown while the timer is active.
  useEffect(() => {

    if (resendTimer <= 0) return

    const timer = setTimeout(() => {
      setResendTimer(previous => previous - 1)
    }, 1000)

    return () => clearTimeout(timer)

  }, [resendTimer])

  // Common API request helper.
  const sendRequest = async (endpoint, body) => {

    const response = await fetch(`${API_URL}/api/auth/${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify(body)
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong.')
    }

    return data
  }

  // Step 1: Request an OTP.
  const handleSendOTP = async (event) => {

    event.preventDefault()

    setError('')
    setSuccess('')

    if (!email.trim()) {
      setError('Please enter your email address.')
      return
    }

    try {

      setLoading(true)

      const data = await sendRequest('forgot-password', {
        email: email.trim()
      })

      setSuccess(data.message)
      setStep(2)

      // Start the resend countdown.
      setResendTimer(60)
      setOtp('')

    } catch (err) {

      setError(err.message)

    } finally {

      setLoading(false)

    }
  }

  // Step 2: Verify the email OTP.
  const handleVerifyOTP = async (event) => {

    event.preventDefault()

    setError('')
    setSuccess('')

    if (!/^[0-9]{6}$/.test(otp)) {
      setError('Enter a valid six-digit OTP.')
      return
    }

    try {

      setLoading(true)

      const data = await sendRequest('verify-reset-otp', {
        email: email.trim(),
        otp
      })

      setSuccess(data.message)
      setStep(3)
      setResendTimer(0)

    } catch (err) {

      setError(err.message)

    } finally {

      setLoading(false)

    }
  }

  // Resend a new password-reset OTP.
  const handleResendOTP = async () => {

    setError('')
    setSuccess('')

    if (resendTimer > 0 || loading) return

    try {

      setLoading(true)

      const data = await sendRequest('resend-reset-otp', {
        email: email.trim()
      })

      setSuccess(data.message)
      setOtp('')

      // Start a fresh 60-second countdown.
      setResendTimer(60)

    } catch (err) {

      setError(err.message)

      // If the backend enforces a cooldown,
      // show the remaining time when provided.
      const match = err.message.match(/wait\s+(\d+)\s+seconds/i)

      if (match) {
        setResendTimer(Number(match[1]))
      }

    } finally {

      setLoading(false)

    }
  }

  // Step 3: Save the new password.
  const handleResetPassword = async (event) => {

    event.preventDefault()

    setError('')
    setSuccess('')

    if (newPassword.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {

      setLoading(true)

      const data = await sendRequest('reset-password', {
        email: email.trim(),
        new_password: newPassword,
        confirm_password: confirmPassword
      })

      setSuccess(data.message)

      // Clear password fields after successful reset.
      setNewPassword('')
      setConfirmPassword('')

      // Redirect after displaying the success message.
      setTimeout(() => {
        navigate('/login')
      }, 2000)

    } catch (err) {

      setError(err.message)

    } finally {

      setLoading(false)

    }
  }

  // Common input styling.
  const inputStyle = {
    width: '100%',
    padding: '15px 16px',
    border: '1px solid var(--border-color, #deded7)',
    borderRadius: '12px',
    background: 'var(--card-bg, #ffffff)',
    color: 'var(--text-color, #202820)',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box'
  }

  const labelStyle = {
    display: 'block',
    marginBottom: '9px',
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--text-color, #26332b)'
  }

  const buttonStyle = {
    width: '100%',
    padding: '15px',
    border: 'none',
    borderRadius: '12px',
    background: '#263f32',
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: 700,
    cursor: loading ? 'not-allowed' : 'pointer',
    opacity: loading ? 0.7 : 1
  }

  return (

    <main className="forgot-page">

      <div className="forgot-background-circle circle-one"></div>
      <div className="forgot-background-circle circle-two"></div>

      <section className="forgot-card">

        <Link to="/login" className="forgot-back">
          <ArrowLeft size={17} />
          Back to login
        </Link>

        <div className="forgot-brand">
          <span className="forgot-brand-mark">M</span>
          <span>MARKETSPHERE</span>
        </div>

        <div className="forgot-icon">
          {step === 1 && <Mail size={27} />}
          {step === 2 && <ShieldCheck size={27} />}
          {step === 3 && <LockKeyhole size={27} />}
        </div>

        <div className="forgot-heading">

          <span className="forgot-eyebrow">
            ACCOUNT RECOVERY
          </span>

          <h1>
            {step === 1 && 'Forgot password?'}
            {step === 2 && 'Verify your email'}
            {step === 3 && 'Create new password'}
          </h1>

          <p>
            {step === 1 && 'Enter your registered email address. We will send you a verification code.'}
            {step === 2 && `Enter the six-digit OTP sent to ${email}.`}
            {step === 3 && 'Choose a new password for your MarketSphere account.'}
          </p>

        </div>

        {/* Display progress through the reset process. */}
        <div className="forgot-progress">

          {[1, 2, 3].map((number) => (

            <div
              key={number}
              className={`forgot-progress-item ${step >= number ? 'active' : ''}`}
            >
              <span>
                {step > number ? <CheckCircle size={16} /> : number}
              </span>
            </div>

          ))}

        </div>

        {/* Display API success and error messages. */}
        {error && (
          <div className="forgot-message error-message">
            {error}
          </div>
        )}

        {success && (
          <div className="forgot-message success-message">
            {success}
          </div>
        )}

        {/* STEP 1: EMAIL FORM */}
        {step === 1 && (

          <form onSubmit={handleSendOTP}>

            <label style={labelStyle}>
              Email address
            </label>

            <input
              type="email"
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
              required
            />

            <button
              type="submit"
              style={buttonStyle}
              disabled={loading}
              className="forgot-submit"
            >
              {loading ? 'Sending OTP...' : 'Send verification OTP'}
            </button>

          </form>

        )}

        {/* STEP 2: OTP FORM */}
        {step === 2 && (

          <form onSubmit={handleVerifyOTP}>

            <label style={labelStyle}>
              Six-digit verification code
            </label>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              style={{
                ...inputStyle,
                textAlign: 'center',
                letterSpacing: '9px',
                fontSize: '21px',
                fontWeight: 700
              }}
              required
            />

            <button
              type="submit"
              style={buttonStyle}
              disabled={loading}
              className="forgot-submit"
            >
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>

            {/* Change email and resend OTP controls. */}
            <div className="forgot-otp-actions">

              <button
                type="button"
                className="forgot-text-button"
                onClick={() => {
                  setStep(1)
                  setOtp('')
                  setError('')
                  setSuccess('')
                  setResendTimer(0)
                }}
              >
                Change email address
              </button>

              <button
                type="button"
                className="forgot-text-button"
                onClick={handleResendOTP}
                disabled={loading || resendTimer > 0}
              >
                {loading ? (
                  <>
                    <RefreshCw size={13} />
                    Sending...
                  </>
                ) : resendTimer > 0 ? (
                  `Resend OTP in ${resendTimer}s`
                ) : (
                  'Resend OTP'
                )}
              </button>

            </div>

          </form>

        )}

        {/* STEP 3: NEW PASSWORD FORM */}
        {step === 3 && (

          <form onSubmit={handleResetPassword}>

            <label style={labelStyle}>
              New password
            </label>

            <div className="forgot-password-input">

              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                style={inputStyle}
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>

            </div>

            <p className="forgot-hint">
              Password must contain at least 8 characters.
            </p>

            <label style={labelStyle}>
              Confirm new password
            </label>

            <div className="forgot-password-input">

              <input
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={inputStyle}
                required
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label="Toggle confirm password visibility"
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>

            </div>

            <button
              type="submit"
              style={buttonStyle}
              disabled={loading}
              className="forgot-submit"
            >
              {loading ? 'Updating password...' : 'Reset password'}
            </button>

          </form>

        )}

        <div className="forgot-footer">
          Remember your password? <Link to="/login">Sign in</Link>
        </div>

      </section>

    </main>
  )
}

export default ForgotPassword
