
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Package,
  IndianRupee,
  ShoppingBag,
  Heart,
  ArrowRight,
  Clock,
  ArrowUpRight
} from 'lucide-react'

function BuyerDashboard() {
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

    // Read the current theme when the dashboard opens.
    setIsDark(localStorage.getItem('marketsphere-theme') === 'dark')

    return () => {
      window.removeEventListener('marketsphere-theme-changed', updateTheme)
    }
  }, [])

  // Store order information retrieved from Flask.
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Fetch the buyer's orders from the backend.
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/orders`, {
          method: 'GET',
          credentials: 'include'
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load dashboard.')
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

  // Calculate dashboard statistics from the buyer's orders.
  const totalOrders = orders.length

  const totalSpent = orders
    .filter(order => order.payment_status === 'successful')
    .reduce((total, order) => total + Number(order.total_amount || 0), 0)

  const pendingOrders = orders.filter(
    order => ['pending', 'confirmed', 'processing'].includes(order.status)
  ).length

  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 4)

  // Format order amounts in Indian Rupees.
  const formatPrice = (amount) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount)

  // Format order dates.
  const formatDate = (date) =>
    new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })

  // Reusable dashboard statistic card.
  const StatCard = ({ title, value, icon: Icon, description }) => (
    <div className={`group rounded-2xl border p-6 transition duration-300 hover:-translate-y-1 hover:border-[#28584b]/40 hover:shadow-lg ${
      isDark
        ? 'border-gray-700 bg-[#202923]'
        : 'border-[#e7e4dc] bg-white'
    }`}>
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-sm font-medium ${
            isDark ? 'text-gray-400' : 'text-[#777d76]'
          }`}>
            {title}
          </p>

          <h3 className={`mt-3 text-2xl font-semibold ${
            isDark ? 'text-[#f5f3ed]' : 'text-[#171c19]'
          }`}>
            {value}
          </h3>

          <p className={`mt-2 text-xs ${
            isDark ? 'text-gray-400' : 'text-[#858b84]'
          }`}>
            {description}
          </p>
        </div>

        <div className={`flex h-12 w-12 items-center justify-center rounded-xl transition group-hover:bg-[#28584b] group-hover:text-white ${
          isDark
            ? 'bg-[#34483d] text-[#d4e7da]'
            : 'bg-[#e8eee9] text-[#28584b]'
        }`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  )

  // Reusable theme styles.
  const cardClass = isDark
    ? 'border-gray-700 bg-[#202923]'
    : 'border-[#e7e4dc] bg-white'

  const headingClass = isDark
    ? 'text-[#f5f3ed]'
    : 'text-[#171c19]'

  const descriptionClass = isDark
    ? 'text-gray-400'
    : 'text-[#626b63]'

  const quickActionClass = isDark
    ? 'border-gray-700 bg-[#202923] hover:border-[#28584b]'
    : 'border-[#e7e4dc] bg-white hover:border-[#28584b]'

  const quickActionTextClass = isDark
    ? 'text-[#f5f3ed]'
    : 'text-[#171c19]'

  return (
    <main className={`min-h-screen px-6 py-12 transition-colors duration-300 ${
      isDark
        ? 'bg-[#151a17] text-[#f5f3ed]'
        : 'bg-[#f8f7f3] text-[#171c19]'
    }`}>
      <div className="mx-auto max-w-6xl">

        {/* Dashboard heading */}
        <div className="mb-10">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#96703b]">
            Buyer Account
          </p>

          <h1 className={`font-display text-3xl font-semibold tracking-tight md:text-4xl ${headingClass}`}>
            My Dashboard
          </h1>

          <p className={`mt-3 text-sm md:text-base ${descriptionClass}`}>
            Track your purchases and manage your marketplace activity.
          </p>
        </div>

        {/* Loading state */}
        {loading && (
          <div className={`rounded-2xl border p-10 text-center ${cardClass} ${descriptionClass}`}>
            Loading your dashboard...
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div className={`rounded-2xl border p-5 ${
            isDark
              ? 'border-red-900 bg-red-950/30 text-red-300'
              : 'border-red-100 bg-red-50 text-red-700'
          }`}>
            {error}

            <p className="mt-3">
              <Link to="/login" className="font-semibold underline">
                Go to Login
              </Link>
            </p>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Statistics cards */}
            <section className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard
                title="Total Orders"
                value={totalOrders}
                icon={Package}
                description="All your placed orders"
              />

              <StatCard
                title="Total Spent"
                value={formatPrice(totalSpent)}
                icon={IndianRupee}
                description="Successfully paid orders"
              />

              <StatCard
                title="Active Orders"
                value={pendingOrders}
                icon={Clock}
                description="Orders being processed"
              />
            </section>

            {/* Quick action links */}
            <section className="mb-10 grid grid-cols-1 gap-5 sm:grid-cols-3">

              <Link
                to="/shop"
                className={`group flex items-center justify-between rounded-2xl border p-5 transition duration-300 hover:-translate-y-1 hover:shadow-md ${quickActionClass}`}
              >
                <div className="flex items-center gap-3">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    isDark
                      ? 'bg-[#34483d] text-[#d4e7da]'
                      : 'bg-[#e8eee9] text-[#28584b]'
                  }`}>
                    <ShoppingBag size={22} />
                  </span>

                  <span className={`font-medium ${quickActionTextClass}`}>
                    Explore Products
                  </span>
                </div>

                <ArrowRight size={18} className="text-gray-500 transition group-hover:translate-x-1 group-hover:text-[#96703b]" />
              </Link>

              <Link
                to="/wishlist"
                className={`group flex items-center justify-between rounded-2xl border p-5 transition duration-300 hover:-translate-y-1 hover:shadow-md ${quickActionClass}`}
              >
                <div className="flex items-center gap-3">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    isDark
                      ? 'bg-[#34483d] text-[#d4e7da]'
                      : 'bg-[#e8eee9] text-[#28584b]'
                  }`}>
                    <Heart size={22} />
                  </span>

                  <span className={`font-medium ${quickActionTextClass}`}>
                    My Wishlist
                  </span>
                </div>

                <ArrowRight size={18} className="text-gray-500 transition group-hover:translate-x-1 group-hover:text-[#96703b]" />
              </Link>

              <Link
                to="/cart"
                className={`group flex items-center justify-between rounded-2xl border p-5 transition duration-300 hover:-translate-y-1 hover:shadow-md ${quickActionClass}`}
              >
                <div className="flex items-center gap-3">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    isDark
                      ? 'bg-[#34483d] text-[#d4e7da]'
                      : 'bg-[#e8eee9] text-[#28584b]'
                  }`}>
                    <ShoppingBag size={22} />
                  </span>

                  <span className={`font-medium ${quickActionTextClass}`}>
                    My Cart
                  </span>
                </div>

                <ArrowRight size={18} className="text-gray-500 transition group-hover:translate-x-1 group-hover:text-[#96703b]" />
              </Link>
            </section>

            {/* Recent orders */}
            <section className={`rounded-2xl border p-6 md:p-8 ${cardClass}`}>
              <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className={`text-xl font-semibold ${headingClass}`}>
                    Recent Orders
                  </h2>

                  <p className={`mt-1 text-sm ${descriptionClass}`}>
                    Your latest marketplace purchases.
                  </p>
                </div>

                <Link
                  to="/orders"
                  className={`flex items-center gap-1 text-sm font-semibold transition hover:text-[#96703b] ${
                    isDark ? 'text-[#b8d5c2]' : 'text-[#28584b]'
                  }`}
                >
                  View All Orders
                  <ArrowUpRight size={16} />
                </Link>
              </div>

              {recentOrders.length === 0 ? (
                <div className="py-10 text-center">
                  <Package
                    size={38}
                    className={`mx-auto ${isDark ? 'text-gray-500' : 'text-[#a0a89f]'}`}
                  />

                  <p className={`mt-3 font-medium ${
                    isDark ? 'text-gray-300' : 'text-[#454F48]'
                  }`}>
                    No orders yet
                  </p>

                  <Link
                    to="/shop"
                    className={`mt-3 inline-block text-sm font-semibold hover:underline ${
                      isDark ? 'text-[#b8d5c2]' : 'text-[#28584b]'
                    }`}
                  >
                    Start Shopping
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentOrders.map(order => (
                    <div
                      key={order.id}
                      className={`flex flex-wrap items-center justify-between gap-4 border-b pb-4 last:border-0 last:pb-0 ${
                        isDark ? 'border-gray-700' : 'border-[#eeeae2]'
                      }`}
                    >
                      <div>
                        <p className={`font-semibold ${headingClass}`}>
                          {order.order_number}
                        </p>

                        <p className={`mt-1 text-sm ${descriptionClass}`}>
                          {formatDate(order.created_at)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className={`font-semibold ${headingClass}`}>
                          {formatPrice(Number(order.total_amount || 0))}
                        </p>

                        <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-medium capitalize ${
                          isDark
                            ? 'bg-[#34483d] text-[#d4e7da]'
                            : 'bg-[#e8eee9] text-[#28584b]'
                        }`}>
                          {order.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  )
}

export default BuyerDashboard
