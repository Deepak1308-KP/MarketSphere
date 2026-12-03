
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  Heart,
  ShoppingCart,
  Check,
  X,
  RefreshCw
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useStore } from '../context/StoreContext.jsx'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const API_URL = `${BASE_URL}/api/products`

// Product-specific fallback images.
const productImages = {
  'smart watch pro':
    'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=600',

  'smart watch':
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600',

  'wireless bluetooth headphones pro':
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'
}

// Category fallback images.
const categoryImages = {
  electronics:
    'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600',

  'home & living':
    'https://images.unsplash.com/photo-1503602642458-232111445657?w=600',

  fashion:
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600',

  beauty:
    'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600',

  sports:
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600'
}

// Select a fallback image using the product name or category.
const getProductImage = (name, category) => {
  const normalizedName = String(name || '').trim().toLowerCase()
  const normalizedCategory = String(category || '').trim().toLowerCase()

  return (
    productImages[normalizedName] ||
    categoryImages[normalizedCategory] ||
    'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=600'
  )
}

// Convert Flask's relative image path into an absolute URL.
const getImageUrl = (imageUrl, name, category) => {
  if (imageUrl) {
    if (imageUrl.startsWith('http')) {
      return imageUrl
    }

    return `${BASE_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`
  }

  return getProductImage(name, category)
}

