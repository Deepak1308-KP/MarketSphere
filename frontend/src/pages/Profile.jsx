
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  Package,
  LogOut,
  ShoppingBag,
  Pencil,
  Save,
  X,
  Store,
  CreditCard
} from 'lucide-react'

function Profile() {
  const navigate = useNavigate()

  // Read the theme currently selected in the navbar.
  const [isDark, setIsDark] = useState(
    () => localStorage.getItem('marketsphere-theme') === 'dark'
  )

  // Keep the Profile page synchronized with navbar theme changes.
  useEffect(() => {
    const updateTheme = (event) => {
      setIsDark(
        event.detail?.isDark ??
        (localStorage.getItem('marketsphere-theme') === 'dark')
      )
    }

    // Listen for theme changes from the navbar.
    window.addEventListener('marketsphere-theme-changed', updateTheme)

    // Also check the current theme when Profile is opened.
    const currentTheme = localStorage.getItem('marketsphere-theme') === 'dark'
    setIsDark(currentTheme)

    return () => {
      window.removeEventListener('marketsphere-theme-changed', updateTheme)
    }
  }, [])

  // Store the logged-in user's personal and account information.
  const [user, setUser] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    role: '',
    storeName: '',
    description: '',
    planName: '',
    listingLimit: 0
  })

  // Store editable personal information separately.
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    address: ''
  })

  // Track loading, editing, saving and messages.
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Fetch the logged-in user's profile.
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/me`,
          { credentials: 'include' }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load profile.')
        }

        const profile = data.user || data
        let sellerDetails = {}

        // Fetch additional store information for seller accounts.
        if (profile.role === 'seller') {
          const sellerResponse = await fetch(
            `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/seller/profile`,
            { credentials: 'include' }
          )

          const sellerData = await sellerResponse.json()

          if (!sellerResponse.ok) {
            throw new Error(
              sellerData.message || 'Unable to load seller information.'
            )
          }

          sellerDetails = sellerData.seller || {}
        }

        const profileData = {
          fullName: profile.full_name || profile.fullName || sellerDetails.full_name || '',
          email: profile.email || sellerDetails.email || '',
          phone: profile.phone || '',
          address: profile.address || '',
          role: profile.role || '',
          storeName: sellerDetails.store_name || '',
          description: sellerDetails.description || '',
          planName: sellerDetails.plan_name || '',
          listingLimit: sellerDetails.listing_limit || 0
        }

        setUser(profileData)

        setFormData({
          fullName: profileData.fullName,
          phone: profileData.phone,
          address: profileData.address
        })
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [])

  // Update form values when the user types.
  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData(current => ({
      ...current,
      [name]: value
    }))
  }

  // Start editing personal information.
  const handleEdit = () => {
    setFormData({
      fullName: user.fullName,
      phone: user.phone,
      address: user.address
    })

    setError('')
    setSuccess('')
    setEditing(true)
  }

  // Cancel editing and restore saved information.
  const handleCancel = () => {
    setFormData({
      fullName: user.fullName,
      phone: user.phone,
      address: user.address
    })

    setEditing(false)
    setError('')
    setSuccess('')
  }

  // Save personal information using the existing Flask API.
  const handleSave = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!formData.fullName.trim()) {
      setError('Full name is required.')
      return
    }

    try {
      setSaving(true)

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/profile`,
        {
          method: 'PUT',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            full_name: formData.fullName.trim(),
            phone: formData.phone.trim(),
            address: formData.address.trim()
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update profile.')
      }

      const updatedProfile = data.user || data

      const updatedUser = {
        ...user,
        fullName: updatedProfile.full_name || formData.fullName.trim(),
        phone: updatedProfile.phone ?? formData.phone.trim(),
        address: updatedProfile.address ?? formData.address.trim()
      }

      setUser(updatedUser)

      setFormData({
        fullName: updatedUser.fullName,
        phone: updatedUser.phone,
        address: updatedUser.address
      })

      setEditing(false)
      setSuccess('Your profile has been updated successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // Log out the current account.
  const handleLogout = async () => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/logout`,
        {
          method: 'POST',
          credentials: 'include'
        }
      )

      if (!response.ok) {
        throw new Error('Unable to log out. Please try again.')
      }

      navigate('/login')
    } catch (err) {
      setError(err.message)
    }
  }

  const isSeller = user.role === 'seller'

  // Reusable theme classes.
  const cardClass = isDark
    ? 'border-gray-700 bg-[#202923]'
    : 'border-gray-200 bg-white'

  const headingClass = isDark
    ? 'text-[#f5f3ed]'
    : 'text-[#171c19]'

  const secondaryTextClass = isDark
    ? 'text-gray-400'
    : 'text-gray-600'

  const inputClass = isDark
    ? 'border-gray-600 bg-[#151d18] text-[#f5f3ed] placeholder-gray-500'
    : 'border-gray-300 bg-white text-[#171c19] placeholder-gray-400'

  const navigationClass = isDark
    ? 'text-gray-300 hover:bg-[#303b34]'
    : 'text-gray-600 hover:bg-gray-50'

  return (
    <main
      className={`min-h-screen px-6 py-12 transition-colors duration-300 ${
        isDark
          ? 'bg-[#151a17] text-[#f5f3ed]'
          : 'bg-[#f8f7f3] text-[#171c19]'
      }`}
    >
      <div className="mx-auto max-w-6xl">

        {/* Page heading */}
        <div className="mb-10">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-[#96703b]">
            My Account
          </p>

          <h1 className={`text-3xl font-semibold ${headingClass}`}>
            My Profile
          </h1>

          <p className={`mt-2 ${secondaryTextClass}`}>
            Manage your personal information and account details.
          </p>
        </div>

        {/* Loading state */}
        {loading && (
          <div className={`rounded-xl border p-10 text-center ${cardClass} ${secondaryTextClass}`}>
            Loading your profile...
          </div>
        )}

        {/* Profile content */}
        {!loading && !error && (
          <section className="grid grid-cols-1 gap-8 md:grid-cols-[280px_1fr]">

            {/* Profile sidebar */}
            <aside className={`h-fit rounded-2xl border p-6 ${cardClass}`}>
              <div className="mb-5 flex flex-col items-center text-center">
                <div className={`mb-4 flex h-20 w-20 items-center justify-center rounded-full ${
                  isDark
                    ? 'bg-[#34483d] text-[#d4e7da]'
                    : 'bg-[#e8eee9] text-[#28584b]'
                }`}>
                  <UserRound size={38} />
                </div>

                <h2 className={`text-lg font-semibold ${headingClass}`}>
                  {user.fullName || 'Account'}
                </h2>

                <p className={`mt-1 break-all text-sm ${secondaryTextClass}`}>
                  {user.email}
                </p>

                <span className={`mt-3 rounded-full px-4 py-1 text-xs font-medium capitalize ${
                  isDark
                    ? 'bg-[#34483d] text-[#d4e7da]'
                    : 'bg-[#e8eee9] text-[#28584b]'
                }`}>
                  {user.role} Account
                </span>
              </div>

              <div className={`my-5 border-t ${isDark ? 'border-gray-700' : 'border-gray-100'}`} />

              {/* Account navigation */}
              <nav className="space-y-2">
                <Link
                  to="/profile"
                  className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium ${
                    isDark
                      ? 'bg-[#34483d] text-[#d4e7da]'
                      : 'bg-[#e8eee9] text-[#28584b]'
                  }`}
                >
                  <UserRound size={18} />
                  My Profile
                </Link>

                {isSeller ? (
                  <Link
                    to="/seller-dashboard"
                    className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm ${navigationClass}`}
                  >
                    <Store size={18} />
                    Seller Dashboard
                  </Link>
                ) : (
                  <Link
                    to="/orders"
                    className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm ${navigationClass}`}
                  >
                    <Package size={18} />
                    My Orders
                  </Link>
                )}

                <Link
                  to="/shop"
                  className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm ${navigationClass}`}
                >
                  <ShoppingBag size={18} />
                  Continue Shopping
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm ${
                    isDark
                      ? 'text-red-400 hover:bg-red-950/30'
                      : 'text-red-600 hover:bg-red-50'
                  }`}
                >
                  <LogOut size={18} />
                  Logout
                </button>
              </nav>
            </aside>

            {/* Profile details */}
            <section className={`rounded-2xl border p-6 md:p-8 ${cardClass}`}>
              <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className={`text-xl font-semibold ${headingClass}`}>
                    Personal Information
                  </h2>

                  <p className={`mt-1 text-sm ${secondaryTextClass}`}>
                    Manage your MarketSphere account details.
                  </p>
                </div>

                {!editing && (
                  <button
                    type="button"
                    onClick={handleEdit}
                    className="flex items-center gap-2 rounded-lg bg-[#28584b] px-5 py-3 text-sm font-medium text-white hover:bg-[#1d4539]"
                  >
                    <Pencil size={16} />
                    Edit Profile
                  </button>
                )}
              </div>

              {/* Success and error messages */}
              {success && (
                <div className={`mb-5 rounded-lg p-4 text-sm ${
                  isDark
                    ? 'bg-green-950/40 text-green-300'
                    : 'bg-green-50 text-green-700'
                }`}>
                  {success}
                </div>
              )}

              {error && (
                <div className={`mb-5 rounded-lg p-4 text-sm ${
                  isDark
                    ? 'bg-red-950/40 text-red-300'
                    : 'bg-red-50 text-red-700'
                }`}>
                  {error}
                </div>
              )}

              {editing ? (
                <form onSubmit={handleSave} className="space-y-5">

                  <div>
                    <label className={`mb-2 block text-sm font-medium ${
                      isDark ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Full Name
                    </label>

                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      required
                      className={`w-full rounded-lg border px-4 py-3 outline-none focus:border-[#28584b] ${inputClass}`}
                    />
                  </div>

                  <div>
                    <label className={`mb-2 block text-sm font-medium ${
                      isDark ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Email Address
                    </label>

                    <input
                      type="email"
                      value={user.email}
                      readOnly
                      className={`w-full rounded-lg border px-4 py-3 ${
                        isDark
                          ? 'border-gray-700 bg-[#303b34] text-gray-400'
                          : 'border-gray-200 bg-gray-100 text-gray-500'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`mb-2 block text-sm font-medium ${
                      isDark ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Phone Number
                    </label>

                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      maxLength={20}
                      placeholder="Enter your phone number"
                      className={`w-full rounded-lg border px-4 py-3 outline-none focus:border-[#28584b] ${inputClass}`}
                    />
                  </div>

                  <div>
                    <label className={`mb-2 block text-sm font-medium ${
                      isDark ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      Address
                    </label>

                    <textarea
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      rows={4}
                      placeholder="Enter your full address"
                      className={`w-full resize-none rounded-lg border px-4 py-3 outline-none focus:border-[#28584b] ${inputClass}`}
                    />
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex items-center gap-2 rounded-lg bg-[#28584b] px-6 py-3 text-sm font-medium text-white hover:bg-[#1d4539] disabled:opacity-60"
                    >
                      <Save size={16} />
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>

                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={saving}
                      className={`flex items-center gap-2 rounded-lg border px-6 py-3 text-sm font-medium ${
                        isDark
                          ? 'border-gray-600 text-gray-300 hover:bg-[#303b34]'
                          : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <X size={16} />
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 gap-7 sm:grid-cols-2">

                  <div className="flex items-start gap-3">
                    <UserRound className="mt-1 text-[#96703b]" size={20} />
                    <div>
                      <p className={`text-sm ${secondaryTextClass}`}>Full Name</p>
                      <p className={`mt-1 font-medium ${headingClass}`}>
                        {user.fullName || 'Not available'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Mail className="mt-1 text-[#96703b]" size={20} />
                    <div>
                      <p className={`text-sm ${secondaryTextClass}`}>Email Address</p>
                      <p className={`mt-1 break-all font-medium ${headingClass}`}>
                        {user.email || 'Not available'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="mt-1 text-[#96703b]" size={20} />
                    <div>
                      <p className={`text-sm ${secondaryTextClass}`}>Phone Number</p>
                      <p className={`mt-1 font-medium ${headingClass}`}>
                        {user.phone || 'Not added yet'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin className="mt-1 text-[#96703b]" size={20} />
                    <div>
                      <p className={`text-sm ${secondaryTextClass}`}>Address</p>
                      <p className={`mt-1 whitespace-pre-line font-medium ${headingClass}`}>
                        {user.address || 'Not added yet'}
                      </p>
                    </div>
                  </div>

                  {/* Seller-only store information */}
                  {isSeller && (
                    <>
                      <div className={`col-span-full my-2 border-t ${
                        isDark ? 'border-gray-700' : 'border-gray-100'
                      }`} />

                      <div className="col-span-full">
                        <h3 className={`mb-5 text-lg font-semibold ${headingClass}`}>
                          Store Information
                        </h3>
                      </div>

                      <div className="flex items-start gap-3">
                        <Store className="mt-1 text-[#96703b]" size={20} />
                        <div>
                          <p className={`text-sm ${secondaryTextClass}`}>Store Name</p>
                          <p className={`mt-1 font-medium ${headingClass}`}>
                            {user.storeName || 'Not available'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <CreditCard className="mt-1 text-[#96703b]" size={20} />
                        <div>
                          <p className={`text-sm ${secondaryTextClass}`}>Seller Plan</p>
                          <p className={`mt-1 font-medium ${headingClass}`}>
                            {user.planName || 'Not available'}
                          </p>
                        </div>
                      </div>

                      <div className="col-span-full">
                        <p className={`text-sm ${secondaryTextClass}`}>Store Description</p>
                        <p className={`mt-1 whitespace-pre-line font-medium ${headingClass}`}>
                          {user.description || 'No description added'}
                        </p>
                      </div>

                      <div className="col-span-full">
                        <p className={`text-sm ${secondaryTextClass}`}>Product Listing Limit</p>
                        <p className={`mt-1 font-medium ${headingClass}`}>
                          {user.listingLimit} products
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>
          </section>
        )}

        {/* Show profile loading errors */}
        {!loading && error && (
          <div className={`rounded-xl border p-6 ${cardClass}`}>
            <p className={isDark ? 'text-red-400' : 'text-red-600'}>
              {error}
            </p>

            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-[#28584b] px-5 py-2 text-white"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </main>
  )
}

export default Profile
