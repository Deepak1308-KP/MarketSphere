
import { useState } from 'react'
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Store,
  ShieldCheck
} from 'lucide-react'

function Login() {
  // Store login form values.
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // Control password visibility and remember-me selection.
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)

  // Track loading and error messages.
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const navigate = useNavigate()
   
  // Restore the user's saved theme when Login opens directly or refreshes.
useEffect(() => {
  const savedTheme = localStorage.getItem('marketsphere-theme')
  document.documentElement.classList.toggle('dark', savedTheme === 'dark')
}, [])

  // Submit login details to the Flask backend.
  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Login failed. Please check your details.')
      }

      // Read the authenticated user's role.
      const role = data.user?.role

      if (!data.user || !role) {
        throw new Error('Unable to identify your account.')
      }

      // Notify the application that login was successful.
      window.dispatchEvent(
        new CustomEvent('marketsphere-auth-changed', {
          detail: { user: data.user }
        })
      )

      // Redirect according to the account role.
      if (role === 'buyer') {
        navigate('/')
      } else if (role === 'seller') {
        navigate('/seller-dashboard')
      } else if (role === 'admin') {
        navigate('/admin-dashboard')
      } else {
        throw new Error('Invalid account role.')
      }

    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="ms-login relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12 sm:px-8">

      {/* Animated background elements */}
      <div className="ms-orb ms-orb-one" />
      <div className="ms-orb ms-orb-two" />
      <div className="ms-orb ms-orb-three" />

      <div className="ms-ring ms-ring-one" />
      <div className="ms-ring ms-ring-two" />

      {/* Main login container */}
      <div className="ms-login-container relative z-10 w-full max-w-[510px]">

        {/* Brand introduction */}
        <section className="text-center">

          <div className="ms-brand-badge mx-auto inline-flex items-center gap-2 rounded-full border border-[#dce5dd] bg-white/70 px-5 py-2.5">
            <Sparkles size={14} className="text-[#28584b]" />

            <span className="text-[9px] font-bold uppercase tracking-[2.5px] text-[#28584b]">
              Welcome to MarketSphere
            </span>
          </div>

          {/* Main heading */}
          <h1 className="ms-heading mt-6 font-display text-[43px] font-semibold leading-[1.08] tracking-[-1.8px] text-[#171c19] sm:text-[55px]">
            Discover
            <span className="ms-heading-accent block italic">
              your world.
            </span>
          </h1>

          <p className="ms-description mx-auto mt-5 max-w-[390px] text-[12px] leading-6 text-[#777d77]">
            Sign in to explore exceptional finds from independent sellers
            and discover something you love.
          </p>

        </section>

        {/* Login form */}
        <form onSubmit={handleSubmit} className="ms-form mt-9 space-y-5">

          {/* Email input */}
          <div>
            <label
              htmlFor="email"
              className="mb-2.5 block text-[9px] font-bold uppercase tracking-[2px] text-[#96703b]"
            >
              Email Address
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              autoComplete="email"
              required
              placeholder="Enter your email"
              className="ms-input h-[54px] w-full rounded-xl px-4 text-[12px] text-[#171c19] outline-none"
            />
          </div>

          {/* Password input */}
          <div>
            <label
              htmlFor="password"
              className="mb-2.5 block text-[9px] font-bold uppercase tracking-[2px] text-[#96703b]"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={event => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                placeholder="Enter your password"
                className="ms-input h-[54px] w-full rounded-xl px-4 pr-12 text-[12px] text-[#171c19] outline-none"
              />

              {/* Working show/hide password button */}
              <button
                type="button"
                onClick={() => setShowPassword(previous => !previous)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                title={showPassword ? 'Hide password' : 'Show password'}
                className="ms-eye absolute right-4 top-1/2 -translate-y-1/2"
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {/* Remember me and forgot password */}
          <div className="flex items-center justify-between gap-3 pt-1">

            <label className="flex cursor-pointer items-center gap-2.5 text-[10px] text-[#69716b]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={event => setRememberMe(event.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-[#28584b]"
              />
              Remember me
            </label>

            <Link
              to="/forgot-password"
              className="text-[10px] font-medium text-[#28584b] transition-colors hover:text-[#96703b]"
            >
              Forgot password?
            </Link>

          </div>

          {/* Login error */}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[11px] text-red-700"
            >
              {error}
            </div>
          )}

          {/* Sign in button */}
          <button
            type="submit"
            disabled={loading}
            className="ms-submit group flex h-[56px] w-full items-center justify-center gap-4 rounded-xl text-[10px] font-bold uppercase tracking-[2.5px] text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}

            {!loading && (
              <ArrowRight
                size={17}
                className="transition-transform duration-300 group-hover:translate-x-2"
              />
            )}
          </button>

        </form>

        {/* Divider */}
        <div className="my-8 flex items-center gap-4">
          <div className="h-px flex-1 bg-[#e2e3dc]" />

          <span className="text-[8px] font-semibold uppercase tracking-[2px] text-[#9a9e96]">
            Or
          </span>

          <div className="h-px flex-1 bg-[#e2e3dc]" />
        </div>

        {/* Register section */}
        <section className="text-center">

          <p className="mb-4 text-[9px] font-bold uppercase tracking-[2px] text-[#96703b]">
            Don't have an account?
          </p>

          <Link
            to="/register"
            className="group inline-flex items-center gap-3 text-[10px] font-bold uppercase tracking-[2px] text-[#28584b] transition-colors hover:text-[#96703b]"
          >
            Create Account

            <ArrowRight
              size={16}
              className="transition-transform duration-300 group-hover:translate-x-2"
            />
          </Link>

        </section>

        {/* Security message */}
        <div className="mt-8 flex items-center justify-center gap-2 text-[#8b938b]">
          <ShieldCheck size={13} />

          <span className="text-[8px] uppercase tracking-[1.3px]">
            Secure and thoughtful shopping
          </span>
        </div>

        {/* Back to homepage */}
        <div className="mt-7 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[9px] font-medium uppercase tracking-[1.5px] text-[#777d77] transition-colors hover:text-[#28584b]"
          >
            <ArrowLeft size={12} />
            Back to MarketSphere
          </Link>
        </div>

      </div>

      {/* Complete login page styling and animations */}
      <style>{`
        .ms-login {
          background:
            radial-gradient(ellipse at 50% 0%, #edf1e9 0%, transparent 48%),
            #f8f7f3;
        }

        .ms-login-container {
          animation: msEntrance 0.85s ease both;
        }

        /* Animated welcome badge */
        .ms-brand-badge {
          animation:
            welcomeReveal 0.9s ease both,
            welcomeGlow 3s ease-in-out 1s infinite;
          transition: transform 0.3s ease;
        }

        .ms-brand-badge:hover {
          transform: translateY(-3px);
        }

        /* Heading animation */
        .ms-heading {
          animation: headingReveal 1.1s 0.1s ease both;
        }

        .ms-heading-accent {
          color: #28584b;
          animation: headingFloat 4s ease-in-out 1.2s infinite;
        }

        .ms-description {
          animation: msFadeUp 0.9s 0.2s ease both;
        }

        .ms-form {
          animation: msFadeUp 0.9s 0.3s ease both;
        }

        /* Rounded email and password fields */
        .ms-input {
          border: 1px solid #d9ded6;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.8);
          transition: border-color 0.3s ease,
                      box-shadow 0.3s ease,
                      background 0.3s ease,
                      transform 0.3s ease;
        }

        .ms-input:hover {
          border-color: #a9b9aa;
        }

        .ms-input:focus {
          border-color: #28584b;
          background: #ffffff;
          box-shadow: 0 0 0 4px rgba(40, 88, 75, 0.13);
          transform: translateY(-1px);
        }

        .ms-input::placeholder {
          color: #a4a69e;
        }

        /* Password eye icon */
        .ms-eye {
          display: flex;
          align-items: center;
          justify-content: center;
          color: #828980;
          cursor: pointer;
          transition: color 0.25s ease, transform 0.25s ease;
        }

        .ms-eye:hover {
          color: #28584b;
          transform: translateY(-50%) scale(1.12);
        }

        /* Sign in button */
        .ms-submit {
          background: #28584b;
          transition: background 0.3s ease,
                      transform 0.3s ease,
                      box-shadow 0.3s ease;
        }

        .ms-submit:hover:not(:disabled) {
          background: #1d4439;
          transform: translateY(-2px);
          box-shadow: 0 10px 22px rgba(40, 88, 75, 0.18);
        }

        .ms-submit:active:not(:disabled) {
          transform: translateY(0);
        }

        /* Dark moving background orbs */
        .ms-orb {
          position: absolute;
          border-radius: 50%;
          pointer-events: none;
          filter: blur(55px);
          opacity: 0.48;
          animation: msFloat 7s ease-in-out infinite alternate;
        }

        .ms-orb-one {
          width: 280px;
          height: 280px;
          background: #28584b;
          top: 5%;
          left: -100px;
        }

        .ms-orb-two {
          width: 320px;
          height: 320px;
          background: #171c19;
          right: -130px;
          bottom: 5%;
          animation-delay: 1s;
          animation-duration: 9s;
        }

        .ms-orb-three {
          width: 170px;
          height: 170px;
          background: #96703b;
          right: 18%;
          top: 45%;
          animation-delay: 2s;
          animation-duration: 8s;
        }

        /* Rotating background rings */
        .ms-ring {
          position: absolute;
          border: 1px solid rgba(40, 88, 75, 0.3);
          border-radius: 50%;
          pointer-events: none;
          animation: msRotate 18s linear infinite;
        }

        .ms-ring-one {
          width: 150px;
          height: 150px;
          top: 12%;
          right: 10%;
        }

        .ms-ring-two {
          width: 95px;
          height: 95px;
          bottom: 10%;
          left: 9%;
          animation-direction: reverse;
          animation-duration: 24s;
        }

        /* Entrance and continuous animations */
        @keyframes msEntrance {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes msFadeUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes welcomeReveal {
          from {
            opacity: 0;
            transform: translateY(-18px) scale(0.94);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes welcomeGlow {
          0%, 100% {
            box-shadow: 0 0 0 rgba(40, 88, 75, 0);
          }
          50% {
            box-shadow: 0 0 20px rgba(40, 88, 75, 0.2);
          }
        }

        @keyframes headingReveal {
          from {
            opacity: 0;
            transform: translateY(25px);
            filter: blur(5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0);
          }
        }

        @keyframes headingFloat {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-5px);
          }
        }

        @keyframes msFloat {
          0% {
            transform: translate(0, 0) scale(0.9);
          }
          50% {
            transform: translate(35px, -35px) scale(1.15);
          }
          100% {
            transform: translate(-20px, 30px) scale(1);
          }
        }

        @keyframes msRotate {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        /* Mobile adjustments */
        @media (max-width: 640px) {
          .ms-orb {
            opacity: 0.28;
          }

          .ms-ring {
            opacity: 0.5;
          }
        }

        /* Accessibility: respect reduced motion preference */
        @media (prefers-reduced-motion: reduce) {
          .ms-login-container,
          .ms-brand-badge,
          .ms-heading,
          .ms-heading-accent,
          .ms-description,
          .ms-form,
          .ms-orb,
          .ms-ring {
            animation: none !important;
          }

          .ms-input,
          .ms-submit,
          .ms-eye {
            transition: none !important;
          }
        }
      `}</style>

    </main>
  )
}

export default Login
