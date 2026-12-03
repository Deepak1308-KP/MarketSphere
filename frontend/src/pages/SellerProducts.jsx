
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus,
  Pencil,
  Package,
  RefreshCw,
  Search,
  X,
  Save,
  Boxes,
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle,
  ImagePlus,
  Upload,
  Trash2,
  Images,
  Eye,
  Star
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const MAX_IMAGES = 5
const MAX_IMAGE_SIZE = 5 * 1024 * 1024

// Available marketplace categories.
const categories = [
  { id: 1, name: 'Electronics' },
  { id: 2, name: 'Fashion' },
  { id: 3, name: 'Home & Living' },
  { id: 4, name: 'Beauty' },
  { id: 5, name: 'Sports' }
]

// Initial product form values.
const emptyForm = {
  name: '',
  description: '',
  category_id: '1',
  price: '',
  original_price: '',
  stock_quantity: ''
}

// Shared input styles.
const inputStyle = {
  width: '100%',
  padding: '11px 13px',
  border: '1px solid #e7e4dc',
  borderRadius: '9px',
  outline: 'none',
  fontSize: '14px',
  boxSizing: 'border-box',
  background: '#fff',
  color: '#171c19'
}

const labelStyle = {
  display: 'block',
  fontSize: '13px',
  fontWeight: '600',
  color: '#343b35',
  marginBottom: '7px'
}

// Build complete image URL from backend image path.
function getImageUrl(imageUrl) {
  if (!imageUrl) return ''

  if (
    imageUrl.startsWith('http://') ||
    imageUrl.startsWith('https://')
  ) {
    return imageUrl
  }

  return `${API_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`
}

// Return all images belonging to a product.
function getProductImages(product) {
  if (product?.images?.length) {
    return product.images
  }

  // Keep compatibility with older products.
  if (product?.image_url) {
    return [{
      id: 'primary',
      image_url: product.image_url,
      is_primary: true
    }]
  }

  return []
}

// Display product approval status.
function StatusBadge({ status }) {
  const styles = {
    approved: {
      background: '#e8eee9',
      color: '#28584b',
      icon: CheckCircle
    },
    pending: {
      background: '#fff2df',
      color: '#96703b',
      icon: Clock
    },
    rejected: {
      background: '#fcebea',
      color: '#b45345',
      icon: XCircle
    }
  }

  const current = styles[status] || styles.pending
  const Icon = current.icon

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '5px',
      padding: '6px 11px',
      borderRadius: '20px',
      fontSize: '12px',
      fontWeight: '600',
      textTransform: 'capitalize',
      background: current.background,
      color: current.color
    }}>
      <Icon size={13} />
      {status || 'Pending'}
    </span>
  )
}

// Reusable product thumbnail.
function ProductImage({ imageUrl, size = 48 }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [imageUrl])

  return (
    <div style={{
      width: size,
      height: size,
      minWidth: size,
      borderRadius: '9px',
      overflow: 'hidden',
      background: '#e8eee9',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#28584b'
    }}>
      {imageUrl && !failed ? (
        <img
          src={getImageUrl(imageUrl)}
          alt="Product"
          onError={() => setFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover'
          }}
        />
      ) : (
        <Package size={size * 0.45} />
      )}
    </div>
  )
}


// --------------------------------------------------
// MAIN SELLER PRODUCTS COMPONENT
// --------------------------------------------------

