
import {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react'

// Create one shared context for cart, wishlist and authentication.
const StoreContext = createContext()

// Get a unique user ID from the authenticated user.
function getUserId(user) {
  const id = user?.id ?? user?.user_id
  return id != null ? String(id) : null
}

// Read data saved for a particular user.
function getSavedData(key) {
  try {
    const saved = localStorage.getItem(key)
    const parsedData = saved ? JSON.parse(saved) : []

    if (!Array.isArray(parsedData)) return []

    return parsedData
  } catch (error) {
    console.error(`Could not read ${key}:`, error)
    return []
  }
}

export function StoreProvider({ children }) {
  // Store cart and wishlist for the currently authenticated user.
  const [cart, setCart] = useState([])
  const [wishlist, setWishlist] = useState([])

  // Authentication state.
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)
  const [activeUserId, setActiveUserId] = useState(null)

  // Track which user's saved data has been loaded.
  const [loadedUserId, setLoadedUserId] = useState(null)

  // Shared feedback message.
  const [storeMessage, setStoreMessage] = useState('')

  // Create separate storage keys for each user.
  const cartStorageKey = activeUserId
    ? `marketsphere-cart-${activeUserId}`
    : null

  const wishlistStorageKey = activeUserId
    ? `marketsphere-wishlist-${activeUserId}`
    : null

  // Verify the current login session.
  useEffect(() => {
    let isMounted = true

    const checkLogin = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/me`,
          {
            method: 'GET',
            credentials: 'include'
          }
        )

        if (!response.ok) {
          if (isMounted) {
            setIsLoggedIn(false)
            setActiveUserId(null)
          }
          return
        }

        const data = await response.json()
        const user = data.user || data

        const loggedIn = Boolean(
          user && getUserId(user) && user.role
        )

        if (isMounted) {
          setIsLoggedIn(loggedIn)
          setActiveUserId(loggedIn ? getUserId(user) : null)
        }
      } catch (error) {
        console.error('Authentication check failed:', error)

        if (isMounted) {
          setIsLoggedIn(false)
          setActiveUserId(null)
        }
      } finally {
        if (isMounted) {
          setAuthChecked(true)
        }
      }
    }

    // Handle login and logout events from the application.
    const handleAuthChange = (event) => {
      const user = event.detail?.user || null
      const userId = getUserId(user)

      setIsLoggedIn(Boolean(userId))
      setActiveUserId(userId)
      setStoreMessage('')
    }

    window.addEventListener(
      'marketsphere-auth-changed',
      handleAuthChange
    )

    checkLogin()

    return () => {
      isMounted = false

      window.removeEventListener(
        'marketsphere-auth-changed',
        handleAuthChange
      )
    }
  }, [])

  // Load the cart and wishlist belonging to the active user.
  useEffect(() => {
    if (!activeUserId) {
      setCart([])
      setWishlist([])
      setLoadedUserId(null)
      return
    }

    const userCart = getSavedData(
      `marketsphere-cart-${activeUserId}`
    )

    const userWishlist = getSavedData(
      `marketsphere-wishlist-${activeUserId}`
    )

    setCart(userCart)
    setWishlist(userWishlist)
    setLoadedUserId(activeUserId)
  }, [activeUserId])

  // Save cart changes only after the correct user's data is loaded.
  useEffect(() => {
    if (!cartStorageKey || loadedUserId !== activeUserId) return

    localStorage.setItem(
      cartStorageKey,
      JSON.stringify(cart)
    )
  }, [cart, cartStorageKey, activeUserId, loadedUserId])

  // Save wishlist changes only after the correct user's data is loaded.
  useEffect(() => {
    if (!wishlistStorageKey || loadedUserId !== activeUserId) return

    localStorage.setItem(
      wishlistStorageKey,
      JSON.stringify(wishlist)
    )
  }, [wishlist, wishlistStorageKey, activeUserId, loadedUserId])

  // Check login before shopping actions.
  const checkShoppingAccess = () => {
    if (!authChecked) {
      setStoreMessage('Please wait while we verify your login.')
      return false
    }

    if (!isLoggedIn || !activeUserId) {
      setStoreMessage(
        'Please login or register to continue shopping.'
      )
      return false
    }

    setStoreMessage('')
    return true
  }

  // Add a product to the current user's cart.
  const addToCart = (product, requestedQuantity = 1) => {
    if (!checkShoppingAccess()) return false

    if (!product || product.id == null) return false

    const amount = Number(requestedQuantity)

    if (!Number.isInteger(amount) || amount < 1) {
      setStoreMessage('Please select a valid quantity.')
      return false
    }

    // Prevent adding the same product more than once.
    if (
      cart.some(item => String(item.id) === String(product.id))
    ) {
      setStoreMessage('This product is already in your cart.')
      return 'already-added'
    }

    // Add the product with the selected quantity.
    setCart(currentCart => {
      const alreadyExists = currentCart.some(
        item => String(item.id) === String(product.id)
      )

      if (alreadyExists) return currentCart

      return [
        ...currentCart,
        {
          ...product,
          quantity: amount
        }
      ]
    })

    setStoreMessage('')
    return true
  }

  // Update quantity manually from the Cart page.
  const updateCartQuantity = (productId, quantity) => {
    const amount = Number(quantity)

    if (!Number.isInteger(amount) || amount < 1) return

    setCart(currentCart =>
      currentCart.map(item =>
        String(item.id) === String(productId)
          ? { ...item, quantity: amount }
          : item
      )
    )
  }

  // Remove a product from the current user's cart.
  const removeFromCart = (productId) => {
    setCart(currentCart =>
      currentCart.filter(
        item => String(item.id) !== String(productId)
      )
    )
  }

  // Add or remove a product from the current user's wishlist.
  const toggleWishlist = (product) => {
    if (!checkShoppingAccess()) return false
    if (!product || product.id == null) return false

    setWishlist(currentWishlist => {
      const alreadySaved = currentWishlist.some(
        item => String(item.id) === String(product.id)
      )

      return alreadySaved
        ? currentWishlist.filter(
            item => String(item.id) !== String(product.id)
          )
        : [...currentWishlist, product]
    })

    return true
  }

  // Check whether a product is in the current user's wishlist.
  const isWishlisted = (productId) => {
    return wishlist.some(
      item => String(item.id) === String(productId)
    )
  }

  // Calculate the total number of items in the current user's cart.
  const cartCount = cart.reduce(
    (total, item) => total + Number(item.quantity || 1),
    0
  )

  return (
    <StoreContext.Provider
      value={{
        cart,
        wishlist,
        cartCount,
        isLoggedIn,
        authChecked,
        storeMessage,
        setStoreMessage,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        toggleWishlist,
        isWishlisted
      }}
    >
      {children}
    </StoreContext.Provider>
  )
}

// Custom hook to access shared store data.
export function useStore() {
  return useContext(StoreContext)
}
