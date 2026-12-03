
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Package,
  ShoppingBag,
  Truck,
  CheckCircle,
  Clock,
  ArrowRight
} from 'lucide-react'

function Orders() {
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

    // Read the current theme when the page opens.
    setIsDark(localStorage.getItem('marketsphere-theme') === 'dark')

    return () => {
      window.removeEventListener('marketsphere-theme-changed', updateTheme)
    }
  }, [])

  // Store orders received from the Flask backend.
  const [orders, setOrders] = useState([])

  // Track loading, errors and selected filter.
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeFilter, setActiveFilter] = useState('All')

  // Convert backend status values into display labels.
  const formatStatus = (status) => {
    return status.charAt(0).toUpperCase() + status.slice(1)
  }

  // Format the order date.
  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    })
  }

  // Fetch actual order history from Flask.
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/orders`, {
          method: 'GET',
          credentials: 'include'
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load orders.')
        }

        setOrders(data.orders || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchOrders()
  }, [])

  // Filter orders using their actual backend status.
  const filteredOrders = activeFilter === 'All'
    ? orders
    : orders.filter(
        order => formatStatus(order.status) === activeFilter
      )

  // Count orders that are still in progress.
  const inProgressCount = orders.filter(order =>
    ['pending', 'confirmed', 'processing', 'shipped'].includes(order.status)
  ).length

  // Count delivered orders.
  const deliveredCount = orders.filter(
    order => order.status === 'delivered'
  ).length

  // Return the appropriate icon for each order status.
  const getStatusIcon = (status) => {
    switch (status) {
      case 'delivered':
        return <CheckCircle size={16} />
      case 'shipped':
        return <Truck size={16} />
      case 'processing':
      case 'pending':
      case 'confirmed':
        return <Clock size={16} />
      default:
        return <Package size={16} />
    }
  }

  // Return a matching status style for both themes.
  const getStatusStyle = (status) => {
    switch (status) {
      case 'delivered':
        return isDark
          ? 'bg-green-900/40 text-green-300'
          : 'bg-green-100 text-green-700'
      case 'shipped':
        return isDark
          ? 'bg-blue-900/40 text-blue-300'
          : 'bg-blue-100 text-blue-700'
      case 'processing':
      case 'pending':
      case 'confirmed':
        return isDark
          ? 'bg-amber-900/40 text-amber-300'
          : 'bg-amber-100 text-amber-700'
      case 'cancelled':
        return isDark
          ? 'bg-red-900/40 text-red-300'
          : 'bg-red-100 text-red-700'
      default:
        return isDark
          ? 'bg-gray-700 text-gray-300'
          : 'bg-gray-100 text-gray-700'
    }
  }

  // Reusable theme styles.
  const cardClass = isDark
    ? 'border-gray-700 bg-[#202923]'
    : 'border-gray-200 bg-white'

  const headingClass = isDark
    ? 'text-[#f5f3ed]'
    : 'text-[#171c19]'

  const descriptionClass = isDark
    ? 'text-gray-400'
    : 'text-gray-500'

  return (
    <main className={`min-h-screen px-6 py-12 transition-colors duration-300 ${
      isDark
        ? 'bg-[#151a17] text-[#f5f3ed]'
        : 'bg-[#f8f7f3] text-[#171c19]'
    }`}>
      <div className="mx-auto max-w-6xl">

        {/* Page heading */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-[#96703b]">
            Your Account
          </p>

          <h1 className={`text-3xl font-semibold ${headingClass}`}>
            My Orders
          </h1>

          <p className={`mt-2 ${descriptionClass}`}>
            Track and manage your marketplace purchases.
          </p>
        </div>

        {/* Order summary */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className={`rounded-xl border p-5 ${cardClass}`}>
            <Package className="mb-3 text-[#4d9276]" size={24} />
            <p className={`text-sm ${descriptionClass}`}>Total Orders</p>
            <h2 className={`mt-1 text-2xl font-semibold ${headingClass}`}>
              {orders.length}
            </h2>
          </div>

          <div className={`rounded-xl border p-5 ${cardClass}`}>
            <Truck className="mb-3 text-[#4d9276]" size={24} />
            <p className={`text-sm ${descriptionClass}`}>In Progress</p>
            <h2 className={`mt-1 text-2xl font-semibold ${headingClass}`}>
              {inProgressCount}
            </h2>
          </div>

          <div className={`rounded-xl border p-5 ${cardClass}`}>
            <CheckCircle className="mb-3 text-[#4d9276]" size={24} />
            <p className={`text-sm ${descriptionClass}`}>Delivered</p>
            <h2 className={`mt-1 text-2xl font-semibold ${headingClass}`}>
              {deliveredCount}
            </h2>
          </div>
        </div>

        {/* Order status filters */}
        <div className="mb-6 flex flex-wrap gap-3">
          {[
            'All',
            'Pending',
            'Confirmed',
            'Processing',
            'Shipped',
            'Delivered',
            'Cancelled'
          ].map(filter => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`rounded-full px-5 py-2 text-sm font-medium transition ${
                activeFilter === filter
                  ? 'bg-[#28584b] text-white'
                  : isDark
                    ? 'border border-gray-700 bg-[#202923] text-gray-300 hover:border-[#4d9276]'
                    : 'border border-gray-200 bg-white text-gray-600 hover:border-[#28584b]'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Loading message */}
        {loading && (
          <div className={`rounded-xl border p-10 text-center ${cardClass} ${descriptionClass}`}>
            Loading your orders...
          </div>
        )}

        {/* Backend error message */}
        {!loading && error && (
          <div className={`rounded-xl border p-6 text-center ${
            isDark
              ? 'border-red-900 bg-red-950/30 text-red-300'
              : 'border-red-100 bg-red-50 text-red-700'
          }`}>
            {error}

            <p className="mt-2 text-sm">
              Please log in as a buyer and try again.
            </p>

            <Link to="/login" className="mt-4 inline-block font-semibold underline">
              Go to Login
            </Link>
          </div>
        )}

        {/* Actual order cards */}
        {!loading && !error && (
          <div className="space-y-5">
            {filteredOrders.length > 0 ? (
              filteredOrders.map(order => (
                <article
                  key={order.id}
                  className={`rounded-2xl border p-5 md:p-6 ${cardClass}`}
                >

                  {/* Order header */}
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className={`text-xs ${descriptionClass}`}>
                        Order ID
                      </p>

                      <h2 className={`mt-1 font-semibold ${headingClass}`}>
                        {order.order_number}
                      </h2>

                      <p className={`mt-1 text-sm ${descriptionClass}`}>
                        Placed on {formatDate(order.created_at)}
                      </p>
                    </div>

                    <span className={`flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${getStatusStyle(order.status)}`}>
                      {getStatusIcon(order.status)}
                      {formatStatus(order.status)}
                    </span>
                  </div>

                  <div className={`border-t ${
                    isDark ? 'border-gray-700' : 'border-gray-100'
                  }`} />

                  {/* Products belonging to this order */}
                  <div className="space-y-4 py-5">
                    {order.items.map((item, index) => (
                      <div
                        key={`${item.product_id}-${item.variant_id ?? 'default'}-${index}`}
                        className="flex items-center gap-4"
                      >

                        {/* Show the actual product image from the backend. */}
                        <div className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl ${
                          isDark ? 'bg-[#303b33]' : 'bg-[#f2f3ef]'
                        }`}>
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.product_name}
                              className="h-full w-full object-cover"
                              loading="lazy"
                              onError={(event) => {
                                // Hide a broken image and show the fallback icon.
                                event.currentTarget.style.display = 'none'
                                event.currentTarget.nextElementSibling.style.display = 'flex'
                              }}
                            />
                          ) : null}

                          {/* Fallback icon when the product image is missing. */}
                          <div
                            className="h-full w-full items-center justify-center"
                            style={{ display: item.image ? 'none' : 'flex' }}
                          >
                            <Package
                              size={30}
                              className={isDark ? 'text-[#a9c9b5]' : 'text-[#28584b]'}
                            />
                          </div>
                        </div>

                        {/* Product information */}
                        <div className="min-w-0 flex-1">
                          <h3 className={`font-medium ${headingClass}`}>
                            {item.product_name}
                          </h3>

                          <p className={`mt-1 text-sm ${descriptionClass}`}>
                            Quantity: {item.quantity}
                          </p>

                          <p className={`mt-1 text-sm ${descriptionClass}`}>
                            Unit Price: ₹{Number(item.unit_price).toLocaleString('en-IN')}
                          </p>
                        </div>

                        {/* Product total */}
                        <p className={`font-semibold ${headingClass}`}>
                          ₹{Number(item.total_price).toLocaleString('en-IN')}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className={`border-t ${
                    isDark ? 'border-gray-700' : 'border-gray-100'
                  }`} />

                  {/* Order total and payment information */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-5">
                    <div>
                      <p className={`text-sm ${descriptionClass}`}>
                        Total Amount
                      </p>

                      <p className={`mt-1 text-xl font-semibold ${
                        isDark ? 'text-[#a9c9b5]' : 'text-[#28584b]'
                      }`}>
                        ₹{Number(order.total_amount).toLocaleString('en-IN')}
                      </p>

                      <p className={`mt-1 text-xs capitalize ${descriptionClass}`}>
                        Payment: {order.payment_method?.replaceAll('_', ' ')}
                        {' · '}
                        {order.payment_status}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => alert(
                        `Order: ${order.order_number}\n` +
                        `Status: ${formatStatus(order.status)}\n` +
                        `Address: ${order.shipping_address}`
                      )}
                      className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition ${
                        isDark
                          ? 'border-[#7ca88b] text-[#b8d5c2] hover:bg-[#34483d]'
                          : 'border-[#28584b] text-[#28584b] hover:bg-[#e8eee9]'
                      }`}
                    >
                      View Details
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className={`rounded-2xl border px-6 py-16 text-center ${cardClass}`}>
                <Package
                  className={`mx-auto mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}
                  size={42}
                />

                <h2 className={`text-lg font-semibold ${headingClass}`}>
                  No orders found
                </h2>

                <p className={`mt-2 text-sm ${descriptionClass}`}>
                  There are no orders in this category.
                </p>

                <Link
                  to="/shop"
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#28584b] px-5 py-3 text-sm font-medium text-white"
                >
                  Start Shopping
                  <ShoppingBag size={16} />
                </Link>
              </div>
            )}
          </div>
        )}

      </div>
    </main>
  )
}

export default Orders