function SellerProducts() {

  // Read the saved marketplace theme.
  const [isDark, setIsDark] = useState(
    () => localStorage.getItem('marketsphere-theme') === 'dark'
  )

  // Listen for theme changes from the marketplace navbar.
  useEffect(() => {
    const handleThemeChange = event => {
      setIsDark(
        event.detail?.isDark ??
        (localStorage.getItem('marketsphere-theme') === 'dark')
      )
    }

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

  // Seller products and statistics.
  const [products, setProducts] = useState([])
  const [statistics, setStatistics] = useState({})
  const [seller, setSeller] = useState(null)

  // Loading and feedback states.
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Add/edit form states.
  const [showModal, setShowModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [form, setForm] = useState(emptyForm)

  // Multiple image upload states.
  const [selectedImages, setSelectedImages] = useState([])
  const [imagePreviews, setImagePreviews] = useState([])

  // Image gallery state.
  const [viewingProduct, setViewingProduct] = useState(null)

  // Search, filters and stock.
  const [stockValues, setStockValues] = useState({})
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')


  // --------------------------------------------------
  // SECTION 1: FETCH SELLER PRODUCTS
  // --------------------------------------------------

  const fetchProducts = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/api/products/seller/dashboard`,
        {
          method: 'GET',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to fetch products')
      }

      setProducts(data.products || [])
      setStatistics(data.statistics || {})
      setSeller(data.seller || null)

      const stockData = {}

      ;(data.products || []).forEach(product => {
        stockData[product.id] = product.stock_quantity
      })

      setStockValues(stockData)

    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])


  // --------------------------------------------------
  // SECTION 2: CLEAR SELECTED IMAGE PREVIEWS
  // --------------------------------------------------

  const clearImageSelection = () => {
    imagePreviews.forEach(preview => {
      URL.revokeObjectURL(preview.url)
    })

    setSelectedImages([])
    setImagePreviews([])
  }


  // --------------------------------------------------
  // SECTION 3: OPEN ADD PRODUCT FORM
  // --------------------------------------------------

  const openAddModal = () => {
    clearImageSelection()

    setEditingProduct(null)
    setForm(emptyForm)
    setError('')
    setSuccess('')
    setShowModal(true)
  }


  // --------------------------------------------------
  // SECTION 4: OPEN EDIT PRODUCT FORM
  // --------------------------------------------------

  const openEditModal = product => {
    clearImageSelection()

    setEditingProduct(product)

    setForm({
      name: product.name || '',
      description: product.description || '',
      category_id: String(product.category_id),
      price: String(product.price),
      original_price:
        product.original_price !== null
          ? String(product.original_price)
          : '',
      stock_quantity: String(product.stock_quantity)
    })

    setError('')
    setSuccess('')
    setShowModal(true)
  }


  // --------------------------------------------------
  // SECTION 5: UPDATE PRODUCT FORM FIELDS
  // --------------------------------------------------

  const handleFormChange = event => {
    const { name, value } = event.target

    setForm(previous => ({
      ...previous,
      [name]: value
    }))
  }


  // --------------------------------------------------
  // SECTION 6: SELECT MULTIPLE PRODUCT IMAGES
  // --------------------------------------------------

  const handleImageChange = event => {
    const files = Array.from(event.target.files || [])

    // Reset input so the same file can be selected again.
    event.target.value = ''

    if (!files.length) return

    setError('')

    const existingCount = editingProduct
      ? getProductImages(editingProduct).length
      : 0

    const availableSlots =
      MAX_IMAGES - existingCount - selectedImages.length

    if (files.length > availableSlots) {
      setError(
        `You can upload only ${availableSlots} more image(s). Maximum ${MAX_IMAGES} images per product.`
      )
      return
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ]

    for (const file of files) {
      if (!allowedTypes.includes(file.type)) {
        setError('Only JPG, JPEG, PNG and WEBP images are allowed')
        return
      }

      if (file.size > MAX_IMAGE_SIZE) {
        setError(`${file.name} exceeds the 5 MB image limit`)
        return
      }
    }

    // Create preview URLs for selected images.
    const newPreviews = files.map(file => ({
      name: file.name,
      url: URL.createObjectURL(file)
    }))

    setSelectedImages(previous => [
      ...previous,
      ...files
    ])

    setImagePreviews(previous => [
      ...previous,
      ...newPreviews
    ])
  }


  // --------------------------------------------------
  // SECTION 7: REMOVE A SELECTED IMAGE BEFORE UPLOAD
  // --------------------------------------------------

  const removeSelectedImage = index => {
    const preview = imagePreviews[index]

    if (preview?.url) {
      URL.revokeObjectURL(preview.url)
    }

    setSelectedImages(previous =>
      previous.filter((_, i) => i !== index)
    )

    setImagePreviews(previous =>
      previous.filter((_, i) => i !== index)
    )
  }


  // --------------------------------------------------
  // SECTION 8: ADD OR EDIT PRODUCT
  // --------------------------------------------------

  const handleSubmit = async event => {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (
      !form.name.trim() ||
      !form.category_id ||
      !form.price ||
      (!editingProduct && form.stock_quantity === '')
    ) {
      setError('Please complete all required fields')
      return
    }

    if (
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) <= 0
    ) {
      setError('Enter a valid product price')
      return
    }

    if (
      form.original_price !== '' &&
      (
        !Number.isFinite(Number(form.original_price)) ||
        Number(form.original_price) <= 0
      )
    ) {
      setError('Enter a valid original price')
      return
    }

    if (
      !editingProduct &&
      (
        !Number.isInteger(Number(form.stock_quantity)) ||
        Number(form.stock_quantity) < 0
      )
    ) {
      setError('Stock must be a non-negative whole number')
      return
    }

    // A new product must have at least one image.
    if (!editingProduct && selectedImages.length === 0) {
      setError('Please select at least one product image')
      return
    }

    setSaving(true)

    try {
      const payload = new FormData()

      payload.append('name', form.name.trim())
      payload.append('description', form.description)
      payload.append('category_id', form.category_id)
      payload.append('price', form.price)
      payload.append('original_price', form.original_price)

      if (!editingProduct) {
        payload.append('stock_quantity', form.stock_quantity)
      }

      // Backend expects the repeated "images" field.
      selectedImages.forEach(file => {
        payload.append('images', file)
      })

      let url = `${API_URL}/api/products`
      let method = 'POST'

      if (editingProduct) {
        url = `${API_URL}/api/products/seller/${editingProduct.id}`
        method = 'PATCH'
      }

      // Do not set Content-Type manually for FormData.
      const response = await fetch(url, {
        method,
        credentials: 'include',
        body: payload
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save product')
      }

      setSuccess(data.message || 'Product saved successfully')

      clearImageSelection()
      setShowModal(false)
      setForm(emptyForm)

      await fetchProducts()

    } catch (err) {
      setError(err.message || 'Unable to save product')
    } finally {
      setSaving(false)
    }
  }


  // --------------------------------------------------
  // SECTION 9: UPDATE PRODUCT STOCK
  // --------------------------------------------------

  const handleStockUpdate = async product => {
    const newStock = Number(stockValues[product.id])

    if (!Number.isInteger(newStock) || newStock < 0) {
      setError('Enter a valid non-negative stock quantity')
      return
    }

    setError('')
    setSuccess('')

    try {
      const response = await fetch(
        `${API_URL}/api/products/seller/${product.id}/stock`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            stock_quantity: newStock
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update stock')
      }

      setSuccess(data.message || 'Stock updated successfully')
      await fetchProducts()

    } catch (err) {
      setError(err.message || 'Unable to update stock')
    }
  }


  // --------------------------------------------------
  // SECTION 10: FILTER PRODUCTS
  // --------------------------------------------------

  const filteredProducts = products.filter(product => {
    const matchesSearch =
      product.name.toLowerCase().includes(search.toLowerCase())

    const matchesStatus =
      statusFilter === 'all' ||
      product.status === statusFilter

    return matchesSearch && matchesStatus
  })


  // --------------------------------------------------
  // SECTION 11: THEME COLORS
  // --------------------------------------------------

  const pageBackground = isDark ? '#141c17' : '#f8f7f3'
  const cardBackground = isDark ? '#202923' : '#ffffff'
  const headingColor = isDark ? '#f5f3ed' : '#171c19'
  const textColor = isDark ? '#c2cbc1' : '#777d76'
  const borderColor = isDark ? '#39463d' : '#e7e4dc'

  const themedPageStyle = {
    ...pageStyle,
    background: pageBackground,
    color: headingColor
  }

  const themedInputStyle = {
    ...inputStyle,
    background: isDark ? '#202923' : '#ffffff',
    color: headingColor,
    border: `1px solid ${borderColor}`
  }

  const themedLabelStyle = {
    ...labelStyle,
    color: isDark ? '#e1e7df' : '#343b35'
  }

  const themedModalStyle = {
    ...modalStyle,
    background: cardBackground,
    color: headingColor
  }

  const themedGalleryModalStyle = {
    ...galleryModalStyle,
    background: cardBackground,
    color: headingColor
  }


  // --------------------------------------------------
  // SECTION 12: LOADING SCREEN
  // --------------------------------------------------

  if (loading) {
    return (
      <div
        className={isDark ? 'seller-products-dark' : ''}
        style={themedPageStyle}
      >
        <div style={{
          ...centerStyle,
          color: textColor
        }}>
          <RefreshCw
            size={28}
            className="seller-spin"
            color="#4d9276"
          />
          <p>Loading your products...</p>
        </div>

        <style>{`
          .seller-spin {
            animation: sellerSpin 1s linear infinite;
          }

          @keyframes sellerSpin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    )
  }


  // --------------------------------------------------
  // SECTION 13: SELLER PRODUCT PAGE
  // --------------------------------------------------

  return (
    <div
      className={isDark ? 'seller-products-dark' : 'seller-products-light'}
      style={themedPageStyle}
    >

      {/* Page heading. */}
      <div style={headerStyle}>
        <div>
          <p style={eyebrowStyle}>SELLER CENTER</p>

          <h1 style={{
            ...headingStyle,
            color: headingColor
          }}>
            Product Management
          </h1>

          <p style={{
            ...subtitleStyle,
            color: textColor
          }}>
            Manage products, multiple images, prices and stock.
          </p>

          {seller && (
            <p style={{
              color: textColor,
              fontSize: '13px'
            }}>
              Store: <strong style={{ color: headingColor }}>
                {seller.store_name}
              </strong>
            </p>
          )}
        </div>

        <div style={headerActionsStyle}>
          <button
            type="button"
            onClick={fetchProducts}
            style={{
              ...secondaryButtonStyle,
              background: cardBackground,
              color: isDark ? '#b9d5c0' : '#28584b',
              borderColor
            }}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            onClick={openAddModal}
            style={primaryButtonStyle}
          >
            <Plus size={17} />
            Add Product
          </button>
        </div>
      </div>


      {/* Error and success messages. */}
      {error && (
        <div style={errorStyle}>
          <AlertCircle size={18} />
          {error}

          <button
            type="button"
            onClick={() => setError('')}
            style={messageCloseStyle}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div style={successStyle}>
          <CheckCircle size={18} />
          {success}

          <button
            type="button"
            onClick={() => setSuccess('')}
            style={messageCloseStyle}
          >
            <X size={16} />
          </button>
        </div>
      )}


      {/* Product statistics. */}
      <div style={statsGridStyle}>
        <StatCard
          title="Total Products"
          value={statistics.total_products || 0}
          icon={<Package size={21} />}
          isDark={isDark}
        />

        <StatCard
          title="Approved"
          value={statistics.approved_products || 0}
          icon={<CheckCircle size={21} />}
          isDark={isDark}
        />

        <StatCard
          title="Pending"
          value={statistics.pending_products || 0}
          icon={<Clock size={21} />}
          color="#96703b"
          isDark={isDark}
        />

        <StatCard
          title="Rejected"
          value={statistics.rejected_products || 0}
          icon={<XCircle size={21} />}
          color="#b45345"
          isDark={isDark}
        />

        <StatCard
          title="Out of Stock"
          value={statistics.out_of_stock || 0}
          icon={<Boxes size={21} />}
          color="#96703b"
          isDark={isDark}
        />
      </div>


      {/* Search and status filters. */}
      <div style={filterContainerStyle}>
        <div style={{
          ...searchBoxStyle,
          background: cardBackground,
          borderColor
        }}>
          <Search size={18} color={isDark ? '#aab7aa' : '#858b84'} />

          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={event => setSearch(event.target.value)}
            style={{
              ...searchInputStyle,
              background: cardBackground,
              color: headingColor
            }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={event => setStatusFilter(event.target.value)}
          style={{
            ...filterSelectStyle,
            background: cardBackground,
            color: headingColor,
            borderColor
          }}
        >
          <option value="all">All Status</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>


      {/* Seller product table. */}
      <div style={{
        ...tableContainerStyle,
        background: cardBackground,
        borderColor
      }}>
        <div style={{
          ...tableHeaderStyle,
          borderBottomColor: borderColor
        }}>
          <div>
            <h2 style={{
              ...tableTitleStyle,
              color: headingColor
            }}>
              Your Products
            </h2>

            <p style={tableSubtitleStyle}>
              {filteredProducts.length} products found
            </p>
          </div>

          <Link
            to="/seller-dashboard"
            style={dashboardLinkStyle}
          >
            Back to Dashboard
          </Link>
        </div>

        {filteredProducts.length === 0 ? (
          <div style={{
            ...emptyStyle,
            color: textColor
          }}>
            <Package size={40} color="#a9afa7" />

            <h3 style={{ color: headingColor }}>
              No products found
            </h3>

            <p>Add a product or change your search filters.</p>

            <button
              type="button"
              onClick={openAddModal}
              style={primaryButtonStyle}
            >
              <Plus size={16} />
              Add Your First Product
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={tableStyle}>
              <thead>
                <tr>
                  {[
                    'Product',
                    'Images',
                    'Category',
                    'Price',
                    'Stock',
                    'Status',
                    'Actions'
                  ].map(heading => (
                    <th
                      key={heading}
                      style={{
                        ...thStyle,
                        background: isDark ? '#26332a' : '#f8f7f3',
                        color: isDark ? '#c4cec3' : '#777d76'
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map(product => {
                  const productImages = getProductImages(product)
                  const imageCount =
                    product.image_count ?? productImages.length

                  return (
                    <tr key={product.id}>
                      <td style={{
                        ...tdStyle,
                        borderTopColor: borderColor,
                        color: textColor
                      }}>
                        <div style={productNameStyle}>
                          <ProductImage
                            imageUrl={product.image_url}
                          />

                          <div>
                            <strong style={{ color: headingColor }}>
                              {product.name}
                            </strong>

                            <p style={productIdStyle}>
                              Product #{product.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Display saved image count. */}
                      <td style={{
                        ...tdStyle,
                        borderTopColor: borderColor
                      }}>
                        <button
                          type="button"
                          onClick={() => setViewingProduct(product)}
                          style={{
                            ...imageCountButtonStyle,
                            background: isDark ? '#304438' : '#f3f7f3',
                            color: isDark ? '#c4dfca' : '#28584b',
                            borderColor: isDark ? '#526b58' : '#dce6de'
                          }}
                        >
                          <Images size={15} />
                          {imageCount} / {MAX_IMAGES}
                          <Eye size={14} />
                        </button>
                      </td>

                      <td style={{
                        ...tdStyle,
                        borderTopColor: borderColor,
                        color: textColor
                      }}>
                        {product.category_name}
                      </td>

                      <td style={{
                        ...tdStyle,
                        borderTopColor: borderColor,
                        color: headingColor
                      }}>
                        <strong>
                          ₹{Number(product.price).toLocaleString('en-IN')}
                        </strong>

                        {product.original_price && (
                          <p style={oldPriceStyle}>
                            ₹{Number(product.original_price).toLocaleString('en-IN')}
                          </p>
                        )}
                      </td>

                      <td style={{
                        ...tdStyle,
                        borderTopColor: borderColor
                      }}>
                        <div style={stockControlStyle}>
                          <input
                            type="number"
                            min="0"
                            value={stockValues[product.id] ?? ''}
                            onChange={event =>
                              setStockValues(previous => ({
                                ...previous,
                                [product.id]: event.target.value
                              }))
                            }
                            style={{
                              ...stockInputStyle,
                              background: isDark ? '#202923' : '#ffffff',
                              color: headingColor,
                              borderColor
                            }}
                          />

                          <button
                            type="button"
                            title="Save stock"
                            onClick={() => handleStockUpdate(product)}
                            style={{
                              ...stockSaveButtonStyle,
                              background: isDark ? '#304438' : '#e8eee9',
                              color: isDark ? '#c4dfca' : '#28584b'
                            }}
                          >
                            <Save size={15} />
                          </button>
                        </div>
                      </td>

                      <td style={{
                        ...tdStyle,
                        borderTopColor: borderColor
                      }}>
                        <StatusBadge status={product.status} />
                      </td>

                      <td style={{
                        ...tdStyle,
                        borderTopColor: borderColor
                      }}>
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          style={{
                            ...editButtonStyle,
                            background: isDark ? '#304438' : '#e8eee9',
                            color: isDark ? '#c4dfca' : '#28584b'
                          }}
                        >
                          <Pencil size={15} />
                          Edit
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>


      {/* ADD / EDIT PRODUCT MODAL. */}
      {showModal && (
        <div style={modalOverlayStyle}>
          <div style={themedModalStyle}>

            <div style={{
              ...modalHeaderStyle,
              borderBottom: `1px solid ${borderColor}`,
              paddingBottom: '15px'
            }}>
              <div>
                <h2 style={{
                  ...modalTitleStyle,
                  color: headingColor
                }}>
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h2>

                <p style={{
                  ...modalSubtitleStyle,
                  color: textColor
                }}>
                  Upload up to five images for your product.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  clearImageSelection()
                  setShowModal(false)
                }}
                style={{
                  ...modalCloseStyle,
                  background: isDark ? '#304438' : '#f8f7f3',
                  color: isDark ? '#d0e0d1' : '#28584b'
                }}
              >
                <X size={20} />
              </button>
            </div>


            <form onSubmit={handleSubmit}>
              <div style={formGridStyle}>

                {/* Existing product images during editing. */}
                {editingProduct && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={themedLabelStyle}>
                      Currently Saved Images
                    </label>

                    <div style={existingImagesGridStyle}>
                      {getProductImages(editingProduct).map((image, index) => (
                        <div
                          key={image.id || index}
                          style={existingImageItemStyle}
                        >
                          <img
                            src={getImageUrl(image.image_url)}
                            alt={`Saved product ${index + 1}`}
                            style={smallPreviewStyle}
                          />

                          {image.is_primary && (
                            <span style={{
                              ...primaryImageLabelStyle,
                              background: isDark ? '#304438' : '#e8eee9',
                              color: isDark ? '#c4dfca' : '#28584b'
                            }}>
                              <Star size={11} />
                              Primary
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}


                {/* Multiple image selection and preview. */}
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={themedLabelStyle}>
                    {editingProduct ? 'Add More Images' : 'Product Images *'}
                  </label>

                  <div style={{
                    ...imageUploadBoxStyle,
                    background: isDark ? '#26332a' : '#fafbf9',
                    borderColor: isDark ? '#526b58' : '#b9c8bd'
                  }}>

                    <div style={imageUploadHeadingStyle}>
                      <ImagePlus size={25} color="#4d9276" />

                      <div>
                        <strong style={{ color: headingColor }}>
                          Select product pictures
                        </strong>

                        <p style={{
                          ...imageHelpTextStyle,
                          color: textColor
                        }}>
                          JPG, PNG or WEBP · Maximum 5 MB each
                        </p>
                      </div>
                    </div>

                    <div style={{
                      ...imageLimitStyle,
                      background: isDark ? '#304438' : '#e8eee9',
                      color: isDark ? '#c4dfca' : '#28584b'
                    }}>
                      {editingProduct
                        ? getProductImages(editingProduct).length + selectedImages.length
                        : selectedImages.length}
                      {' / '}
                      {MAX_IMAGES} images selected or saved
                    </div>

                    {/* New image previews. */}
                    {imagePreviews.length > 0 && (
                      <div style={previewGridStyle}>
                        {imagePreviews.map((preview, index) => (
                          <div
                            key={`${preview.name}-${index}`}
                            style={previewItemStyle}
                          >
                            <img
                              src={preview.url}
                              alt={preview.name}
                              style={smallPreviewStyle}
                            />

                            <button
                              type="button"
                              onClick={() => removeSelectedImage(index)}
                              style={previewRemoveButtonStyle}
                              title="Remove this selected image"
                            >
                              <Trash2 size={13} />
                            </button>

                            <span style={{
                              ...previewFileNameStyle,
                              color: textColor
                            }}>
                              {preview.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Allow adding images until the five-image limit. */}
                    {(
                      editingProduct
                        ? getProductImages(editingProduct).length + selectedImages.length
                        : selectedImages.length
                    ) < MAX_IMAGES && (
                      <label style={{
                        ...uploadButtonStyle,
                        background: isDark ? '#304438' : '#e8eee9',
                        color: isDark ? '#c4dfca' : '#28584b'
                      }}>
                        <Upload size={16} />
                        Choose Images

                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          onChange={handleImageChange}
                          style={{ display: 'none' }}
                        />
                      </label>
                    )}

                    <p style={{
                      ...imageHelpTextStyle,
                      color: textColor
                    }}>
                      {editingProduct
                        ? 'New pictures will be added to your existing images.'
                        : 'You can select multiple pictures at once.'}
                    </p>
                  </div>
                </div>


                {/* Product name. */}
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={themedLabelStyle}>
                    Product Name *
                  </label>

                  <input
                    name="name"
                    value={form.name}
                    onChange={handleFormChange}
                    placeholder="Enter product name"
                    maxLength="200"
                    style={themedInputStyle}
                    required
                  />
                </div>


                {/* Product description. */}
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={themedLabelStyle}>
                    Description
                  </label>

                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleFormChange}
                    placeholder="Describe your product..."
                    rows="4"
                    style={{
                      ...themedInputStyle,
                      resize: 'vertical'
                    }}
                  />
                </div>


                {/* Category selection. */}
                <div>
                  <label style={themedLabelStyle}>
                    Category *
                  </label>

                  <select
                    name="category_id"
                    value={form.category_id}
                    onChange={handleFormChange}
                    style={themedInputStyle}
                    required
                  >
                    {categories.map(category => (
                      <option
                        key={category.id}
                        value={category.id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>


                {/* Selling price. */}
                <div>
                  <label style={themedLabelStyle}>
                    Selling Price (₹) *
                  </label>

                  <input
                    name="price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={handleFormChange}
                    placeholder="1499"
                    style={themedInputStyle}
                    required
                  />
                </div>


                {/* Original price. */}
                <div>
                  <label style={themedLabelStyle}>
                    Original Price (₹)
                  </label>

                  <input
                    name="original_price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.original_price}
                    onChange={handleFormChange}
                    placeholder="1999"
                    style={themedInputStyle}
                  />
                </div>


                {/* Stock quantity for new products. */}
                {!editingProduct && (
                  <div>
                    <label style={themedLabelStyle}>
                      Stock Quantity *
                    </label>

                    <input
                      name="stock_quantity"
                      type="number"
                      min="0"
                      step="1"
                      value={form.stock_quantity}
                      onChange={handleFormChange}
                      placeholder="25"
                      style={themedInputStyle}
                      required
                    />
                  </div>
                )}


                {editingProduct && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <p style={{
                      ...editNoticeStyle,
                      background: isDark ? '#3b3426' : '#fff7e9',
                      color: isDark ? '#e4c58d' : '#96703b'
                    }}>
                      <AlertCircle size={16} />

                      Adding images or editing product details sends the product back for admin approval. Existing images are retained. Stock can be updated separately.
                    </p>
                  </div>
                )}

              </div>


              {/* Form actions. */}
              <div style={{
                ...modalFooterStyle,
                borderTopColor: borderColor
              }}>
                <button
                  type="button"
                  onClick={() => {
                    clearImageSelection()
                    setShowModal(false)
                  }}
                  style={{
                    ...cancelButtonStyle,
                    background: cardBackground,
                    color: headingColor,
                    borderColor
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  style={primaryButtonStyle}
                  disabled={saving}
                >
                  {saving ? (
                    'Uploading...'
                  ) : (
                    <>
                      <Save size={16} />
                      {editingProduct ? 'Save Changes' : 'Create Product'}
                    </>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}


      {/* VIEW ALL SAVED PRODUCT IMAGES. */}
      {viewingProduct && (
        <div
          style={modalOverlayStyle}
          onClick={() => setViewingProduct(null)}
        >
          <div
            style={themedGalleryModalStyle}
            onClick={event => event.stopPropagation()}
          >
            <div style={modalHeaderStyle}>
              <div>
                <h2 style={{
                  ...modalTitleStyle,
                  color: headingColor
                }}>
                  Product Images
                </h2>

                <p style={{
                  ...modalSubtitleStyle,
                  color: textColor
                }}>
                  {viewingProduct.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                style={{
                  ...modalCloseStyle,
                  background: isDark ? '#304438' : '#f8f7f3',
                  color: isDark ? '#d0e0d1' : '#28584b'
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{
              ...imageLimitStyle,
              background: isDark ? '#304438' : '#e8eee9',
              color: isDark ? '#c4dfca' : '#28584b'
            }}>
              {getProductImages(viewingProduct).length} / {MAX_IMAGES} saved images
            </div>

            <div style={galleryGridStyle}>
              {getProductImages(viewingProduct).map((image, index) => (
                <div
                  key={image.id || index}
                  style={{
                    ...galleryImageItemStyle,
                    background: isDark ? '#26332a' : '#ffffff',
                    borderColor
                  }}
                >
                  <img
                    src={getImageUrl(image.image_url)}
                    alt={`${viewingProduct.name} image ${index + 1}`}
                    style={{
                      ...galleryImageStyle,
                      background: isDark ? '#202923' : '#f8f7f3'
                    }}
                  />

                  {image.is_primary && (
                    <span style={{
                      ...primaryImageLabelStyle,
                      background: isDark ? '#304438' : '#e8eee9',
                      color: isDark ? '#c4dfca' : '#28584b'
                    }}>
                      <Star size={11} />
                      Primary Image
                    </span>
                  )}

                  <p style={{
                    ...galleryImageNumberStyle,
                    color: textColor
                  }}>
                    Image {index + 1}
                  </p>
                </div>
              ))}
            </div>

            {getProductImages(viewingProduct).length === 0 && (
              <p style={{
                ...imageHelpTextStyle,
                color: textColor
              }}>
                No images have been uploaded for this product.
              </p>
            )}

            <div style={{
              ...modalFooterStyle,
              borderTopColor: borderColor
            }}>
              <button
                type="button"
                onClick={() => setViewingProduct(null)}
                style={primaryButtonStyle}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Small responsive and dark-theme adjustments. */}
      <style>{`
        .seller-products-dark input::placeholder,
        .seller-products-dark textarea::placeholder {
          color: #9eaa9e;
        }

        .seller-products-dark option {
          background: #202923;
          color: #f5f3ed;
        }

        .seller-products-dark button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .seller-products-dark input:focus,
        .seller-products-dark textarea:focus,
        .seller-products-dark select:focus {
          border-color: #70a88a !important;
          box-shadow: 0 0 0 2px rgba(77, 146, 118, 0.2);
        }

        @media (max-width: 600px) {
          .seller-products-dark,
          .seller-products-light {
            padding: 22px 4% !important;
          }
        }
      `}</style>

    </div>
  )
}


// --------------------------------------------------
// REUSABLE STATISTICS CARD
// --------------------------------------------------

function StatCard({
  title,
  value,
  icon,
  color = '#28584b',
  isDark
}) {
  return (
    <div style={{
      ...statCardStyle,
      background: isDark ? '#202923' : '#ffffff',
      borderColor: isDark ? '#39463d' : '#e7e4dc'
    }}>
      <div style={{
        ...statIconStyle,
        color: isDark ? '#c4dfca' : color,
        background: isDark ? '#304438' : '#e8eee9'
      }}>
        {icon}
      </div>

      <div>
        <p style={{
          ...statLabelStyle,
          color: isDark ? '#b7c1b7' : '#777d76'
        }}>
          {title}
        </p>

        <h2 style={{
          ...statValueStyle,
          color: isDark ? '#f5f3ed' : '#171c19'
        }}>
          {value}
        </h2>
      </div>
    </div>
  )
}


// --------------------------------------------------
// SHARED MARKETSPHERE PAGE STYLES
// --------------------------------------------------

const pageStyle = {
  minHeight: '100vh',
  background: '#f8f7f3',
  padding: '35px 5%',
  color: '#171c19',
  boxSizing: 'border-box'
}

const centerStyle = {
  minHeight: '60vh',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#777d76'
}

const headerStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '20px',
  marginBottom: '28px'
}

const eyebrowStyle = {
  fontSize: '11px',
  fontWeight: '700',
  letterSpacing: '2px',
  color: '#96703b',
  marginBottom: '9px'
}

const headingStyle = {
  fontSize: '30px',
  fontWeight: '650',
  letterSpacing: '-0.8px',
  margin: '0 0 8px'
}

const subtitleStyle = {
  fontSize: '14px',
  color: '#777d76',
  margin: 0
}

const headerActionsStyle = {
  display: 'flex',
  gap: '10px',
  flexWrap: 'wrap'
}

const primaryButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  padding: '11px 17px',
  border: '1px solid #28584b',
  borderRadius: '9px',
  background: '#28584b',
  color: '#fff',
  fontWeight: '600',
  fontSize: '13px',
  cursor: 'pointer'
}

const secondaryButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '8px',
  padding: '10px 15px',
  border: '1px solid #e7e4dc',
  borderRadius: '9px',
  background: '#fff',
  color: '#28584b',
  fontWeight: '600',
  fontSize: '13px',
  cursor: 'pointer'
}

const statsGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
  gap: '15px',
  marginBottom: '25px'
}

const statCardStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '14px',
  background: '#fff',
  border: '1px solid #e7e4dc',
  borderRadius: '14px',
  padding: '20px'
}

const statIconStyle = {
  width: '44px',
  height: '44px',
  flexShrink: 0,
  borderRadius: '11px',
  background: '#e8eee9',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
}

const statLabelStyle = {
  margin: '0 0 5px',
  fontSize: '12px',
  color: '#777d76'
}

const statValueStyle = {
  margin: 0,
  fontSize: '24px',
  fontWeight: '650',
  color: '#171c19'
}

const filterContainerStyle = {
  display: 'flex',
  gap: '12px',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  marginBottom: '18px'
}

const searchBoxStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  flex: '1',
  minWidth: '220px',
  maxWidth: '420px',
  padding: '0 13px',
  background: '#fff',
  border: '1px solid #e7e4dc',
  borderRadius: '9px'
}

const searchInputStyle = {
  flex: 1,
  padding: '11px 0',
  border: 'none',
  outline: 'none',
  fontSize: '13px',
  color: '#171c19'
}

const filterSelectStyle = {
  padding: '11px 15px',
  border: '1px solid #e7e4dc',
  borderRadius: '9px',
  background: '#fff',
  color: '#343b35',
  fontSize: '13px'
}

const tableContainerStyle = {
  background: '#fff',
  border: '1px solid #e7e4dc',
  borderRadius: '14px',
  overflow: 'hidden'
}

const tableHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '12px',
  padding: '21px',
  borderBottom: '1px solid #eeeae2'
}

const tableTitleStyle = {
  fontSize: '17px',
  fontWeight: '600',
  margin: '0 0 5px'
}

const tableSubtitleStyle = {
  fontSize: '12px',
  color: '#858b84',
  margin: 0
}

const dashboardLinkStyle = {
  color: '#4d9276',
  fontSize: '13px',
  fontWeight: '600',
  textDecoration: 'none'
}

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  textAlign: 'left',
  minWidth: '950px'
}

const thStyle = {
  padding: '15px',
  background: '#f8f7f3',
  color: '#777d76',
  fontSize: '12px',
  fontWeight: '600',
  whiteSpace: 'nowrap'
}

const tdStyle = {
  padding: '15px',
  borderTop: '1px solid #eeeae2',
  fontSize: '13px',
  color: '#555d55'
}

const productNameStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  minWidth: '200px'
}

const productIdStyle = {
  margin: '5px 0 0',
  fontSize: '11px',
  color: '#999f97'
}

const oldPriceStyle = {
  margin: '4px 0 0',
  fontSize: '11px',
  color: '#999f97',
  textDecoration: 'line-through'
}

const imageCountButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '8px 10px',
  border: '1px solid #dce6de',
  borderRadius: '8px',
  background: '#f3f7f3',
  color: '#28584b',
  fontSize: '12px',
  fontWeight: '600',
  cursor: 'pointer'
}

const stockControlStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '5px'
}

const stockInputStyle = {
  width: '65px',
  padding: '7px',
  border: '1px solid #e7e4dc',
  borderRadius: '7px',
  fontSize: '12px',
  color: '#171c19'
}

const stockSaveButtonStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '8px',
  background: '#e8eee9',
  color: '#28584b',
  border: 'none',
  borderRadius: '7px',
  cursor: 'pointer'
}

const editButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '8px 11px',
  background: '#e8eee9',
  color: '#28584b',
  border: 'none',
  borderRadius: '7px',
  fontSize: '12px',
  fontWeight: '600',
  cursor: 'pointer'
}

const emptyStyle = {
  padding: '55px 20px',
  textAlign: 'center',
  color: '#777d76',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '10px'
}

const errorStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  padding: '13px 15px',
  marginBottom: '18px',
  background: '#fcebea',
  color: '#b45345',
  borderRadius: '9px',
  fontSize: '13px'
}

const successStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  padding: '13px 15px',
  marginBottom: '18px',
  background: '#e8eee9',
  color: '#28584b',
  borderRadius: '9px',
  fontSize: '13px'
}

const messageCloseStyle = {
  marginLeft: 'auto',
  border: 'none',
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer'
}

const modalOverlayStyle = {
  position: 'fixed',
  inset: 0,
  zIndex: 1000,
  background: 'rgba(23, 28, 25, 0.65)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px'
}

const modalStyle = {
  width: '100%',
  maxWidth: '650px',
  maxHeight: '90vh',
  overflowY: 'auto',
  background: '#fff',
  borderRadius: '15px',
  padding: '25px',
  boxSizing: 'border-box'
}

const galleryModalStyle = {
  ...modalStyle,
  maxWidth: '760px'
}

const modalHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: '22px'
}

const modalTitleStyle = {
  fontSize: '21px',
  fontWeight: '650',
  color: '#171c19',
  margin: '0 0 7px'
}

const modalSubtitleStyle = {
  fontSize: '13px',
  color: '#777d76',
  margin: 0
}

const modalCloseStyle = {
  border: 'none',
  background: '#f8f7f3',
  color: '#28584b',
  borderRadius: '8px',
  padding: '7px',
  cursor: 'pointer'
}

const formGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: '18px'
}

const imageUploadBoxStyle = {
  padding: '16px',
  border: '1px dashed #b9c8bd',
  borderRadius: '12px',
  background: '#fafbf9',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: '14px'
}

const imageUploadHeadingStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  color: '#28584b',
  fontSize: '13px'
}

const imageLimitStyle = {
  fontSize: '12px',
  fontWeight: '600',
  color: '#28584b',
  background: '#e8eee9',
  padding: '8px 11px',
  borderRadius: '7px',
  alignSelf: 'flex-start'
}

const previewGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(105px, 1fr))',
  gap: '12px'
}

const existingImagesGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
  gap: '12px'
}

const previewItemStyle = {
  position: 'relative',
  minWidth: 0
}

const existingImageItemStyle = {
  position: 'relative',
  minWidth: 0
}

const smallPreviewStyle = {
  width: '100%',
  height: '100px',
  objectFit: 'cover',
  borderRadius: '9px',
  background: '#f1f1ed'
}

const previewRemoveButtonStyle = {
  position: 'absolute',
  top: '5px',
  right: '5px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '27px',
  height: '27px',
  border: 'none',
  borderRadius: '50%',
  background: '#fff',
  color: '#b45345',
  cursor: 'pointer'
}

const previewFileNameStyle = {
  display: 'block',
  marginTop: '5px',
  fontSize: '10px',
  color: '#777d76',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
}

const primaryImageLabelStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  marginTop: '5px',
  padding: '4px 7px',
  borderRadius: '6px',
  background: '#e8eee9',
  color: '#28584b',
  fontSize: '10px',
  fontWeight: '600'
}

const uploadButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  alignSelf: 'center',
  gap: '8px',
  padding: '10px 15px',
  borderRadius: '8px',
  background: '#e8eee9',
  color: '#28584b',
  fontSize: '13px',
  fontWeight: '600',
  cursor: 'pointer'
}

const imageHelpTextStyle = {
  margin: 0,
  color: '#858b84',
  fontSize: '11px',
  textAlign: 'center'
}

const modalFooterStyle = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: '10px',
  marginTop: '25px',
  paddingTop: '18px',
  borderTop: '1px solid #eeeae2'
}

const cancelButtonStyle = {
  padding: '10px 16px',
  border: '1px solid #e7e4dc',
  background: '#fff',
  color: '#555d55',
  borderRadius: '9px',
  fontSize: '13px',
  fontWeight: '600',
  cursor: 'pointer'
}

const editNoticeStyle = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '8px',
  padding: '12px',
  background: '#fff7e9',
  color: '#96703b',
  borderRadius: '9px',
  fontSize: '12px',
  lineHeight: '1.6'
}

const galleryGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
  gap: '16px',
  marginTop: '18px'
}

const galleryImageItemStyle = {
  padding: '9px',
  border: '1px solid #e7e4dc',
  borderRadius: '10px',
  background: '#fff'
}

const galleryImageStyle = {
  width: '100%',
  height: '145px',
  objectFit: 'contain',
  borderRadius: '7px',
  background: '#f8f7f3'
}

const galleryImageNumberStyle = {
  margin: '7px 0 0',
  fontSize: '11px',
  color: '#777d76'
}

export default SellerProducts
