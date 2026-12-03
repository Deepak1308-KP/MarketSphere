
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle, ShoppingBag } from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'

function Checkout() {
  // Get shared cart data and actions.
  const { cart, removeFromCart } = useStore()

  // Track the theme selected in the navbar.
  const [isDark, setIsDark] = useState(
    () => localStorage.getItem('marketsphere-theme') === 'dark'
  )

  // Listen for theme changes from the navbar.
  useEffect(() => {
    const updateTheme = (event) => {
      setIsDark(
        event.detail?.isDark ??
        (localStorage.getItem('marketsphere-theme') === 'dark')
      )
    }

    window.addEventListener('marketsphere-theme-changed', updateTheme)

    // Read the current theme when Checkout opens.
    setIsDark(localStorage.getItem('marketsphere-theme') === 'dark')

    return () => {
      window.removeEventListener('marketsphere-theme-changed', updateTheme)
    }
  }, [])

  // Store customer shipping information.
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    pincode: ''
  })

  // Track payment, loading, errors and order confirmation.
  const [paymentMethod, setPaymentMethod] = useState('simulated_upi')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [orderNumber, setOrderNumber] = useState('')
  const [placedOrderTotal, setPlacedOrderTotal] = useState(0)

  // Calculate the cart subtotal for display only.
  const subtotal = cart.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  )

  const total = subtotal

  // Update shipping form fields.
  const handleChange = (event) => {
    const { name, value } = event.target

    setForm(current => ({
      ...current,
      [name]: value
    }))
  }

  // Send the order to the Flask backend.
  const handleSubmit = async (event) => {
    event.preventDefault()

    if (cart.length === 0) return

    setLoading(true)
    setError('')

    // Combine shipping details into one address.
    const shippingAddress = [
      form.fullName,
      form.phone,
      form.email,
      form.address,
      form.city,
      form.pincode
    ].join(', ')

    // Send product IDs and quantities, not frontend prices.
    const orderItems = cart.map(item => ({
      product_id: item.id,
      variant_id: item.variant_id ?? null,
      quantity: item.quantity
    }))

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/orders`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          items: orderItems,
          shipping_address: shippingAddress,
          payment_method: paymentMethod
        })
      })

      const data = await response.json()

      // Display backend validation or authentication errors.
      if (!response.ok) {
        throw new Error(data.message || 'Unable to place your order.')
      }

      // Save the server response before clearing the cart.
      setOrderNumber(data.order_number || data.order?.order_number || 'Confirmed')
      setPlacedOrderTotal(Number(data.total_amount ?? total))

      // Clear the cart only after successful backend confirmation.
      cart.forEach(item => removeFromCart(item.id))

      setOrderPlaced(true)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Reusable theme styles.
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
      ? 'border-gray-600 bg-[#202923] text-[#f5f3ed] placeholder:text-gray-500'
      : 'border-gray-300 bg-white text-gray-900 placeholder:text-gray-400'
  }`

  const cardClass = isDark
    ? 'border-gray-700 bg-[#202923]'
    : 'border-gray-200 bg-white'

  const dividerClass = isDark
    ? 'border-gray-700'
    : 'border-gray-200'

  // Show successful order confirmation.
  if (orderPlaced) {
    return (
      <main className={`mx-auto min-h-screen max-w-3xl px-6 py-20 text-center transition-colors duration-300 ${
        isDark ? 'bg-[#151a17] text-[#f5f3ed]' : 'bg-[#f8f7f3] text-gray-900'
      }`}>
        <CheckCircle className="mx-auto mb-5 text-green-500" size={64} />

        <h1 className={`font-display text-4xl ${headingClass}`}>
          Order Placed Successfully!
        </h1>

        <p className={`mt-4 ${descriptionClass}`}>
          Thank you for shopping with MarketSphere.
        </p>

        <p className={`mt-3 font-semibold ${headingClass}`}>
          Order Number: {orderNumber}
        </p>

        <p className={`mt-2 ${descriptionClass}`}>
          Order Total: ₹{placedOrderTotal.toLocaleString('en-IN')}
        </p>

        <Link to="/orders" className="primary-button mt-8 inline-flex">
          View My Orders
        </Link>
      </main>
    )
  }

  // Show an empty-cart message.
  if (cart.length === 0) {
    return (
      <main className={`mx-auto min-h-screen max-w-3xl px-6 py-20 text-center transition-colors duration-300 ${
        isDark ? 'bg-[#151a17] text-[#f5f3ed]' : 'bg-[#f8f7f3] text-gray-900'
      }`}>
        <ShoppingBag
          className={`mx-auto mb-5 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}
          size={60}
        />

        <h1 className={`font-display text-3xl ${headingClass}`}>
          Your cart is empty
        </h1>

        <p className={`mt-3 ${descriptionClass}`}>
          Add some products before proceeding to checkout.
        </p>

        <Link to="/shop" className="primary-button mt-6 inline-flex">
          Explore Products
        </Link>
      </main>
    )
  }

  return (
    <main className={`mx-auto min-h-screen max-w-[1200px] px-6 py-12 transition-colors duration-300 ${
      isDark
        ? 'bg-[#151a17] text-[#f5f3ed]'
        : 'bg-[#f8f7f3] text-[#171c19]'
    }`}>

      {/* Checkout page heading */}
      <div className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-amber-600">
          MarketSphere
        </p>

        <h1 className={`mt-2 font-display text-4xl ${headingClass}`}>
          Checkout
        </h1>

        <p className={`mt-3 ${descriptionClass}`}>
          Complete your shipping details to place your order.
        </p>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">

        {/* Shipping information form */}
        <section>
          <h2 className={`mb-6 text-2xl font-semibold ${headingClass}`}>
            Shipping Information
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className={`mb-2 block text-sm font-medium ${labelClass}`}>
                Full Name
              </label>

              <input
                type="text"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                required
                className={inputClass}
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className={`mb-2 block text-sm font-medium ${labelClass}`}>
                Email Address
              </label>

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                className={inputClass}
                placeholder="Enter your email"
              />
            </div>

            <div>
              <label className={`mb-2 block text-sm font-medium ${labelClass}`}>
                Phone Number
              </label>

              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                required
                pattern="[0-9]{10}"
                maxLength={10}
                className={inputClass}
                placeholder="10-digit mobile number"
              />
            </div>

            <div>
              <label className={`mb-2 block text-sm font-medium ${labelClass}`}>
                Delivery Address
              </label>

              <textarea
                name="address"
                value={form.address}
                onChange={handleChange}
                required
                rows={3}
                className={inputClass}
                placeholder="Enter your complete address"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={`mb-2 block text-sm font-medium ${labelClass}`}>
                  City
                </label>

                <input
                  type="text"
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  required
                  className={inputClass}
                  placeholder="Enter city"
                />
              </div>

              <div>
                <label className={`mb-2 block text-sm font-medium ${labelClass}`}>
                  Pincode
                </label>

                <input
                  type="text"
                  name="pincode"
                  value={form.pincode}
                  onChange={handleChange}
                  required
                  pattern="[0-9]{6}"
                  maxLength={6}
                  className={inputClass}
                  placeholder="6-digit pincode"
                />
              </div>
            </div>

            {/* Select a supported simulated payment method. */}
            <div>
              <label className={`mb-2 block text-sm font-medium ${labelClass}`}>
                Payment Method
              </label>

              <select
                value={paymentMethod}
                onChange={event => setPaymentMethod(event.target.value)}
                className={inputClass}
              >
                <option value="simulated_upi">Simulated UPI</option>
                <option value="simulated_card">Simulated Card</option>
                <option value="cash_on_delivery">Cash on Delivery</option>
              </select>
            </div>

            {/* Show errors returned by the backend. */}
            {error && (
              <p className={`rounded-lg border p-3 text-sm ${
                isDark
                  ? 'border-red-900 bg-red-950/40 text-red-300'
                  : 'border-red-100 bg-red-50 text-red-700'
              }`}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="primary-button w-full justify-center disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Processing Order...' : 'Place Order'}
            </button>

            <p className={`text-xs ${descriptionClass}`}>
              Demo checkout: no actual payment will be collected.
            </p>
          </form>
        </section>

        {/* Order summary */}
        <aside className={`h-fit rounded-xl border p-6 ${cardClass}`}>
          <h2 className={`mb-6 text-2xl font-semibold ${headingClass}`}>
            Order Summary
          </h2>

          <div className="space-y-5">
            {cart.map(item => (
              <div key={item.id} className="flex gap-4">
                <img
                  src={item.image}
                  alt={item.name}
                  className={`h-20 w-20 rounded-lg object-cover ${
                    isDark ? 'bg-[#303b33]' : 'bg-gray-100'
                  }`}
                />

                <div className="flex-1">
                  <h3 className={`font-medium ${headingClass}`}>
                    {item.name}
                  </h3>

                  <p className={`mt-1 text-sm ${descriptionClass}`}>
                    Quantity: {item.quantity}
                  </p>

                  <p className={`mt-1 font-semibold ${headingClass}`}>
                    ₹{(Number(item.price) * item.quantity).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className={`my-6 border-t ${dividerClass}`} />

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className={descriptionClass}>Subtotal</span>
              <span className={headingClass}>
                ₹{subtotal.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="flex justify-between">
              <span className={descriptionClass}>Shipping</span>
              <span className={headingClass}>Free</span>
            </div>
          </div>

          <div className={`my-5 border-t ${dividerClass}`} />

          <div className="flex justify-between text-lg font-bold">
            <span className={headingClass}>Total</span>
            <span className={isDark ? 'text-[#a9c9b5]' : 'text-[#28584b]'}>
              ₹{total.toLocaleString('en-IN')}
            </span>
          </div>

          <p className={`mt-5 text-xs ${descriptionClass}`}>
            Payments are simulated for this assessment.
          </p>
        </aside>
      </div>
    </main>
  )
}

export default Checkout
