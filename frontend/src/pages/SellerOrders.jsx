
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Package,
  RefreshCw,
  ShoppingBag,
  User,
  MapPin,
  CreditCard,
  ArrowLeft
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

// Display order status using the marketplace theme.
function StatusBadge({ status, isDark }) {
  const colors = {
    pending: {
      background: isDark ? '#493b27' : '#fff2df',
      color: isDark ? '#f0c987' : '#96703b'
    },
    processing: {
      background: isDark ? '#263e35' : '#e8eee9',
      color: isDark ? '#a8d2ba' : '#28584b'
    },
    shipped: {
      background: isDark ? '#303b4c' : '#edf0f5',
      color: isDark ? '#b8c9e3' : '#52647e'
    },
    delivered: {
      background: isDark ? '#263e35' : '#e8eee9',
      color: isDark ? '#a8d2ba' : '#28584b'
    },
    cancelled: {
      background: isDark ? '#492c2a' : '#fcebea',
      color: isDark ? '#f0aaa2' : '#b45345'
    }
  }

  const style = colors[status?.toLowerCase()] || {
    background: isDark ? '#343a35' : '#f3f1eb',
    color: isDark ? '#c4c9c3' : '#686e67'
  }

  return (
    <span
      style={{
        ...style,
        padding: '7px 13px',
        borderRadius: '20px',
        fontSize: '12px',
        fontWeight: '600',
        textTransform: 'capitalize'
      }}
    >
      {status || 'Unknown'}
    </span>
  )
}

function SellerOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')

  // Read the current theme when the page opens.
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

    // Synchronize the theme when the component mounts.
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

  // Theme colors used throughout the page.
  const colors = {
    page: isDark ? '#151c18' : '#f8f7f3',
    card: isDark ? '#202923' : '#ffffff',
    border: isDark ? '#39443c' : '#e7e4dc',
    divider: isDark ? '#39443c' : '#eeeae2',
    heading: isDark ? '#f5f3ed' : '#171c19',
    text: isDark ? '#d0d5cf' : '#343b35',
    muted: isDark ? '#a4ada5' : '#777d76',
    subtle: isDark ? '#929c94' : '#858b84',
    green: isDark ? '#a8d2ba' : '#28584b',
    greenBg: isDark ? '#263e35' : '#e8eee9',
    gold: isDark ? '#e4bd7e' : '#96703b',
    goldBg: isDark ? '#493b27' : '#fff2df',
    input: isDark ? '#202923' : '#ffffff',
    emptyIcon: isDark ? '#68766c' : '#a9afa7'
  }

  // Fetch orders belonging to the logged-in seller.
  const fetchOrders = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`${API_URL}/api/orders/seller`, {
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load orders')
      }

      setOrders(data.orders || [])
    } catch (err) {
      setError(err.message || 'Unable to load orders')
    } finally {
      setLoading(false)
    }
  }

  // Load seller orders when the page opens.
  useEffect(() => {
    fetchOrders()
  }, [])

  // Filter orders according to their current status.
  const filteredOrders = orders.filter(order => {
    if (filter === 'all') return true
    return order.status?.toLowerCase() === filter
  })

  // Calculate the seller's total sales from the returned orders.
  const totalSales = orders.reduce(
    (total, order) => total + Number(order.seller_subtotal || 0),
    0
  )

  const pendingOrders = orders.filter(
    order => order.status?.toLowerCase() === 'pending'
  ).length

  // Format currency in Indian Rupees.
  const formatPrice = amount =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(Number(amount) || 0)

  // Format order dates.
  const formatDate = date => {
    if (!date) return 'Date unavailable'

    return new Date(date).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short'
    })
  }

  // Reusable statistic card style.
  const cardStyle = {
    background: colors.card,
    border: `1px solid ${colors.border}`,
    borderRadius: '16px',
    padding: '24px',
    boxShadow: isDark
      ? '0 2px 8px rgba(0,0,0,0.15)'
      : '0 2px 8px rgba(23,28,25,0.025)'
  }

  // Shared text styles.
  const mutedTextStyle = {
    color: colors.muted
  }

  const subtleTextStyle = {
    color: colors.subtle
  }

  const iconBoxStyle = (background, color) => ({
    width: '44px',
    height: '44px',
    display: 'grid',
    placeItems: 'center',
    borderRadius: '12px',
    background,
    color
  })

  const sectionHeadingStyle = {
    margin: '0 0 7px',
    fontSize: '17px',
    fontWeight: '600',
    color: colors.heading
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        background: colors.page,
        padding: '36px 5%',
        color: colors.heading,
        transition: 'background 0.2s ease, color 0.2s ease'
      }}
    >
      <div style={{ maxWidth: '1280px', margin: '0 auto' }}>

        {/* Page heading and refresh action. */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            flexWrap: 'wrap',
            marginBottom: '32px'
          }}
        >
          <div>
            <Link
              to="/seller-dashboard"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                color: colors.green,
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: '600',
                marginBottom: '14px'
              }}
            >
              <ArrowLeft size={15} />
              Back to Seller Dashboard
            </Link>

            <p
              style={{
                color: colors.gold,
                fontSize: '12px',
                fontWeight: '700',
                letterSpacing: '2px',
                textTransform: 'uppercase',
                margin: '0 0 8px'
              }}
            >
              Seller Account
            </p>

            <h1
              style={{
                fontSize: '32px',
                fontWeight: '600',
                margin: '0 0 8px',
                letterSpacing: '-1px',
                color: colors.heading
              }}
            >
              Customer Orders
            </h1>

            <p style={{
              ...mutedTextStyle,
              margin: 0,
              fontSize: '14px'
            }}>
              View and track orders containing your products.
            </p>
          </div>

          <button
            onClick={fetchOrders}
            disabled={loading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              border: `1px solid ${colors.border}`,
              background: colors.card,
              color: colors.green,
              padding: '12px 18px',
              borderRadius: '10px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontWeight: '600',
              fontSize: '13px'
            }}
          >
            <RefreshCw size={16} />
            Refresh Orders
          </button>
        </div>

        {/* Order statistics. */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '18px',
            marginBottom: '32px'
          }}
        >
          <div style={cardStyle}>
            <div style={iconBoxStyle(colors.greenBg, colors.green)}>
              <ShoppingBag size={22} />
            </div>

            <p style={{
              ...mutedTextStyle,
              marginBottom: '8px',
              fontSize: '13px'
            }}>
              Total Orders
            </p>

            <h2 style={{
              margin: 0,
              fontSize: '27px',
              fontWeight: '600',
              color: colors.heading
            }}>
              {orders.length}
            </h2>
          </div>

          <div style={cardStyle}>
            <div style={iconBoxStyle(colors.goldBg, colors.gold)}>
              <Package size={22} />
            </div>

            <p style={{
              ...mutedTextStyle,
              marginBottom: '8px',
              fontSize: '13px'
            }}>
              Pending Orders
            </p>

            <h2 style={{
              margin: 0,
              fontSize: '27px',
              fontWeight: '600',
              color: colors.heading
            }}>
              {pendingOrders}
            </h2>
          </div>

          <div style={cardStyle}>
            <div style={iconBoxStyle(colors.greenBg, colors.green)}>
              <CreditCard size={22} />
            </div>

            <p style={{
              ...mutedTextStyle,
              marginBottom: '8px',
              fontSize: '13px'
            }}>
              Total Order Value
            </p>

            <h2 style={{
              margin: 0,
              fontSize: '25px',
              fontWeight: '600',
              color: colors.heading
            }}>
              {formatPrice(totalSales)}
            </h2>
          </div>
        </div>

        {/* Filter orders by their status. */}
        <section style={{ marginBottom: '22px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap'
            }}
          >
            <span style={{
              fontWeight: '600',
              fontSize: '14px',
              color: colors.text
            }}>
              Filter:
            </span>

            {[
              'all',
              'pending',
              'processing',
              'shipped',
              'delivered',
              'cancelled'
            ].map(status => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                style={{
                  padding: '9px 15px',
                  borderRadius: '22px',
                  border: filter === status
                    ? `1px solid ${colors.green}`
                    : `1px solid ${colors.border}`,
                  background: filter === status
                    ? colors.green
                    : colors.card,
                  color: filter === status
                    ? '#ffffff'
                    : colors.text,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                  fontSize: '12px',
                  fontWeight: '600'
                }}
              >
                {status}
              </button>
            ))}
          </div>
        </section>

        {/* Loading message. */}
        {loading && (
          <div
            style={{
              ...cardStyle,
              textAlign: 'center',
              color: colors.muted,
              padding: '45px'
            }}
          >
            <RefreshCw
              className="animate-spin mx-auto mb-3"
              size={25}
              color={colors.green}
            />
            Loading customer orders...
          </div>
        )}

        {/* Error message. */}
        {!loading && error && (
          <div
            style={{
              ...cardStyle,
              color: isDark ? '#f0aaa2' : '#b45345',
              textAlign: 'center'
            }}
          >
            <p>{error}</p>

            <button
              onClick={fetchOrders}
              style={{
                marginTop: '10px',
                background: colors.green,
                color: '#ffffff',
                padding: '10px 18px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty state. */}
        {!loading && !error && filteredOrders.length === 0 && (
          <div
            style={{
              ...cardStyle,
              textAlign: 'center',
              padding: '55px 20px'
            }}
          >
            <Package size={42} color={colors.emptyIcon} />

            <h3 style={{
              marginTop: '14px',
              fontWeight: '600',
              color: colors.heading
            }}>
              No orders found
            </h3>

            <p style={{
              color: colors.muted,
              fontSize: '14px'
            }}>
              Orders matching this filter will appear here.
            </p>
          </div>
        )}

        {/* Display the seller's orders. */}
        {!loading && !error && filteredOrders.map(order => (
          <div
            key={order.id}
            style={{
              ...cardStyle,
              marginBottom: '22px',
              padding: '24px'
            }}
          >
            {/* Order heading. */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                borderBottom: `1px solid ${colors.divider}`,
                paddingBottom: '18px',
                marginBottom: '20px'
              }}
            >
              <div>
                <h3 style={{
                  margin: '0 0 7px',
                  fontSize: '17px',
                  fontWeight: '600',
                  color: colors.heading
                }}>
                  {order.order_number}
                </h3>

                <span style={{
                  ...subtleTextStyle,
                  fontSize: '13px'
                }}>
                  {formatDate(order.created_at)}
                </span>
              </div>

              <StatusBadge
                status={order.status}
                isDark={isDark}
              />
            </div>

            {/* Buyer and delivery information. */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '22px',
                marginBottom: '24px'
              }}
            >
              <div>
                <p style={{
                  ...subtleTextStyle,
                  fontSize: '12px',
                  marginBottom: '10px'
                }}>
                  <User
                    size={14}
                    style={{
                      verticalAlign: 'middle',
                      marginRight: '5px'
                    }}
                  />
                  Customer
                </p>

                <strong style={{
                  fontSize: '14px',
                  color: colors.heading
                }}>
                  {order.buyer_name}
                </strong>

                <p style={{
                  ...mutedTextStyle,
                  fontSize: '13px',
                  marginTop: '6px'
                }}>
                  {order.buyer_email}
                </p>
              </div>

              <div>
                <p style={{
                  ...subtleTextStyle,
                  fontSize: '12px',
                  marginBottom: '10px'
                }}>
                  <MapPin
                    size={14}
                    style={{
                      verticalAlign: 'middle',
                      marginRight: '5px'
                    }}
                  />
                  Delivery Address
                </p>

                <p style={{
                  margin: 0,
                  lineHeight: '1.7',
                  fontSize: '13px',
                  color: colors.text
                }}>
                  {order.shipping_address}
                </p>
              </div>

              <div>
                <p style={{
                  ...subtleTextStyle,
                  fontSize: '12px',
                  marginBottom: '10px'
                }}>
                  <CreditCard
                    size={14}
                    style={{
                      verticalAlign: 'middle',
                      marginRight: '5px'
                    }}
                  />
                  Payment
                </p>

                <strong style={{
                  textTransform: 'capitalize',
                  fontSize: '14px',
                  color: colors.heading
                }}>
                  {order.payment_method?.replaceAll('_', ' ')}
                </strong>

                <p style={{
                  ...mutedTextStyle,
                  fontSize: '13px',
                  marginTop: '6px'
                }}>
                  Status: {order.payment_status}
                </p>
              </div>
            </div>

            {/* Products included in this seller's part of the order. */}
            <h4 style={{
              marginBottom: '14px',
              fontSize: '15px',
              fontWeight: '600',
              color: colors.heading
            }}>
              Ordered Products
            </h4>

            {order.items.map((item, index) => (
              <div
                key={`${item.product_id}-${item.variant_id || 'default'}-${index}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '15px',
                  padding: '14px 0',
                  borderTop: `1px solid ${colors.divider}`,
                  flexWrap: 'wrap'
                }}
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.product_name}
                    style={{
                      width: '68px',
                      height: '68px',
                      objectFit: 'cover',
                      borderRadius: '10px'
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: '68px',
                      height: '68px',
                      background: colors.greenBg,
                      borderRadius: '10px',
                      display: 'grid',
                      placeItems: 'center',
                      color: colors.green
                    }}
                  >
                    <Package />
                  </div>
                )}

                <div style={{ flex: 1, minWidth: '150px' }}>
                  <strong style={{
                    fontSize: '14px',
                    color: colors.heading
                  }}>
                    {item.product_name}
                  </strong>

                  <p style={{
                    ...mutedTextStyle,
                    fontSize: '13px',
                    margin: '6px 0 0'
                  }}>
                    Quantity: {item.quantity}
                  </p>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <strong style={{
                    fontSize: '14px',
                    color: colors.heading
                  }}>
                    {formatPrice(item.total_price)}
                  </strong>

                  <p style={{
                    ...subtleTextStyle,
                    fontSize: '12px',
                    margin: '5px 0 0'
                  }}>
                    {formatPrice(item.unit_price)} each
                  </p>
                </div>
              </div>
            ))}

            {/* Seller-specific order total. */}
            <div
              style={{
                borderTop: `1px solid ${colors.divider}`,
                marginTop: '14px',
                paddingTop: '18px',
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: '18px',
                flexWrap: 'wrap'
              }}
            >
              <strong style={{
                fontSize: '14px',
                color: colors.heading
              }}>
                Seller Subtotal:
              </strong>

              <strong style={{
                fontSize: '21px',
                color: colors.green
              }}>
                {formatPrice(order.seller_subtotal)}
              </strong>
            </div>
          </div>
        ))}

      </div>
    </main>
  )
}

export default SellerOrders
