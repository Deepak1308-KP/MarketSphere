
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Mail,
  MessageSquare,
  Send,
  ArrowLeft,
  CheckCircle
} from 'lucide-react'

function ContactUs() {
  // Store the currently selected theme.
  const [isDark, setIsDark] = useState(
    localStorage.getItem('marketsphere-theme') === 'dark'
  )

  // Listen for theme changes from the navbar.
  useEffect(() => {
    const handleThemeChange = (event) => {
      setIsDark(
        event.detail?.isDark ??
        (localStorage.getItem('marketsphere-theme') === 'dark')
      )
    }

    // Sync the theme when the page loads.
    setIsDark(localStorage.getItem('marketsphere-theme') === 'dark')

    window.addEventListener(
      'marketsphere-theme-changed',
      handleThemeChange
    )

    return () => {
      window.removeEventListener(
        'marketsphere-theme-changed',
        handleThemeChange
      )
    }
  }, [])

  // Store form data and submission status.
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    user_type: 'buyer',
    subject: '',
    message: ''
  })

  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  // Define theme-based styles.
  const pageClass = isDark
    ? 'bg-[#151d18] text-[#f5f3ed]'
    : 'bg-[#f8faf8] text-gray-900'

  const cardClass = isDark
    ? 'bg-[#202923] border-gray-700'
    : 'bg-white border-gray-200'

  const headingClass = isDark
    ? 'text-[#f5f3ed]'
    : 'text-gray-900'

  const descriptionClass = isDark
    ? 'text-gray-400'
    : 'text-gray-600'

  const labelClass = isDark
    ? 'text-gray-200'
    : 'text-gray-800'

  const inputClass = `w-full rounded-lg border px-4 py-3 outline-none transition focus:border-[#4d9276] focus:ring-2 focus:ring-[#4d9276]/20 ${
    isDark
      ? 'border-gray-600 bg-[#151d18] text-white placeholder:text-gray-500'
      : 'border-gray-300 bg-white text-gray-900 placeholder:text-gray-400'
  }`

  // Update form fields.
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  // Submit the contact message to the Flask backend.
  const handleSubmit = async (e) => {
    e.preventDefault()

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to send your message.')
      }

      setSuccess(data.message)

      // Clear the form after successful submission.
      setFormData({
        full_name: '',
        email: '',
        user_type: 'buyer',
        subject: '',
        message: ''
      })

    } catch (error) {
      setError(error.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className={`contact-page min-h-screen transition-colors duration-300 ${pageClass}`}>
      <div className="contact-container">

        <Link
          to="/"
          className={`contact-back ${isDark ? 'text-gray-300 hover:text-white' : 'text-gray-700 hover:text-black'}`}
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        <div className="contact-heading">
          <span>WE'RE HERE TO HELP</span>
          <h1 className={headingClass}>
            Let's start a <em>conversation.</em>
          </h1>
          <p className={descriptionClass}>
            Have a question, suggestion, or experience to share?
            We'd love to hear from you.
          </p>
        </div>

        <div className={`contact-card border transition-colors duration-300 ${cardClass}`}>
          <div className="contact-info">
            <Mail size={30} />
            <h2>Get in touch.</h2>
            <p>
              Your feedback helps us make MarketSphere a better
              marketplace for everyone.
            </p>
            <div className="contact-info-note">
              <MessageSquare size={18} />
              <span>We value every message you send.</span>
            </div>
          </div>

          <form className="contact-form" onSubmit={handleSubmit}>
            <div className="contact-field">
              <label className={labelClass}>Full Name</label>
              <input
                className={inputClass}
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="contact-field">
              <label className={labelClass}>Email Address</label>
              <input
                className={inputClass}
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="contact-field">
              <label className={labelClass}>I am a</label>
              <select
                className={inputClass}
                name="user_type"
                value={formData.user_type}
                onChange={handleChange}
                required
              >
                <option value="buyer">Buyer</option>
                <option value="seller">Seller</option>
              </select>
            </div>

            <div className="contact-field">
              <label className={labelClass}>Subject</label>
              <input
                className={inputClass}
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder="What is your query about?"
                required
              />
            </div>

            <div className="contact-field">
              <label className={labelClass}>Your Message</label>
              <textarea
                className={inputClass}
                name="message"
                value={formData.message}
                onChange={handleChange}
                placeholder="Write your query, feedback, or experience..."
                rows="5"
                required
              />
            </div>

            {error && (
              <p className="contact-error">{error}</p>
            )}

            {success && (
              <p className="contact-success">
                <CheckCircle size={17} /> {success}
              </p>
            )}

            <button type="submit" disabled={loading}>
              <Send size={17} />
              {loading ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}

export default ContactUs