function Shop() {
  // Get shared cart, wishlist and authentication information.
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    cart,
    isLoggedIn,
    authChecked
  } = useStore()

  const [searchParams, setSearchParams] = useSearchParams()

  const [search, setSearch] = useState(
    searchParams.get('search') || ''
  )

  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('newest')

  // Store approved products fetched from Flask.
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')

  // Notification states.
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const notificationTimer = useRef(null)

  // Synchronize the search field with navbar searches.
  useEffect(() => {
    setSearch(searchParams.get('search') || '')
  }, [searchParams])

  // Fetch approved products from the backend.
  useEffect(() => {
    let isCurrentRequest = true

    const debounceTimer = setTimeout(async () => {
      setLoading(true)
      setFetchError('')

      try {
        const params = new URLSearchParams()

        if (search.trim()) {
          params.set('search', search.trim())
        }

        params.set('sort', sort)

        const response = await fetch(
          `${API_URL}?${params.toString()}`,
          {
            method: 'GET',
            credentials: 'include'
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(
            data.message || 'Unable to load products.'
          )
        }

        // Map the backend response to the frontend product format.
        const fetchedProducts = (data.products || []).map(product => {
          const productCategory = product.category_name || 'Other'

          // Use the primary image returned by Flask.
          const primaryImage =
            product.image_url ||
            product.images?.find(image => image.is_primary)?.image_url ||
            product.images?.[0]?.image_url

          return {
            id: Number(product.id),
            name: product.name,
            category: productCategory,
            price: Number(product.price || 0),
            oldPrice: Number(
              product.original_price || product.price || 0
            ),
            image: getImageUrl(
              primaryImage,
              product.name,
              productCategory
            ),
            images: (product.images || []).map(image => ({
              ...image,
              image_url: getImageUrl(
                image.image_url,
                product.name,
                productCategory
              )
            })),
            rating: null,
            stockQuantity: Number(product.stock_quantity || 0),
            description: product.description || '',
            slug: product.slug,
            sellerName: product.seller_name || '',
            isDemo: false
          }
        })

        if (isCurrentRequest) {
          // Only real, admin-approved products are displayed.
          setProducts(fetchedProducts)
        }
      } catch (error) {
        if (isCurrentRequest) {
          setFetchError(
            error.message || 'Unable to connect to the server.'
          )
          setProducts([])
        }
      } finally {
        if (isCurrentRequest) {
          setLoading(false)
        }
      }
    }, 350)

    return () => {
      isCurrentRequest = false
      clearTimeout(debounceTimer)
    }
  }, [search, sort])

  // Update the URL when the Shop search changes.
  const handleSearchChange = (value) => {
    setSearch(value)

    const nextParams = new URLSearchParams(searchParams)

    if (value.trim()) {
      nextParams.set('search', value)
    } else {
      nextParams.delete('search')
    }

    setSearchParams(nextParams, { replace: true })
  }

  // Show temporary notification messages.
  const showMessage = (text, type) => {
    setMessage(text)
    setMessageType(type)

    if (notificationTimer.current) {
      clearTimeout(notificationTimer.current)
    }

    notificationTimer.current = setTimeout(() => {
      setMessage('')
      setMessageType('')
      notificationTimer.current = null
    }, 3000)
  }

  // Clean up the notification timer.
  useEffect(() => {
    return () => {
      if (notificationTimer.current) {
        clearTimeout(notificationTimer.current)
      }
    }
  }, [])

  // Close notifications manually.
  const closeMessage = () => {
    setMessage('')
    setMessageType('')

    if (notificationTimer.current) {
      clearTimeout(notificationTimer.current)
      notificationTimer.current = null
    }
  }

  // Apply category and search filters.
  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    let result = products.filter(product => {
      const matchesCategory =
        category === 'All' ||
        product.category.trim().toLowerCase() ===
          category.trim().toLowerCase()

      const matchesSearch =
        !normalizedSearch ||
        product.name.toLowerCase().includes(normalizedSearch) ||
        product.category.toLowerCase().includes(normalizedSearch) ||
        product.description.toLowerCase().includes(normalizedSearch)

      return matchesCategory && matchesSearch
    })

    // Apply sorting.
    if (sort === 'name') {
      result = [...result].sort((a, b) =>
        a.name.localeCompare(b.name)
      )
    } else if (sort === 'price_low') {
      result = [...result].sort((a, b) => a.price - b.price)
    } else if (sort === 'price_high') {
      result = [...result].sort((a, b) => b.price - a.price)
    }

    return result
  }, [products, category, search, sort])

  // Add or remove a product from the wishlist.
  const handleWishlist = (product) => {
    if (!authChecked) {
      showMessage('Please wait while we verify your login.', 'error')
      return
    }

    if (!isLoggedIn) {
      showMessage(
        'Please login or register to add products to your wishlist.',
        'error'
      )
      return
    }

    const alreadySaved = isWishlisted(product.id)
    const success = toggleWishlist(product)

    if (!success) {
      showMessage(
        'Please login or register to use your wishlist.',
        'error'
      )
      return
    }

    showMessage(
      alreadySaved
        ? `${product.name} removed from wishlist.`
        : `${product.name} added to wishlist.`,
      'success'
    )
  }

  // Add a product to the cart.
  const handleAddToCart = (product) => {
    if (!authChecked) {
      showMessage('Please wait while we verify your login.', 'error')
      return
    }

    if (!isLoggedIn) {
      showMessage(
        'Please login or register to add products to your cart.',
        'error'
      )
      return
    }

    if (product.stockQuantity <= 0) {
      showMessage('This product is currently out of stock.', 'error')
      return
    }

    const result = addToCart(product)

    if (result === 'already-added') {
      showMessage('This product is already in your cart.', 'error')
      return
    }

    if (!result) {
      showMessage(
        'Please login or register to add products to your cart.',
        'error'
      )
      return
    }

    showMessage(`${product.name} added to your cart.`, 'success')
  }

  return (
    <main className="shop-page">

      {/* Notification messages */}
      {message && (
        <div
          role="alert"
          className={`shop-toast ${
            messageType === 'error'
              ? 'shop-toast-error'
              : 'shop-toast-success'
          }`}
        >
          <div className="shop-toast-content">
            <strong>
              {messageType === 'error' ? 'Notice' : 'Success'}
            </strong>

            <p>{message}</p>

            {messageType === 'error' &&
              authChecked &&
              !isLoggedIn && (
                <Link to="/login">Login / Register</Link>
              )}
          </div>

          <button
            type="button"
            onClick={closeMessage}
            aria-label="Close notification"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Shop heading */}
      <section className="shop-heading">
        <p className="shop-eyebrow">THE MARKETPLACE</p>
        <h1>Explore our collection</h1>
        <p>
          Discover thoughtful products from independent sellers.
        </p>
      </section>

      {/* Search and filter controls */}
      <section className="shop-toolbar">
        <div className="shop-search">
          <Search size={19} />

          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={event =>
              handleSearchChange(event.target.value)
            }
            aria-label="Search products"
          />

          {search && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              aria-label="Clear search"
            >
              <X size={17} />
            </button>
          )}
        </div>

        <select
          value={category}
          onChange={event => setCategory(event.target.value)}
          aria-label="Filter by category"
        >
          <option value="All">All categories</option>
          <option value="Electronics">Electronics</option>
          <option value="Home & Living">Home & Living</option>
          <option value="Fashion">Fashion</option>
          <option value="Beauty">Beauty</option>
          <option value="Sports">Sports</option>
        </select>

        <select
          value={sort}
          onChange={event => setSort(event.target.value)}
          aria-label="Sort products"
        >
          <option value="newest">Newest first</option>
          <option value="price_low">Price: Low to high</option>
          <option value="price_high">Price: High to low</option>
          <option value="name">Name: A to Z</option>
        </select>
      </section>

      {/* Product count and product cards */}
      <section className="shop-products-section">
        <div className="shop-results-heading">
          <h2>{search ? 'Search results' : 'All products'}</h2>

          <span>
            {loading
              ? 'Loading products...'
              : `${filteredProducts.length} products found`}
          </span>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="shop-loading">
            <RefreshCw
              size={25}
              className="shop-loading-icon"
            />
            <p>Finding products for you...</p>
          </div>
        )}

        {/* Backend error state */}
        {!loading && fetchError && (
          <div className="shop-empty">
            <h3>Unable to load products</h3>
            <p>{fetchError}</p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="shop-retry-button"
            >
              Try again
            </button>
          </div>
        )}

        {/* Approved product cards */}
        {!loading && !fetchError && filteredProducts.length > 0 && (
          <div className="shop-product-grid">
            {filteredProducts.map(product => {
              const saved = isWishlisted(product.id)

              const cartItem = cart.find(
                item => String(item.id) === String(product.id)
              )

              const isInCart = Boolean(cartItem)

              return (
                <article
                  className="shop-product-card"
                  key={product.id}
                >
                  {/* Product image */}
                  <div className="shop-product-image">
                    <Link to={`/product/${product.id}`}>
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        onError={event => {
                          event.currentTarget.onerror = null
                          event.currentTarget.src = getProductImage(
                            product.name,
                            product.category
                          )
                        }}
                      />
                    </Link>

                    {/* Wishlist button */}
                    <button
                      type="button"
                      className="shop-wishlist"
                      aria-label={
                        saved
                          ? 'Remove from wishlist'
                          : 'Add to wishlist'
                      }
                      aria-pressed={saved}
                      onClick={() => handleWishlist(product)}
                    >
                      <Heart
                        size={19}
                        fill={saved ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>

                  {/* Product information */}
                  <div className="shop-product-info">
                    <p className="shop-product-category">
                      {product.category}
                    </p>

                    <Link
                      to={`/product/${product.id}`}
                      className="shop-product-title-link"
                    >
                      <h3>{product.name}</h3>
                    </Link>

                    <p className="shop-product-rating">
                      {product.stockQuantity > 0
                        ? 'Available'
                        : 'Out of stock'}
                    </p>

                    {/* Product prices */}
                    <div className="shop-product-price">
                      <strong>
                        ₹{product.price.toLocaleString('en-IN')}
                      </strong>

                      {product.oldPrice > product.price && (
                        <del>
                          ₹{product.oldPrice.toLocaleString('en-IN')}
                        </del>
                      )}
                    </div>

                    {/* Cart action */}
                    <button
                      type="button"
                      className="shop-add-cart"
                      onClick={() => handleAddToCart(product)}
                    >
                      {isInCart ? (
                        <>
                          <Check size={17} />
                          Already added
                        </>
                      ) : product.stockQuantity <= 0 ? (
                        'Out of stock'
                      ) : (
                        <>
                          <ShoppingCart size={17} />
                          Add to cart
                        </>
                      )}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {/* Empty product list */}
        {!loading &&
          !fetchError &&
          filteredProducts.length === 0 && (
            <div className="shop-empty">
              <Search size={30} />
              <h3>No products found</h3>

              <p>
                No approved products match your search or category.
              </p>

              <button
                type="button"
                onClick={() => {
                  handleSearchChange('')
                  setCategory('All')
                }}
                className="shop-retry-button"
              >
                Clear filters
              </button>
            </div>
          )}
      </section>
    </main>
  )
}

export default Shop
