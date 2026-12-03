
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Package,
  CheckCircle,
  Clock,
  XCircle,
  AlertTriangle,
  Store,
  RefreshCw,
  ArrowRight,
  ShoppingBag
} from 'lucide-react'

function SellerDashboard() {
  // Store dashboard information and theme.
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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

  // Theme-based styles.
  const pageClass = isDark
    ? 'bg-[#151d18] text-[#f5f3ed]'
    : 'bg-[#f8f7f3] text-[#171c19]'

  const cardClass = isDark
    ? 'border-gray-700 bg-[#202923]'
    : 'border-[#e7e4dc] bg-white'

  const headingClass = isDark ? 'text-[#f5f3ed]' : 'text-[#171c19]'
  const descriptionClass = isDark ? 'text-gray-400' : 'text-[#777d76]'
  const mutedClass = isDark ? 'text-gray-500' : 'text-[#858b84]'

  const iconBoxClass = isDark
    ? 'bg-[#293b31] text-[#a6c9b1]'
    : 'bg-[#e8eee9] text-[#28584b]'

  const buttonClass = isDark
    ? 'border-gray-600 bg-[#202923] text-[#a6c9b1] hover:bg-[#293b31]'
    : 'border-[#e7e4dc] bg-white text-[#28584b] hover:border-[#28584b] hover:bg-[#eef3ef]'

  // Fetch seller dashboard data.
  const fetchDashboard = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(
      `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/seller/dashboard`,
        {
          method: 'GET',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load dashboard')
      }

      setDashboard(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Load dashboard when the component opens.
  useEffect(() => {
    fetchDashboard()
  }, [])

  // Display loading state.
  if (loading) {
    return (
      <div className={`flex min-h-screen items-center justify-center transition-colors ${pageClass}`}>
        <div className="text-center">
          <RefreshCw size={30} className="mx-auto animate-spin text-[#4d9276]" />
          <p className={`mt-4 text-sm ${descriptionClass}`}>
            Loading seller dashboard...
          </p>
        </div>
      </div>
    )
  }

  // Display API errors.
  if (error) {
    return (
      <div className={`min-h-screen p-6 transition-colors md:p-8 ${pageClass}`}>
        <div className={`mx-auto max-w-7xl rounded-2xl border p-8 shadow-sm ${cardClass}`}>
          <p className="font-medium text-red-500">{error}</p>

          <button
            onClick={fetchDashboard}
            className="mt-5 flex items-center gap-2 rounded-lg bg-[#28584b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1e4439]"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    )
  }

  const seller = dashboard.seller
  const stats = dashboard.statistics

  // Dashboard statistic cards.
  const cards = [
    {
      title: 'Total Products',
      value: stats.total_products,
      icon: Package
    },
    {
      title: 'Approved Products',
      value: stats.approved_products,
      icon: CheckCircle
    },
    {
      title: 'Pending Approval',
      value: stats.pending_products,
      icon: Clock
    },
    {
      title: 'Rejected Products',
      value: stats.rejected_products,
      icon: XCircle
    },
    {
      title: 'Out of Stock',
      value: stats.out_of_stock_products,
      icon: AlertTriangle
    }
  ]

  // Calculate listing usage percentage.
  const listingPercentage = Math.min(
    100,
    (Number(stats.total_products) /
      Math.max(1, Number(seller.listing_limit))) * 100
  )

  return (
    <main className={`min-h-screen px-6 py-10 transition-colors duration-300 md:px-8 md:py-12 ${pageClass}`}>
      <div className="mx-auto max-w-7xl">

        {/* Dashboard heading */}
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#b18b54]">
              Seller Account
            </p>

            <h1 className={`font-display text-3xl font-semibold tracking-tight md:text-4xl ${headingClass}`}>
              Seller Dashboard
            </h1>

            <p className={`mt-3 text-sm md:text-base ${descriptionClass}`}>
              Manage your store and monitor your products.
            </p>
          </div>

          <button
            onClick={fetchDashboard}
            className={`flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition ${buttonClass}`}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* Store information */}
        <section className={`mb-10 rounded-2xl border p-6 shadow-sm transition-colors md:p-8 ${cardClass}`}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${iconBoxClass}`}>
              <Store size={32} />
            </div>

            <div className="flex-1">
              <h2 className={`text-2xl font-semibold ${headingClass}`}>
                {seller.store_name}
              </h2>

              <p className={`mt-2 text-sm leading-6 ${descriptionClass}`}>
                {seller.description || 'No store description available'}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <span className={`rounded-full px-4 py-2 text-sm font-semibold ${iconBoxClass}`}>
                  {seller.plan_name} Plan
                </span>

                <span className={`rounded-full px-4 py-2 text-sm font-medium ${
                  isDark
                    ? 'bg-[#29332d] text-gray-300'
                    : 'bg-[#f5f3ed] text-[#686e67]'
                }`}>
                  {stats.total_products} / {seller.listing_limit} Listings Used
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Product statistics heading */}
        <div className="mb-5">
          <h2 className={`text-xl font-semibold ${headingClass}`}>
            Product Overview
          </h2>

          <p className={`mt-1 text-sm ${mutedClass}`}>
            Monitor the performance and approval status of your products.
          </p>
        </div>

        {/* Product statistics cards */}
        <section className="mb-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon

            return (
              <div
                key={card.title}
                className={`group rounded-2xl border p-6 transition duration-300 hover:-translate-y-1 hover:border-[#4d9276] hover:shadow-lg ${cardClass}`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm font-medium ${descriptionClass}`}>
                      {card.title}
                    </p>

                    <p className={`mt-3 text-3xl font-semibold ${headingClass}`}>
                      {Number(card.value) || 0}
                    </p>
                  </div>

                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl transition group-hover:bg-[#28584b] group-hover:text-white ${iconBoxClass}`}>
                    <Icon size={25} />
                  </div>
                </div>
              </div>
            )
          })}
        </section>

        {/* Listing limit information */}
        <section className={`mb-10 rounded-2xl border p-6 shadow-sm transition-colors md:p-8 ${cardClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className={`text-lg font-semibold ${headingClass}`}>
                Listing Usage
              </h2>

              <p className={`mt-2 text-sm ${descriptionClass}`}>
                Your current seller plan allows {seller.listing_limit} products.
              </p>
            </div>

            <p className="font-semibold text-[#4d9276]">
              {stats.total_products} / {seller.listing_limit}
            </p>
          </div>

          {/* Listing usage progress bar */}
          <div className={`mt-5 h-3 overflow-hidden rounded-full ${isDark ? 'bg-gray-700' : 'bg-[#e8eee9]'}`}>
            <div
              className="h-full rounded-full bg-[#4d9276] transition-all duration-500"
              style={{
                width: `${listingPercentage}%`
              }}
            />
          </div>

          <p className={`mt-3 text-xs ${mutedClass}`}>
            {listingPercentage.toFixed(0)}% of your product listing limit used
          </p>
        </section>

        {/* Seller quick actions */}
        <section>
          <h2 className={`mb-5 text-xl font-semibold ${headingClass}`}>
            Manage Your Store
          </h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Link
              to="/seller-products"
              className={`group flex items-center justify-between rounded-2xl border p-6 transition duration-300 hover:-translate-y-1 hover:border-[#4d9276] hover:shadow-md ${cardClass}`}
            >
              <div className="flex items-center gap-4">
                <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconBoxClass}`}>
                  <Package size={24} />
                </span>

                <div>
                  <h3 className={`font-semibold ${headingClass}`}>
                    My Products
                  </h3>

                  <p className={`mt-1 text-sm ${mutedClass}`}>
                    Add and manage your product listings.
                  </p>
                </div>
              </div>

              <ArrowRight size={20} className="text-[#4d9276] transition group-hover:translate-x-1" />
            </Link>

            <Link
              to="/seller-orders"
              className={`group flex items-center justify-between rounded-2xl border p-6 transition duration-300 hover:-translate-y-1 hover:border-[#4d9276] hover:shadow-md ${cardClass}`}
            >
              <div className="flex items-center gap-4">
                <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconBoxClass}`}>
                  <ShoppingBag size={24} />
                </span>

                <div>
                  <h3 className={`font-semibold ${headingClass}`}>
                    Customer Orders
                  </h3>

                  <p className={`mt-1 text-sm ${mutedClass}`}>
                    View orders placed for your products.
                  </p>
                </div>
              </div>

              <ArrowRight size={20} className="text-[#4d9276] transition group-hover:translate-x-1" />
            </Link>
          </div>
        </section>

      </div>
    </main>
  )
}

export default SellerDashboard
