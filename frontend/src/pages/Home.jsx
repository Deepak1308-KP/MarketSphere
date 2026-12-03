
import { useEffect, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  Armchair,
  Search,
  Heart,
  ShoppingCart,
  UserRound,
  ChevronDown,
  ArrowRight,
  Sparkles,
  Truck,
  ShieldCheck,
  Headphones,
  Award,
  Menu,
  X,
  ArrowUpRight,
  LayoutDashboard,
  Package,
  Store,
  LogOut,
  Moon,
  Sun
} from 'lucide-react'

import { useStore } from '../context/StoreContext.jsx'

// Shared navigation links.
const navItems = [
  { label: 'Home', path: '/' },
  { label: 'Shop', path: '/shop' },
  { label: 'Collections', path: '/#marketplace' },
  { label: 'About', path: '/about' }
]

function Home() {
  const navigate = useNavigate()
  const location = useLocation()

  // Get shared cart and wishlist information.
  const { cartCount, wishlist } = useStore()
  const wishlistCount = wishlist.length

  // Navigation and authentication states.
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [userRole, setUserRole] = useState('')
  const [authChecked, setAuthChecked] = useState(false)

  // Search, theme and notification states.
  const [searchText, setSearchText] = useState('')
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('marketsphere-theme') === 'dark'
  })
  const [notice, setNotice] = useState('')

  // Apply the selected theme.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    localStorage.setItem('marketsphere-theme', isDark ? 'dark' : 'light')
  }, [isDark])

  // Scroll to Marketplace whenever the URL hash changes.
  useEffect(() => {
    if (location.hash === '#marketplace') {
      const timer = setTimeout(() => {
        document.getElementById('marketplace')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        })
      }, 150)

      return () => clearTimeout(timer)
    }
  }, [location.pathname, location.hash])

  // Check login status and listen for authentication changes.
  useEffect(() => {
    const updateAuthState = (user) => {
      setIsLoggedIn(Boolean(user))
      setUserRole(String(user?.role || '').toLowerCase())
      setAuthChecked(true)
    }

    const checkLogin = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/me`, {
          credentials: 'include'
        })

        if (response.ok) {
          const data = await response.json()
          updateAuthState(data.user || data)
        } else {
          updateAuthState(null)
        }
      } catch (error) {
        console.error('Authentication check failed:', error)
        updateAuthState(null)
      }
    }

    const handleAuthChange = (event) => {
      updateAuthState(event.detail?.user || null)
    }

    window.addEventListener('marketsphere-auth-changed', handleAuthChange)

    checkLogin()

    return () => {
      window.removeEventListener('marketsphere-auth-changed', handleAuthChange)
    }
  }, [])

  // Select the dashboard based on the user's role.
  const dashboardPath =
    userRole === 'seller'
      ? '/seller-dashboard'
      : userRole === 'admin'
        ? '/admin-dashboard'
        : '/dashboard'

  // Search products from the navbar.
  const handleNavbarSearch = (event) => {
    event.preventDefault()

    const search = searchText.trim()

    if (search) {
      navigate(`/shop?search=${encodeURIComponent(search)}`)
      setMobileOpen(false)
    }
  }

  // Close dropdowns after navigation.
  const closeAccountMenus = () => {
    setProfileOpen(false)
    setMobileOpen(false)
  }

  // Navigate to the Marketplace section from any page.
  const goToMarketplace = (event) => {
    event.preventDefault()
    closeAccountMenus()
    navigate('/#marketplace')
  }

  // Log out the current user.
  const handleLogout = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error('Unable to log out. Please try again.')
      }

      setIsLoggedIn(false)
      setUserRole('')
      setProfileOpen(false)
      setMobileOpen(false)

      // Notify the rest of the application.
      window.dispatchEvent(
        new CustomEvent('marketsphere-auth-changed', {
          detail: { user: null }
        })
      )

      navigate('/login')
    } catch (error) {
      setNotice(error.message || 'Server connection failed. Please try again.')
    }
  }

  return (
    <main className="ms-home min-h-screen overflow-x-clip">

      {/* Sticky shared navigation header */}
      <header className="ms-site-header sticky top-0 z-50 w-full border-b backdrop-blur-md">
        <div className="mx-auto flex min-h-[76px] max-w-[1600px] items-center justify-between gap-5 px-5 sm:px-8 lg:px-12">

          {/* MarketSphere logo */}
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2"
            onClick={closeAccountMenus}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e8eee9] text-[#28584b]">
              <Store size={23} strokeWidth={1.6} />
            </span>

            <span className="ms-brand-name font-display text-[25px] font-semibold tracking-[-1.2px] sm:text-[28px]">
              Market<span className="ms-brand-accent">Sphere</span>
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-7 xl:flex">
            {navItems.map(item => (
              <Link
                key={item.label}
                to={item.path}
                onClick={
                  item.label === 'Collections'
                    ? goToMarketplace
                    : closeAccountMenus
                }
                className="text-[13px] font-medium text-[#343832] transition-colors hover:text-[#96703b]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Desktop search and actions */}
          <div className="hidden items-center gap-5 lg:flex">

            {/* Search bar */}
            <form
              onSubmit={handleNavbarSearch}
              className="flex h-[44px] w-[220px] items-center gap-3 rounded-full border border-[#e2ddd4] bg-[#f0ede8] px-4 transition-all focus-within:border-[#96703b] xl:w-[245px]"
            >
              <Search size={17} className="shrink-0 text-[#77736c]" />

              <input
                type="search"
                value={searchText}
                onChange={event => setSearchText(event.target.value)}
                placeholder="Search products"
                aria-label="Search products"
                className="w-full bg-transparent text-[12px] text-[#292923] outline-none placeholder:text-[#99938a]"
              />
            </form>

            {/* Wishlist */}
            <Link
              to="/wishlist"
              className="relative text-[#55534d] transition-colors hover:text-[#96703b]"
              aria-label={`Wishlist, ${wishlistCount} products`}
            >
              <Heart size={22} strokeWidth={1.7} />

              {wishlistCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#28584b] px-1 text-[10px] text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Cart */}
            <Link
              to="/cart"
              className="relative text-[#55534d] transition-colors hover:text-[#96703b]"
              aria-label={`Cart, ${cartCount} items`}
            >
              <ShoppingCart size={22} strokeWidth={1.7} />

              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#28584b] px-1 text-[10px] text-white">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Account dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen(previous => !previous)}
                className="text-[#55534d] transition-colors hover:text-[#96703b]"
                aria-label="My account"
                aria-expanded={profileOpen}
              >
                <UserRound size={22} strokeWidth={1.7} />
              </button>

              {profileOpen && authChecked && (
                <div className="absolute right-0 top-10 z-[60] w-56 rounded-xl border border-[#e8e4dc] bg-white p-2 shadow-xl">

                  {isLoggedIn ? (
                    <>
                      <Link
                        to="/profile"
                        onClick={closeAccountMenus}
                        className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#252b27] hover:bg-[#f3f5f1]"
                      >
                        <UserRound size={17} />
                        My Profile
                      </Link>

                      <Link
                        to={dashboardPath}
                        onClick={closeAccountMenus}
                        className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#252b27] hover:bg-[#f3f5f1]"
                      >
                        <LayoutDashboard size={17} />
                        My Dashboard
                      </Link>

                      {/* Seller-specific links */}
                      {userRole === 'seller' && (
                        <>
                          <Link
                            to="/seller-products"
                            onClick={closeAccountMenus}
                            className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#252b27] hover:bg-[#f3f5f1]"
                          >
                            <Store size={17} />
                            My Products
                          </Link>

                          <Link
                            to="/seller-orders"
                            onClick={closeAccountMenus}
                            className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#252b27] hover:bg-[#f3f5f1]"
                          >
                            <Package size={17} />
                            Customer Orders
                          </Link>
                        </>
                      )}

                      {/* Buyer order history */}
                      {userRole === 'buyer' && (
                        <Link
                          to="/orders"
                          onClick={closeAccountMenus}
                          className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#252b27] hover:bg-[#f3f5f1]"
                        >
                          <Package size={17} />
                          My Orders
                        </Link>
                      )}

                      <div className="my-1 border-t border-[#eeeae3]" />

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-red-600 hover:bg-red-50"
                      >
                        <LogOut size={17} />
                        Logout
                      </button>
                    </>
                  ) : (
                    <Link
                      to="/login"
                      onClick={closeAccountMenus}
                      className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#252b27] hover:bg-[#f3f5f1]"
                    >
                      <UserRound size={17} />
                      Login / Register
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={() => setIsDark(previous => !previous)}
              className="text-[#55534d] transition-colors hover:text-[#96703b]"
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDark ? 'Light mode' : 'Dark mode'}
            >
              {isDark ? <Sun size={22} /> : <Moon size={22} />}
            </button>
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            className="flex items-center justify-center text-[#343832] lg:hidden"
            onClick={() => setMobileOpen(previous => !previous)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={25} /> : <Menu size={25} />}
          </button>
        </div>

        {/* Mobile navigation menu */}
        {mobileOpen && (
          <div className="border-t border-[#e7e2d9] bg-[#f8f7f3] px-6 py-5 shadow-lg lg:hidden">

            {/* Mobile search */}
            <form
              onSubmit={handleNavbarSearch}
              className="mb-5 flex h-11 items-center gap-3 rounded-full border border-[#e2ddd4] bg-[#f0ede8] px-4"
            >
              <Search size={17} className="text-[#77736c]" />

              <input
                type="search"
                value={searchText}
                onChange={event => setSearchText(event.target.value)}
                placeholder="Search products"
                aria-label="Search products"
                className="w-full bg-transparent text-sm text-[#292923] outline-none"
              />
            </form>

            {/* Mobile page links */}
            <nav className="flex flex-col gap-4">
              {navItems.map(item => (
                <Link
                  key={item.label}
                  to={item.path}
                  onClick={
                    item.label === 'Collections'
                      ? goToMarketplace
                      : closeAccountMenus
                  }
                  className="text-sm font-medium text-[#343832]"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="my-5 border-t border-[#e7e2d9]" />

            {/* Mobile wishlist and cart */}
            <div className="flex flex-col gap-4">
              <Link
                to="/wishlist"
                onClick={closeAccountMenus}
                className="flex items-center gap-3 text-sm text-[#343832]"
              >
                <Heart size={19} />
                Wishlist ({wishlistCount})
              </Link>

              <Link
                to="/cart"
                onClick={closeAccountMenus}
                className="flex items-center gap-3 text-sm text-[#343832]"
              >
                <ShoppingCart size={19} />
                Shopping Cart ({cartCount})
              </Link>

              <button
                type="button"
                onClick={() => setIsDark(previous => !previous)}
                className="flex items-center gap-3 text-left text-sm text-[#343832]"
              >
                {isDark ? <Sun size={19} /> : <Moon size={19} />}
                {isDark ? 'Light Mode' : 'Dark Mode'}
              </button>
            </div>

            <div className="my-5 border-t border-[#e7e2d9]" />

            {/* Mobile account section */}
            <button
              type="button"
              onClick={() => setProfileOpen(previous => !previous)}
              className="flex w-full items-center justify-between py-2 text-sm text-[#343832]"
            >
              <span className="flex items-center gap-3">
                <UserRound size={19} />
                My Account
              </span>

              <ChevronDown
                size={18}
                className={`transition-transform ${profileOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {profileOpen && authChecked && (
              <div className="ml-8 mt-3 flex flex-col gap-4 text-sm">

                {isLoggedIn ? (
                  <>
                    <Link to="/profile" onClick={closeAccountMenus}>
                      My Profile
                    </Link>

                    <Link to={dashboardPath} onClick={closeAccountMenus}>
                      My Dashboard
                    </Link>

                    {userRole === 'seller' && (
                      <>
                        <Link to="/seller-products" onClick={closeAccountMenus}>
                          My Products
                        </Link>

                        <Link to="/seller-orders" onClick={closeAccountMenus}>
                          Customer Orders
                        </Link>
                      </>
                    )}

                    {userRole === 'buyer' && (
                      <Link to="/orders" onClick={closeAccountMenus}>
                        My Orders
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center gap-2 text-left text-red-600"
                    >
                      <LogOut size={17} />
                      Logout
                    </button>
                  </>
                ) : (
                  <Link to="/login" onClick={closeAccountMenus}>
                    Login / Register
                  </Link>
                )}
              </div>
            )}

            <Link
              to="/shop"
              onClick={closeAccountMenus}
              className="mt-5 flex h-11 items-center justify-center bg-[#28584b] text-sm font-medium text-white hover:bg-[#1e453a]"
            >
              Shop Now
            </Link>
          </div>
        )}
      </header>

      {/* Hero section */}
      <section className="hero-wrap">
        <div
          className="hero-photo"
          role="img"
          aria-label="Warm, contemporary living room with a sofa, timber furniture and greenery"
        />

        <div className="hero-wash" />

        <div className="hero-content mx-auto max-w-[1500px] px-6 lg:px-16">
          <div className="hero-copy">

            <div className="eyebrow">
              <Sparkles size={15} fill="currentColor" />
              Thoughtfully chosen. Better living.
            </div>

            <h1>
              Discover your<br />
              <em>world of</em> possibilities.
            </h1>

            <p className="hero-description">
              Explore exceptional finds from independent sellers, thoughtfully selected for everyday living and everything you love.
            </p>

            {/* Marketplace benefits */}
            <div className="benefits">
              <div>
                <span><Armchair size={23} /></span>
                <p>Curated<br />Collections</p>
              </div>

              <i />

              <div>
                <span><Truck size={23} /></span>
                <p>Fast &amp; Free<br />Delivery</p>
              </div>

              <i />

              <div>
                <span><ShieldCheck size={23} /></span>
                <p>Secure<br />Shopping</p>
              </div>
            </div>

            <Link to="/shop" className="primary-button hero-cta">
              Explore marketplace <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Search/logout notification */}
      {notice && (
        <div className="notice" role="status">
          {notice}
          <button onClick={() => setNotice('')} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Marketplace trust information */}
      <section
        className="trust-row mx-auto max-w-[1500px] px-6 lg:px-16"
        aria-label="Marketplace highlights"
      >
        <TrustItem icon={<Armchair />} number="Curated" label="Quality Finds" />
        <TrustItem icon={<Award />} number="Independent" label="Trusted Sellers" />
        <TrustItem icon={<ShieldCheck />} number="Secure" label="Every Purchase" />
        <TrustItem icon={<Headphones />} number="Here for you" label="Customer Support" />
      </section>

      {/* Marketplace category collections */}
      <section
        id="marketplace"
        className="below-fold mx-auto max-w-[1500px] scroll-mt-24 px-6 pb-24 pt-12 lg:px-16"
      >
        <div className="section-heading">
          <div>
            <span className="section-kicker">THE MARKETPLACE</span>
            <h2>Find something <em>you love.</em></h2>
          </div>

          <Link to="/shop">
            Explore all categories <ArrowUpRight size={17} />
          </Link>
        </div>

        {/* Category cards */}
        <div className="category-grid">
          {[
            [
              'Home & Living',
              'Spaces that feel like you',
              'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=85'
            ],
            [
              'Electronics',
              'Everyday, made smarter',
              'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=900&q=85'
            ],
            [
              'Fashion',
              'Your style, your story',
              'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85'
            ],
            [
              'Beauty & Wellness',
              'A little care goes a long way',
              'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85'
            ]
          ].map(([title, subtitle, img], i) => (
            <Link
              to="/shop"
              className="category-card"
              key={title}
            >
              <img src={img} alt={title} />

              <div className="category-overlay">
                <span>0{i + 1} / COLLECTION</span>
                <h3>{title}</h3>
                <p>{subtitle}</p>
              </div>

              <ArrowUpRight className="category-arrow" />
            </Link>
          ))}
        </div>
      </section>

      {/* Premium MarketSphere footer */}
      <footer className="ms-footer">
        <div className="ms-footer-main">

          {/* Brand, tagline and social links */}
          <div className="ms-footer-brand">
            <Link to="/" className="ms-footer-logo">
              Market<span>Sphere</span>
            </Link>

            <p className="ms-footer-kicker">
              A MARKETPLACE FOR BETTER LIVING
            </p>

            <h2>
              Discover better.<br />
              <em>Shop thoughtfully.</em>
            </h2>

            {/* FOLLOW appears directly below the brand tagline */}
            <div className="ms-footer-follow">
              <h3>FOLLOW</h3>

              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noreferrer"
              >
                Instagram <ArrowUpRight size={14} />
              </a>

              <a
                href="https://www.pinterest.com/"
                target="_blank"
                rel="noreferrer"
              >
                Pinterest <ArrowUpRight size={14} />
              </a>

              <a
                href="https://www.facebook.com/"
                target="_blank"
                rel="noreferrer"
              >
                Facebook <ArrowUpRight size={14} />
              </a>
            </div>
          </div>

          {/* Explore links */}
          <div className="ms-footer-column">
            <h3>EXPLORE</h3>
            <Link to="/">Home</Link>
            <Link to="/shop">Shop</Link>
            <a href="/#marketplace" onClick={goToMarketplace}>
              Collections
            </a>
            <Link to="/about">About</Link>
          </div>

          {/* Account links */}
          <div className="ms-footer-column">
            <h3>ACCOUNT</h3>
            <Link to="/profile">My Profile</Link>
            <Link to="/orders">My Orders</Link>
            <Link to="/wishlist">Wishlist</Link>
            <Link to="/cart">Shopping Cart</Link>
          </div>

          {/* Support links */}
          <div className="ms-footer-column">
            <h3>SUPPORT</h3>
            <Link to="/contact">Contact Us</Link>
            <Link to="/contact">Send Feedback</Link>
            <Link to="/contact">Report an Issue</Link>
          </div>

        </div>

        {/* Copyright bottom bar */}
        <div className="ms-footer-bottom">
          <span>© 2026 DEEPAK K P. ALL RIGHTS RESERVED.</span>
          <span>MADE WITH CARE FOR MARKETSPHERE.</span>
        </div>
      </footer>
    </main>
  )
}

// Reusable marketplace trust information component.
function TrustItem({ icon, number, label }) {
  return (
    <div className="trust-item">
      <span className="trust-icon">{icon}</span>

      <div>
        <strong>{number}</strong>
        <small>{label}</small>
      </div>
    </div>
  )
}

export default Home
