
import { useEffect, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  Search,
  Heart,
  ShoppingCart,
  UserRound,
  ChevronDown,
  Menu,
  X,
  LayoutDashboard,
  Package,
  LogOut,
  Store,
  Moon,
  Sun
} from 'lucide-react'

import { useStore } from '../context/StoreContext.jsx'

// Main navigation links.
const navItems = [
  { label: 'Home', path: '/' },
  { label: 'Shop', path: '/shop' },
  { label: 'Collections', path: '/#marketplace' },
  { label: 'About', path: '/#about' }
]

function MarketplaceNavbar() {
  // Control mobile navigation and account dropdown.
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  // Track authentication information.
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [userRole, setUserRole] = useState('')
  const [authChecked, setAuthChecked] = useState(false)

  // Search and theme state.
  const [searchText, setSearchText] = useState('')
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('marketsphere-theme') === 'dark'
  })

  const navigate = useNavigate()
  const location = useLocation()

  // Get live cart and wishlist information from shared context.
  const { cart, wishlist } = useStore()

  // Calculate the total quantity of products in the cart.
  const cartCount = cart.reduce(
    (total, item) => total + Number(item.quantity || 1),
    0
  )

  // Calculate the number of saved wishlist products.
  const wishlistCount = wishlist.length

  // Show the cart only to logged-in buyers.
  const showCart =
    authChecked && isLoggedIn && userRole === 'buyer'

  // Apply the theme globally and notify other components.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    document.body.classList.toggle('dark', isDark)

    localStorage.setItem('marketsphere-theme', isDark ? 'dark' : 'light')

    window.dispatchEvent(
      new CustomEvent('marketsphere-theme-changed', {
        detail: { isDark }
      })
    )
  }, [isDark])

  // Check the current login session and listen for authentication changes.
  useEffect(() => {
    let isMounted = true

    const updateAuthState = (user) => {
      if (!isMounted) return

      setIsLoggedIn(Boolean(user))
      setUserRole(String(user?.role || '').toLowerCase())
      setAuthChecked(true)
    }

    const checkLogin = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/me`, {
          credentials: 'include'
        })

        if (!response.ok) {
          updateAuthState(null)
          return
        }

        const data = await response.json()
        updateAuthState(data.user || data)
      } catch (error) {
        console.error('Authentication check failed:', error)
        updateAuthState(null)
      }
    }

    // Listen for login and logout events.
    const handleAuthChange = (event) => {
      updateAuthState(event.detail?.user || null)
    }

    window.addEventListener('marketsphere-auth-changed', handleAuthChange)

    checkLogin()

    return () => {
      isMounted = false
      window.removeEventListener('marketsphere-auth-changed', handleAuthChange)
    }
  }, [])

  // Select the correct dashboard according to the user's role.
  const dashboardPath =
    userRole === 'seller'
      ? '/seller-dashboard'
      : userRole === 'admin'
        ? '/admin-dashboard'
        : '/dashboard'

  // Search products and navigate to the Shop page.
  const handleSearch = (event) => {
    event.preventDefault()

    const search = searchText.trim()

    if (search) {
      navigate(`/shop?search=${encodeURIComponent(search)}`)
      closeAccountMenus()
    }
  }

  // Toggle the application's dark/light theme.
  const toggleTheme = () => {
    setIsDark(previous => !previous)
  }

  // Log out and immediately update the navigation.
  const handleLogout = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error('Logout failed')
      }

      setIsLoggedIn(false)
      setUserRole('')
      setProfileOpen(false)
      setMobileOpen(false)

      window.dispatchEvent(
        new CustomEvent('marketsphere-auth-changed', {
          detail: { user: null }
        })
      )

      navigate('/login')
    } catch (error) {
      alert(error.message || 'Unable to log out. Please try again.')
    }
  }

  // Close account and mobile menus after navigation.
  const closeAccountMenus = () => {
    setProfileOpen(false)
    setMobileOpen(false)
  }

  // Navigate to the THE MARKETPLACE section on the homepage.
  const handleCollectionsClick = (event) => {
    event.preventDefault()

    closeAccountMenus()

    // If already on the homepage, scroll directly to the section.
    if (location.pathname === '/') {
      const marketplaceSection = document.getElementById('marketplace')

      if (marketplaceSection) {
        marketplaceSection.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        })
      } else {
        navigate('/#marketplace')
      }

      return
    }

    // If on another page, navigate to the homepage with the section hash.
    navigate('/#marketplace')
  }

  // Handle navigation links consistently on desktop and mobile.
  const handleNavigationClick = (item, event) => {
    if (item.label === 'Collections') {
      handleCollectionsClick(event)
      return
    }

    closeAccountMenus()
  }

  return (
    <>
      {/* Sticky marketplace navigation bar */}
      <header className="ms-site-header sticky top-0 z-50 w-full border-b backdrop-blur-md">
        <div className="mx-auto flex min-h-[76px] max-w-[1600px] items-center justify-between gap-5 px-5 sm:px-8 lg:px-12">

          {/* MarketSphere logo */}
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2"
            onClick={closeAccountMenus}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e8eee9] text-[#28584b]">
              <Store size={23} strokeWidth={1.5} />
            </span>

            <span className="ms-brand-name font-display text-[25px] font-semibold tracking-[-1.2px] sm:text-[28px]">
              Market<span className="ms-brand-accent">Sphere</span>
            </span>
          </Link>

          {/* Desktop navigation links */}
          <nav className="hidden items-center gap-7 xl:flex">
            {navItems.map((item) => (
              <Link
                key={item.label}
                to={item.path}
                onClick={(event) => handleNavigationClick(item, event)}
                className="text-[13px] font-medium text-[#343832] transition-colors hover:text-[#96703b]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Desktop search and action icons */}
          <div className="hidden items-center gap-5 lg:flex">

            {/* Product search */}
            <form
              onSubmit={handleSearch}
              className="flex h-[44px] w-[220px] items-center gap-3 rounded-full border border-[#e2ddd4] bg-[#f0ede8] px-4 transition-all focus-within:border-[#96703b] xl:w-[245px]"
            >
              <Search size={17} className="shrink-0 text-[#77736c]" />

              <input
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search products"
                aria-label="Search products"
                className="w-full bg-transparent text-[12px] text-[#292923] outline-none placeholder:text-[#99938a]"
              />
            </form>

            {/* Wishlist icon with live product count */}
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

            {/* Shopping cart is visible only to logged-in buyers */}
            {showCart && (
              <Link
                to="/cart"
                className="relative text-[#55534d] transition-colors hover:text-[#96703b]"
                aria-label={`Shopping cart, ${cartCount} items`}
              >
                <ShoppingCart size={22} strokeWidth={1.7} />

                {cartCount > 0 && (
                  <span className="absolute -right-2 -top-2 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#28584b] px-1 text-[10px] text-white">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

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

                      {/* Seller-specific account links */}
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

            {/* Desktop theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="text-[#55534d] transition-colors hover:text-[#96703b]"
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDark ? 'Light mode' : 'Dark mode'}
            >
              {isDark ? (
                <Sun size={22} strokeWidth={1.7} />
              ) : (
                <Moon size={22} strokeWidth={1.7} />
              )}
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
              onSubmit={handleSearch}
              className="mb-5 flex h-11 items-center gap-3 rounded-full border border-[#e2ddd4] bg-[#f0ede8] px-4"
            >
              <Search size={17} className="text-[#77736c]" />

              <input
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search products"
                aria-label="Search products"
                className="w-full bg-transparent text-sm text-[#292923] outline-none"
              />
            </form>

            {/* Mobile page links */}
            <nav className="flex flex-col gap-4">
              {navItems.map((item) => (
                <Link
                  key={item.label}
                  to={item.path}
                  onClick={(event) => handleNavigationClick(item, event)}
                  className="text-sm font-medium text-[#343832]"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="my-5 border-t border-[#e7e2d9]" />

            {/* Mobile shopping actions */}
            <div className="flex flex-col gap-4">
              <Link
                to="/wishlist"
                onClick={closeAccountMenus}
                className="flex items-center gap-3 text-sm text-[#343832]"
              >
                <Heart size={19} />
                Wishlist ({wishlistCount})
              </Link>

              {/* Mobile cart is visible only to logged-in buyers */}
              {showCart && (
                <Link
                  to="/cart"
                  onClick={closeAccountMenus}
                  className="flex items-center gap-3 text-sm text-[#343832]"
                >
                  <ShoppingCart size={19} />
                  Shopping Cart ({cartCount})
                </Link>
              )}

              {/* Mobile theme toggle */}
              <button
                type="button"
                onClick={toggleTheme}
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
              className="mt-5 flex h-11 items-center justify-center bg-[#28584b] text-sm font-medium text-white transition-colors hover:bg-[#1e453a]"
            >
              Shop Now
            </Link>
          </div>
        )}
      </header>
    </>
  )
}

export default MarketplaceNavbar
