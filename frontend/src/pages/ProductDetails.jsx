
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Heart,
  ShoppingCart,
  Truck,
  ShieldCheck,
  RotateCcw,
  Minus,
  Plus,
  ArrowLeft,
  RefreshCw
} from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const API_URL = `${BASE_URL}/api/products`

// Fallback images for products without uploaded images.
const categoryImages = {
  electronics:
    'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=900',

  'home & living':
    'https://images.unsplash.com/photo-1503602642458-232111445657?w=900',

  fashion:
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900',

  beauty:
    'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=900',

  sports:
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900'
}

// Convert backend image paths into browser-accessible URLs.
const getImageUrl = (imageUrl, category) => {
  if (imageUrl) {
    if (imageUrl.startsWith('http')) {
      return imageUrl
    }

    return `${BASE_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`
  }

  return (
    categoryImages[String(category || '').toLowerCase()] ||
    'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=900'
  )
}

function ProductDetails() {
  // Read the actual database product ID from the URL.
  const { id } = useParams()

  // Get shared cart and wishlist functions.
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    isLoggedIn,
    authChecked
  } = useStore()

  // Store the product fetched from Flask.
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Store quantity, selected image and feedback.
  const [quantity, setQuantity] = useState(1)
  const [selectedImage, setSelectedImage] = useState('')
  const [message, setMessage] = useState('')

  // Fetch the selected approved product.
  useEffect(() => {
    let isCurrentRequest = true

    const fetchProduct = async () => {
      setLoading(true)
      setError('')
      setProduct(null)
      setSelectedImage('')
      setQuantity(1)
      setMessage('')

      try {
        const response = await fetch(
          `${API_URL}/${encodeURIComponent(id)}`,
          {
            method: 'GET',
            credentials: 'include'
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(
            data.message || 'Unable to load product details.'
          )
        }

        const backendProduct = data.product

        if (!backendProduct) {
          throw new Error('Product not found.')
        }

        const category = backendProduct.category_name || 'Other'

        // Prepare the images returned by Flask.
        const images = (backendProduct.images || []).map(image => ({
          ...image,
          image_url: getImageUrl(image.image_url, category)
        }))

        // Use the primary image first.
        const primaryImage =
          images.find(image => image.is_primary)?.image_url ||
          images[0]?.image_url ||
          getImageUrl(backendProduct.image_url, category)

        // Convert the backend response into the frontend format.
        const formattedProduct = {
          id: Number(backendProduct.id),
          name: backendProduct.name,
          category,
          price: Number(backendProduct.price || 0),
          oldPrice: Number(
            backendProduct.original_price || backendProduct.price || 0
          ),
          stock: Number(backendProduct.stock_quantity || 0),
          description: backendProduct.description || '',
          sellerName: backendProduct.seller_name || '',
          images,
          image: primaryImage
        }

        if (isCurrentRequest) {
          setProduct(formattedProduct)
          setSelectedImage(primaryImage)
        }
      } catch (err) {
        if (isCurrentRequest) {
          setError(
            err.message || 'Unable to connect to the server.'
          )
        }
      } finally {
        if (isCurrentRequest) {
          setLoading(false)
        }
      }
    }

    fetchProduct()

    return () => {
      isCurrentRequest = false
    }
  }, [id])

  // Show loading while Flask returns the product.
  if (loading) {
    return (
      <main className="product-not-found">
        <RefreshCw size={28} className="shop-loading-icon" />
        <h2>Loading product details...</h2>
      </main>
    )
  }

  // Show an error if the product cannot be fetched.
  if (error || !product) {
    return (
      <main className="product-not-found">
        <h2>{error || 'Product not found'}</h2>
        <Link to="/shop">Return to Shop</Link>
      </main>
    )
  }

  // Check whether this product is in the wishlist.
  const saved = isWishlisted(product.id)

  // Calculate discount only when the original price is higher.
  const discount =
    product.oldPrice > product.price
      ? Math.round(
          (1 - product.price / product.oldPrice) * 100
        )
      : 0

  // Add the selected quantity to the cart.
  const handleAddToCart = () => {
    if (!authChecked) {
      setMessage('Please wait while we verify your login.')
      return
    }

    if (!isLoggedIn) {
      setMessage('Please login or register to add products to your cart.')
      return
    }

    if (product.stock <= 0) {
      setMessage('This product is currently out of stock.')
      return
    }

    if (quantity > product.stock) {
      setMessage('Selected quantity is not available.')
      return
    }

    const result = addToCart(product, quantity)

    if (result === 'already-added') {
      setMessage('This product is already in your cart.')
      return
    }

    if (!result) {
      setMessage('Unable to add product. Please login again.')
      return
    }

    setMessage(`${quantity} × ${product.name} added to your cart.`)
  }

  // Add or remove this product from the wishlist.
  const handleWishlist = () => {
    if (!authChecked) {
      setMessage('Please wait while we verify your login.')
      return
    }

    if (!isLoggedIn) {
      setMessage('Please login or register to use your wishlist.')
      return
    }

    const success = toggleWishlist(product)

    if (success === false) {
      setMessage('Unable to update your wishlist. Please try again.')
      return
    }

    setMessage(
      saved
        ? `${product.name} removed from wishlist.`
        : `${product.name} added to wishlist.`
    )
  }

  return (
    <main className="product-details-page">

      {/* Back navigation */}
      <Link to="/shop" className="product-back-link">
        <ArrowLeft size={18} />
        Back to Shop
      </Link>

      <div className="product-details-layout">

        {/* Product image gallery */}
        <section className="product-gallery">
          <img
            src={selectedImage || product.image}
            alt={product.name}
            onError={event => {
              event.currentTarget.onerror = null
              event.currentTarget.src = product.image
            }}
          />

          {/* Show thumbnails when multiple images exist. */}
          {product.images.length > 1 && (
            <div
              style={{
                display: 'flex',
                gap: '10px',
                flexWrap: 'wrap',
                marginTop: '15px'
              }}
            >
              {product.images.map((image, index) => (
                <button
                  type="button"
                  key={image.id || index}
                  onClick={() => setSelectedImage(image.image_url)}
                  aria-label={`View product image ${index + 1}`}
                  aria-pressed={selectedImage === image.image_url}
                  style={{
                    width: '75px',
                    height: '75px',
                    padding: '3px',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border:
                      selectedImage === image.image_url
                        ? '2px solid #28584b'
                        : '1px solid #ddd',
                    background: '#fff',
                    cursor: 'pointer'
                  }}
                >
                  <img
                    src={image.image_url}
                    alt={`${product.name} ${index + 1}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Product information */}
        <section className="product-information">
          <p className="product-category">
            {product.category}
          </p>

          <h1>{product.name}</h1>

          {product.sellerName && (
            <p className="product-seller-name">
              Sold by: {product.sellerName}
            </p>
          )}

          {/* Pricing */}
          <div className="product-detail-price">
            <strong>
              ₹{product.price.toLocaleString('en-IN')}
            </strong>

            {product.oldPrice > product.price && (
              <del>
                ₹{product.oldPrice.toLocaleString('en-IN')}
              </del>
            )}

            {discount > 0 && (
              <span>{discount}% OFF</span>
            )}
          </div>

          {/* Product description */}
          <p className="product-description">
            {product.description || 'No description available.'}
          </p>

          {/* Stock information */}
          <p className="product-stock">
            <span className="stock-dot" />

            {product.stock > 0
              ? `${product.stock} items available`
              : 'Out of stock'}
          </p>

          {/* Quantity selector */}
          <div className="quantity-section">
            <span>Quantity</span>

            <div className="quantity-control">
              <button
                type="button"
                onClick={() =>
                  setQuantity(current => Math.max(1, current - 1))
                }
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                <Minus size={16} />
              </button>

              <span>{quantity}</span>

              <button
                type="button"
                onClick={() =>
                  setQuantity(current =>
                    Math.min(product.stock, current + 1)
                  )
                }
                disabled={quantity >= product.stock}
                aria-label="Increase quantity"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          {/* Cart and wishlist actions */}
          <div className="product-actions">
            <button
              type="button"
              className="product-cart-button"
              onClick={handleAddToCart}
              disabled={product.stock === 0}
            >
              <ShoppingCart size={19} />
              Add to Cart
            </button>

            <button
              type="button"
              className={`product-save-button ${saved ? 'saved' : ''}`}
              onClick={handleWishlist}
              aria-label={
                saved ? 'Remove from wishlist' : 'Add to wishlist'
              }
              aria-pressed={saved}
            >
              <Heart
                size={20}
                fill={saved ? 'currentColor' : 'none'}
              />
            </button>
          </div>

          {/* Action feedback */}
          {message && (
            <p className="product-message" role="status">
              {message}
            </p>
          )}

          {/* Delivery and purchase benefits */}
          <div className="product-benefits">
            <div>
              <Truck size={21} />
              <span>Delivery information available at checkout</span>
            </div>

            <div>
              <ShieldCheck size={21} />
              <span>Secure checkout</span>
            </div>

            <div>
              <RotateCcw size={21} />
              <span>Check return policy at checkout</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

export default ProductDetails
