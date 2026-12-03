
import { useEffect, useState } from 'react'
import {
  Users,
  Store,
  Package,
  ShoppingCart,
  IndianRupee,
  Tags,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  Boxes,
  TrendingUp,
  Check,
  X,
  ClipboardList,
  Mail,
  Eye,
  MessageSquare,
  Moon,
  Sun
} from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

// MarketSphere theme colors.
const COLORS = {
  background: '#f8f7f3',
  primary: '#28584b',
  dark: '#171c19',
  gold: '#96703b',
  border: '#e7e4dc',
  muted: '#777b75',
  greenSoft: '#e8eee9',
  goldSoft: '#f5efe3',
  redSoft: '#f8e9e6'
}

// Available order statuses.
const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled'
]

// Format amounts as Indian currency.
const formatPrice = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number(amount || 0))
}

// Format dates for dashboard tables.
const formatDate = (date) => {
  if (!date) return 'N/A'

  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

// Reusable dashboard statistics card.
function StatCard({ title, value, subtitle, icon: Icon, color, background }) {
  return (
    <div className="admin-card" style={{
      borderRadius: '16px',
      padding: '22px',
      display: 'flex',
      justifyContent: 'space-between',
      gap: '12px'
    }}>
      <div>
        <p className="admin-muted" style={{ fontSize: '13px', margin: 0 }}>
          {title}
        </p>

        <h2 className="admin-heading" style={{
          fontSize: '27px',
          margin: '12px 0 6px',
          fontWeight: 700
        }}>
          {value}
        </h2>

        <p className="admin-muted" style={{ fontSize: '12px', margin: 0 }}>
          {subtitle}
        </p>
      </div>

      <div style={{
        width: '46px',
        height: '46px',
        borderRadius: '13px',
        background,
        color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }}>
        <Icon size={23} />
      </div>
    </div>
  )
}

// Reusable badge for roles, product statuses and order statuses.
function StatusBadge({ status }) {
  const styles = {
    pending: { background: COLORS.goldSoft, color: COLORS.gold },
    approved: { background: COLORS.greenSoft, color: COLORS.primary },
    confirmed: { background: COLORS.greenSoft, color: COLORS.primary },
    delivered: { background: COLORS.greenSoft, color: COLORS.primary },
    successful: { background: COLORS.greenSoft, color: COLORS.primary },
    active: { background: COLORS.greenSoft, color: COLORS.primary },
    buyer: { background: COLORS.greenSoft, color: COLORS.primary },
    seller: { background: COLORS.goldSoft, color: COLORS.gold },
    admin: { background: '#e9eff7', color: '#47668c' },
    processing: { background: COLORS.goldSoft, color: COLORS.gold },
    shipped: { background: '#e9eff7', color: '#47668c' },
    cancelled: { background: COLORS.redSoft, color: '#a34e42' },
    rejected: { background: COLORS.redSoft, color: '#a34e42' },
    failed: { background: COLORS.redSoft, color: '#a34e42' },
    blocked: { background: COLORS.redSoft, color: '#a34e42' },
    new: { background: COLORS.goldSoft, color: COLORS.gold },
    read: { background: '#e9eff7', color: '#47668c' },
    replied: { background: COLORS.greenSoft, color: COLORS.primary }
  }

  const style = styles[String(status || '').toLowerCase()] || {
    background: '#f0f0ed',
    color: COLORS.muted
  }

  return (
    <span style={{
      ...style,
      padding: '6px 10px',
      borderRadius: '20px',
      fontSize: '11px',
      fontWeight: 600,
      textTransform: 'capitalize',
      whiteSpace: 'nowrap'
    }}>
      {status || 'Unknown'}
    </span>
  )
}

function AdminDashboard() {
  // Read the saved theme.
  const [isDark, setIsDark] = useState(
    () => localStorage.getItem('marketsphere-theme') === 'dark'
  )

  // Dashboard and order data.
  const [dashboard, setDashboard] = useState(null)
  const [adminOrders, setAdminOrders] = useState([])

  // User management data.
  const [adminUsers, setAdminUsers] = useState([])
  const [userSearch, setUserSearch] = useState('')
  const [userRoleFilter, setUserRoleFilter] = useState('all')

  // Contact message management data.
  const [contactMessages, setContactMessages] = useState([])
  const [messagesLoading, setMessagesLoading] = useState(true)
  const [messagesError, setMessagesError] = useState('')
  const [updatingMessageId, setUpdatingMessageId] = useState(null)
  const [selectedMessage, setSelectedMessage] = useState(null)

  // Loading states.
  const [loading, setLoading] = useState(true)
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [usersLoading, setUsersLoading] = useState(true)

  // Error states.
  const [error, setError] = useState('')
  const [ordersError, setOrdersError] = useState('')
  const [usersError, setUsersError] = useState('')

  // Action states.
  const [reviewingId, setReviewingId] = useState(null)
  const [updatingOrderId, setUpdatingOrderId] = useState(null)
  const [updatingUserId, setUpdatingUserId] = useState(null)

  // Selected order status for each order.
  const [selectedStatuses, setSelectedStatuses] = useState({})

  // Global action feedback.
  const [actionMessage, setActionMessage] = useState('')
  const [actionError, setActionError] = useState('')

  // Listen for theme changes from the shared navbar.
  useEffect(() => {
    const syncTheme = (event) => {
      setIsDark(
        event?.detail?.isDark ??
        (localStorage.getItem('marketsphere-theme') === 'dark')
      )
    }

    window.addEventListener('marketsphere-theme-changed', syncTheme)
    syncTheme()

    return () => {
      window.removeEventListener('marketsphere-theme-changed', syncTheme)
    }
  }, [])

  // Apply the selected theme globally.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    document.body.classList.toggle('dark', isDark)

    localStorage.setItem(
      'marketsphere-theme',
      isDark ? 'dark' : 'light'
    )

    window.dispatchEvent(
      new CustomEvent('marketsphere-theme-changed', {
        detail: { isDark }
      })
    )
  }, [isDark])

  // Toggle between dark and light themes.
  const toggleTheme = () => {
    setIsDark(previous => !previous)
  }

  // Theme-aware styles.
  const pageBackground = isDark ? '#151d18' : COLORS.background
  const cardBackground = isDark ? '#202923' : '#ffffff'
  const textColor = isDark ? '#f5f3ed' : COLORS.dark
  const mutedColor = isDark ? '#b1bbb2' : COLORS.muted
  const borderColor = isDark ? '#3a473e' : COLORS.border
  const inputBackground = isDark ? '#202923' : '#ffffff'
  const inputText = isDark ? '#f5f3ed' : COLORS.dark
  const tableHeaderBackground = isDark ? '#26332a' : COLORS.background
  const dividerColor = isDark ? '#3a473e' : COLORS.border

  // Common card style.
  const cardStyle = {
    background: cardBackground,
    border: `1px solid ${borderColor}`,
    borderRadius: '16px',
    padding: '23px',
    marginBottom: '24px',
    color: textColor
  }

  // Common input style.
  const inputStyle = {
    padding: '12px',
    border: `1px solid ${borderColor}`,
    borderRadius: '8px',
    background: inputBackground,
    color: inputText,
    outline: 'none'
  }

  // Common table header style.
  const tableHeaderStyle = {
    background: tableHeaderBackground,
    textAlign: 'left'
  }

  // Fetch dashboard statistics and recent activity.
  const fetchDashboard = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`${API_URL}/api/admin/dashboard`, {
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load dashboard')
      }

      setDashboard(data)
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  // Fetch every marketplace order.
  const fetchAdminOrders = async () => {
    try {
      setOrdersLoading(true)
      setOrdersError('')

      const response = await fetch(`${API_URL}/api/orders/admin`, {
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load orders')
      }

      const orders = data.orders || []
      setAdminOrders(orders)

      // Initialize dropdowns using the actual order statuses.
      const statusValues = {}

      orders.forEach(order => {
        statusValues[order.id] = order.status
      })

      setSelectedStatuses(statusValues)
    } catch (err) {
      setOrdersError(err.message || 'Unable to load orders')
    } finally {
      setOrdersLoading(false)
    }
  }

  // Fetch registered buyer and seller accounts.
  const fetchAdminUsers = async () => {
    try {
      setUsersLoading(true)
      setUsersError('')

      const response = await fetch(`${API_URL}/api/admin/users`, {
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load users')
      }

      setAdminUsers(data.users || [])
    } catch (err) {
      setUsersError(err.message || 'Unable to load users')
    } finally {
      setUsersLoading(false)
    }
  }

  // Fetch all buyer and seller contact messages.
  const fetchContactMessages = async () => {
    try {
      setMessagesLoading(true)
      setMessagesError('')

      const response = await fetch(
        `${API_URL}/api/admin/contact-messages`,
        { credentials: 'include' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load contact messages')
      }

      setContactMessages(data.messages || [])
    } catch (err) {
      setMessagesError(err.message || 'Unable to load messages')
    } finally {
      setMessagesLoading(false)
    }
  }

  // Update a contact message status.
  const updateContactMessageStatus = async (messageId, status) => {
    try {
      setUpdatingMessageId(messageId)
      setActionMessage('')
      setActionError('')

      const response = await fetch(
        `${API_URL}/api/admin/contact-messages/${messageId}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ status })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update message status')
      }

      setActionMessage(data.message || 'Message status updated successfully')
      await fetchContactMessages()
    } catch (err) {
      setActionError(err.message || 'Unable to update message status')
    } finally {
      setUpdatingMessageId(null)
    }
  }

  // Load all dashboard sections when the page opens.
  useEffect(() => {
    fetchDashboard()
    fetchAdminOrders()
    fetchAdminUsers()
    fetchContactMessages()
  }, [])

  // Show only buyer and seller accounts in user management.
  const filteredUsers = adminUsers
    .filter(user => ['buyer', 'seller'].includes(user.role))
    .filter(user => {
      const search = userSearch.toLowerCase()

      const matchesSearch =
        user.full_name?.toLowerCase().includes(search) ||
        user.email?.toLowerCase().includes(search) ||
        user.store_name?.toLowerCase().includes(search)

      const matchesRole =
        userRoleFilter === 'all' || user.role === userRoleFilter

      return matchesSearch && matchesRole
    })

  // Block or unblock a buyer or seller account.
  const updateUserStatus = async (userId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'blocked' : 'active'

    const confirmed = window.confirm(
      `Are you sure you want to ${newStatus} this account?`
    )

    if (!confirmed) return

    try {
      setUpdatingUserId(userId)
      setActionMessage('')
      setActionError('')

      const response = await fetch(
        `${API_URL}/api/admin/users/${userId}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ status: newStatus })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update user')
      }

      setActionMessage(data.message || 'User status updated successfully')

      await Promise.all([
        fetchAdminUsers(),
        fetchDashboard()
      ])
    } catch (err) {
      setActionError(err.message || 'Unable to update user')
    } finally {
      setUpdatingUserId(null)
    }
  }

  // Approve or reject a seller's pending product.
  const reviewProduct = async (productId, status) => {
    if (status === 'rejected') {
      const confirmed = window.confirm(
        'Are you sure you want to reject this product?'
      )

      if (!confirmed) return
    }

    try {
      setReviewingId(productId)
      setActionMessage('')
      setActionError('')

      const response = await fetch(
        `${API_URL}/api/products/admin/${productId}/review`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ status })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Product review failed')
      }

      setActionMessage(data.message || `Product ${status} successfully`)
      await fetchDashboard()
    } catch (err) {
      setActionError(err.message || 'Unable to review product')
    } finally {
      setReviewingId(null)
    }
  }

  // Update the selected status for an individual order.
  const handleStatusChange = (orderId, status) => {
    setSelectedStatuses(previous => ({
      ...previous,
      [orderId]: status
    }))
  }

  // Save the selected order status through the Admin API.
  const updateOrderStatus = async (orderId, currentStatus) => {
    const newStatus = selectedStatuses[orderId]

    if (!newStatus || newStatus === currentStatus) {
      setActionMessage('No order status changes to save.')
      setActionError('')
      return
    }

    if (newStatus === 'cancelled') {
      const confirmed = window.confirm(
        'Are you sure you want to cancel this order? Stock will be restored by the backend.'
      )

      if (!confirmed) {
        setSelectedStatuses(previous => ({
          ...previous,
          [orderId]: currentStatus
        }))
        return
      }
    }

    try {
      setUpdatingOrderId(orderId)
      setActionMessage('')
      setActionError('')

      const response = await fetch(
        `${API_URL}/api/orders/admin/${orderId}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ status: newStatus })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update order status')
      }

      setActionMessage(
        data.message || `Order status updated to ${newStatus}`
      )

      await Promise.all([
        fetchAdminOrders(),
        fetchDashboard()
      ])
    } catch (err) {
      setActionError(err.message || 'Order update failed')

      setSelectedStatuses(previous => ({
        ...previous,
        [orderId]: currentStatus
      }))
    } finally {
      setUpdatingOrderId(null)
    }
  }

  // Refresh all dashboard sections.
  const refreshAllData = async () => {
    setActionMessage('')
    setActionError('')

    await Promise.all([
      fetchDashboard(),
      fetchAdminOrders(),
      fetchAdminUsers(),
      fetchContactMessages()
    ])
  }

  const stats = dashboard?.statistics || {}

  // Initial loading screen.
  if (loading && !dashboard) {
    return (
      <div style={{
        minHeight: '75vh',
        background: pageBackground,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: '14px',
        color: isDark ? '#b8d3c0' : COLORS.primary
      }}>
        <RefreshCw size={30} className="animate-spin" />
        <p>Loading Admin Dashboard...</p>
      </div>
    )
  }

  // Dashboard error screen.
  if (error && !dashboard) {
    return (
      <div style={{
        minHeight: '75vh',
        background: pageBackground,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '24px',
        color: textColor
      }}>
        <div className="admin-card" style={{
          borderRadius: '18px',
          padding: '32px',
          maxWidth: '430px',
          width: '100%',
          textAlign: 'center'
        }}>
          <AlertCircle size={42} color="#b45345" />
          <h2>Dashboard unavailable</h2>
          <p style={{ color: mutedColor }}>{error}</p>

          <button
            onClick={fetchDashboard}
            style={{
              background: COLORS.primary,
              color: '#fff',
              padding: '12px 22px',
              border: 'none',
              borderRadius: '9px',
              cursor: 'pointer'
            }}
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      className="admin-dashboard"
      style={{
        minHeight: '100vh',
        background: pageBackground,
        padding: '35px 5%',
        color: textColor,
        transition: 'background 0.2s, color 0.2s'
      }}
    >
      {/* Theme styles for all dashboard sections. */}
      <style>{`
        .admin-dashboard .admin-card {
          background: ${cardBackground};
          border: 1px solid ${borderColor};
          color: ${textColor};
        }

        .admin-dashboard .admin-heading {
          color: ${textColor};
        }

        .admin-dashboard .admin-muted {
          color: ${mutedColor};
        }

        .admin-dashboard .admin-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 700px;
        }

        .admin-dashboard .admin-table th {
          background: ${tableHeaderBackground};
          color: ${mutedColor};
          text-align: left;
          padding: 13px;
          font-size: 12px;
        }

        .admin-dashboard .admin-table td {
          padding: 14px;
          color: ${textColor};
          border-bottom: 1px solid ${dividerColor};
          font-size: 13px;
        }

        .admin-dashboard .admin-input {
          background: ${inputBackground};
          color: ${inputText};
          border: 1px solid ${borderColor};
          border-radius: 8px;
          padding: 11px 12px;
          outline: none;
        }

        .admin-dashboard .admin-input option {
          background: ${cardBackground};
          color: ${textColor};
        }

        .admin-dashboard .admin-subcard {
          background: ${isDark ? '#26332a' : '#f8f7f3'};
          color: ${textColor};
          border-radius: 10px;
          padding: 16px;
        }

        .admin-dashboard h1,
        .admin-dashboard h2,
        .admin-dashboard h3,
        .admin-dashboard strong {
          color: ${textColor};
        }

        .admin-dashboard p {
          color: inherit;
        }

        .admin-dashboard .admin-muted-text {
          color: ${mutedColor};
        }
      `}</style>

      {/* Dashboard heading and theme/refresh buttons. */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '18px',
        marginBottom: '30px'
      }}>
        <div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            color: isDark ? '#b8d3c0' : COLORS.primary,
            marginBottom: '8px'
          }}>
            <ShieldCheck size={20} />
            <span style={{
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '1px'
            }}>
              ADMINISTRATION
            </span>
          </div>

          <h1 style={{
            fontSize: '30px',
            margin: '0 0 8px',
            fontWeight: 700
          }}>
            Admin Dashboard
          </h1>

          <p className="admin-muted" style={{ margin: 0, fontSize: '14px' }}>
            Monitor and manage your MarketSphere marketplace.
          </p>
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          {/* Dark and light theme toggle. */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 15px',
              border: `1px solid ${borderColor}`,
              borderRadius: '9px',
              background: cardBackground,
              color: textColor,
              cursor: 'pointer'
            }}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
            {isDark ? 'Light Mode' : 'Dark Mode'}
          </button>

          <button
            onClick={refreshAllData}
            disabled={
              loading ||
              ordersLoading ||
              usersLoading ||
              messagesLoading
            }
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              background: COLORS.primary,
              color: '#fff',
              border: 'none',
              borderRadius: '9px',
              padding: '12px 17px',
              cursor: 'pointer',
              opacity:
                loading || ordersLoading || usersLoading || messagesLoading
                  ? 0.6
                  : 1
            }}
          >
            <RefreshCw size={16} />
            {loading || ordersLoading || usersLoading || messagesLoading
              ? 'Refreshing...'
              : 'Refresh Data'}
          </button>
        </div>
      </div>

      {/* Success feedback. */}
      {actionMessage && (
        <div style={{
          background: isDark ? '#263c31' : COLORS.greenSoft,
          color: isDark ? '#b8d3c0' : COLORS.primary,
          borderRadius: '10px',
          padding: '13px 16px',
          marginBottom: '20px'
        }}>
          <CheckCircle size={17} style={{
            display: 'inline',
            verticalAlign: 'middle',
            marginRight: '8px'
          }} />
          {actionMessage}
        </div>
      )}

      {/* Error feedback. */}
      {actionError && (
        <div style={{
          background: isDark ? '#432d2a' : COLORS.redSoft,
          color: isDark ? '#e2aaa2' : '#a34e42',
          borderRadius: '10px',
          padding: '13px 16px',
          marginBottom: '20px'
        }}>
          {actionError}
        </div>
      )}

      {/* User statistics. */}
      <section style={{ marginBottom: '30px' }}>
        <h3 style={{ fontSize: '17px', marginBottom: '15px' }}>
          User Overview
        </h3>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '16px'
        }}>
          <StatCard title="Total Users" value={stats.total_users ?? 0}
            subtitle="All registered accounts" icon={Users}
            color={COLORS.primary} background={COLORS.greenSoft} />

          <StatCard title="Buyers" value={stats.total_buyers ?? 0}
            subtitle="Registered customers" icon={Users}
            color={COLORS.gold} background={COLORS.goldSoft} />

          <StatCard title="Sellers" value={stats.total_sellers ?? 0}
            subtitle="Marketplace stores" icon={Store}
            color={COLORS.primary} background={COLORS.greenSoft} />

          <StatCard title="Blocked Users" value={stats.blocked_users ?? 0}
            subtitle="Currently blocked accounts" icon={XCircle}
            color="#a34e42" background={COLORS.redSoft} />
        </div>
      </section>

      {/* Admin user management. */}
      <section className="admin-card" style={cardStyle}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px'
        }}>
          <div>
            <h3 style={{ margin: '0 0 5px', fontSize: '17px' }}>
              User Management
            </h3>
            <p className="admin-muted" style={{ margin: 0, fontSize: '12px' }}>
              View and manage registered buyers and sellers.
            </p>
          </div>

          <button
            onClick={fetchAdminUsers}
            disabled={usersLoading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              border: `1px solid ${borderColor}`,
              background: cardBackground,
              color: isDark ? '#b8d3c0' : COLORS.primary,
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={15} />
            {usersLoading ? 'Refreshing...' : 'Refresh Users'}
          </button>
        </div>

        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px'
        }}>
          <input
            type="text"
            placeholder="Search name, email or store..."
            value={userSearch}
            onChange={event => setUserSearch(event.target.value)}
            className="admin-input"
            style={{ flex: '1', minWidth: '220px' }}
          />

          <select
            value={userRoleFilter}
            onChange={event => setUserRoleFilter(event.target.value)}
            className="admin-input"
            style={{ minWidth: '150px' }}
          >
            <option value="all">All Users</option>
            <option value="buyer">Buyers</option>
            <option value="seller">Sellers</option>
          </select>
        </div>

        {usersError && (
          <div style={{
            padding: '13px',
            background: isDark ? '#432d2a' : COLORS.redSoft,
            color: isDark ? '#e2aaa2' : '#a34e42',
            borderRadius: '8px',
            marginBottom: '15px'
          }}>
            {usersError}
          </div>
        )}

        {usersLoading ? (
          <div style={{
            textAlign: 'center',
            padding: '30px',
            color: isDark ? '#b8d3c0' : COLORS.primary
          }}>
            <RefreshCw size={25} className="animate-spin" />
            <p>Loading users...</p>
          </div>
        ) : filteredUsers.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table" style={{ minWidth: '800px' }}>
              <thead>
                <tr>
                  {['User', 'Email', 'Role', 'Store', 'Joined', 'Status', 'Action'].map(item => (
                    <th key={item}>{item}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map(user => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.full_name}</strong>
                      <p className="admin-muted" style={{ margin: '4px 0 0', fontSize: '11px' }}>
                        ID: {user.id}
                      </p>
                    </td>
                    <td>{user.email}</td>
                    <td><StatusBadge status={user.role} /></td>
                    <td>{user.store_name || '—'}</td>
                    <td>{formatDate(user.created_at)}</td>
                    <td><StatusBadge status={user.status} /></td>
                    <td>
                      <button
                        onClick={() => updateUserStatus(user.id, user.status)}
                        disabled={updatingUserId === user.id}
                        style={{
                          padding: '9px 12px',
                          border: 'none',
                          borderRadius: '7px',
                          background: user.status === 'active'
                            ? (isDark ? '#432d2a' : COLORS.redSoft)
                            : (isDark ? '#263c31' : COLORS.greenSoft),
                          color: user.status === 'active'
                            ? (isDark ? '#e2aaa2' : '#a34e42')
                            : (isDark ? '#b8d3c0' : COLORS.primary),
                          cursor: 'pointer',
                          fontWeight: 600,
                          fontSize: '12px',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {updatingUserId === user.id
                          ? 'Updating...'
                          : user.status === 'active'
                            ? 'Block User'
                            : 'Unblock User'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '30px',
            color: mutedColor
          }}>
            No matching users found.
          </div>
        )}
      </section>

      {/* Product statistics. */}
      <section style={{ marginBottom: '30px' }}>
        <h3 style={{ fontSize: '17px', marginBottom: '15px' }}>
          Product Overview
        </h3>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '16px'
        }}>
          <StatCard title="Total Products" value={stats.total_products ?? 0}
            subtitle="All marketplace listings" icon={Package}
            color={COLORS.primary} background={COLORS.greenSoft} />

          <StatCard title="Approved Products" value={stats.approved_products ?? 0}
            subtitle="Visible in marketplace" icon={CheckCircle}
            color={COLORS.primary} background={COLORS.greenSoft} />

          <StatCard title="Pending Approval" value={stats.pending_products ?? 0}
            subtitle="Waiting for admin review" icon={Clock}
            color={COLORS.gold} background={COLORS.goldSoft} />

          <StatCard title="Rejected Products" value={stats.rejected_products ?? 0}
            subtitle="Rejected listings" icon={XCircle}
            color="#a34e42" background={COLORS.redSoft} />

          <StatCard title="Out of Stock" value={stats.out_of_stock_products ?? 0}
            subtitle="Products with zero stock" icon={Boxes}
            color={COLORS.gold} background={COLORS.goldSoft} />

          <StatCard title="Categories" value={stats.total_categories ?? 0}
            subtitle="Marketplace categories" icon={Tags}
            color={COLORS.primary} background={COLORS.greenSoft} />
        </div>
      </section>

      {/* Order and revenue statistics. */}
      <section style={{ marginBottom: '32px' }}>
        <h3 style={{ fontSize: '17px', marginBottom: '15px' }}>
          Orders & Revenue
        </h3>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '16px'
        }}>
          <StatCard title="Total Orders" value={stats.total_orders ?? 0}
            subtitle="All marketplace orders" icon={ShoppingCart}
            color={COLORS.primary} background={COLORS.greenSoft} />

          <StatCard title="Pending Orders" value={stats.pending_orders ?? 0}
            subtitle="Awaiting processing" icon={Clock}
            color={COLORS.gold} background={COLORS.goldSoft} />

          <StatCard title="Delivered Orders" value={stats.delivered_orders ?? 0}
            subtitle="Successfully delivered" icon={CheckCircle}
            color={COLORS.primary} background={COLORS.greenSoft} />

          <StatCard title="Successful Payments" value={stats.successful_payments ?? 0}
            subtitle="Orders with successful payments" icon={IndianRupee}
            color={COLORS.primary} background={COLORS.greenSoft} />

          <StatCard title="Total Revenue" value={formatPrice(stats.total_revenue)}
            subtitle="Successful payment amounts" icon={TrendingUp}
            color={COLORS.gold} background={COLORS.goldSoft} />
        </div>
      </section>

      {/* Pending product approvals. */}
      <section className="admin-card" style={cardStyle}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px'
        }}>
          <div>
            <h3 style={{ margin: '0 0 5px', fontSize: '17px' }}>
              Pending Product Approvals
            </h3>
            <p className="admin-muted" style={{ margin: 0, fontSize: '12px' }}>
              Review products submitted by sellers.
            </p>
          </div>

          <span style={{
            background: isDark ? '#423722' : COLORS.goldSoft,
            color: isDark ? '#e4c58f' : COLORS.gold,
            borderRadius: '20px',
            padding: '7px 12px',
            fontSize: '12px',
            fontWeight: 600
          }}>
            {stats.pending_products ?? 0} Pending
          </span>
        </div>

        {dashboard?.pending_products?.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table" style={{ minWidth: '850px' }}>
              <thead>
                <tr>
                  {['Product', 'Seller', 'Category', 'Price', 'Stock', 'Status', 'Actions'].map(item => (
                    <th key={item}>{item}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {dashboard.pending_products.map(product => (
                  <tr key={product.id}>
                    <td><strong>{product.name}</strong></td>
                    <td>{product.store_name || product.seller_name || 'N/A'}</td>
                    <td>{product.category_name || 'Uncategorized'}</td>
                    <td>{formatPrice(product.price)}</td>
                    <td>{product.stock_quantity}</td>
                    <td><StatusBadge status="pending" /></td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => reviewProduct(product.id, 'approved')}
                          disabled={reviewingId !== null}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '8px 11px',
                            background: isDark ? '#263c31' : COLORS.greenSoft,
                            color: isDark ? '#b8d3c0' : COLORS.primary,
                            border: 'none',
                            borderRadius: '7px',
                            cursor: 'pointer'
                          }}
                        >
                          {reviewingId === product.id
                            ? <RefreshCw size={14} className="animate-spin" />
                            : <Check size={14} />}
                          Approve
                        </button>

                        <button
                          onClick={() => reviewProduct(product.id, 'rejected')}
                          disabled={reviewingId !== null}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '8px 11px',
                            background: isDark ? '#432d2a' : COLORS.redSoft,
                            color: isDark ? '#e2aaa2' : '#a34e42',
                            border: 'none',
                            borderRadius: '7px',
                            cursor: 'pointer'
                          }}
                        >
                          <X size={14} />
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '28px 10px',
            color: mutedColor
          }}>
            <CheckCircle size={32} color={COLORS.primary} />
            <p>No pending products right now.</p>
          </div>
        )}
      </section>

      {/* Complete order management. */}
      <section className="admin-card" style={cardStyle}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px'
        }}>
          <div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              marginBottom: '5px'
            }}>
              <ClipboardList size={20} color={isDark ? '#b8d3c0' : COLORS.primary} />
              <h3 style={{ margin: 0, fontSize: '17px' }}>
                Order Management
              </h3>
            </div>
            <p className="admin-muted" style={{ margin: 0, fontSize: '12px' }}>
              View all orders and manage their delivery status.
            </p>
          </div>

          <button
            onClick={fetchAdminOrders}
            disabled={ordersLoading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              border: `1px solid ${borderColor}`,
              background: cardBackground,
              color: isDark ? '#b8d3c0' : COLORS.primary,
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={15} />
            {ordersLoading ? 'Refreshing...' : 'Refresh Orders'}
          </button>
        </div>

        {ordersError && (
          <div style={{
            padding: '14px',
            borderRadius: '9px',
            background: isDark ? '#432d2a' : COLORS.redSoft,
            color: isDark ? '#e2aaa2' : '#a34e42',
            marginBottom: '15px'
          }}>
            {ordersError}
            <button
              onClick={fetchAdminOrders}
              style={{
                marginLeft: '12px',
                color: isDark ? '#b8d3c0' : COLORS.primary,
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              Try Again
            </button>
          </div>
        )}

        {ordersLoading ? (
          <div style={{
            textAlign: 'center',
            padding: '35px',
            color: isDark ? '#b8d3c0' : COLORS.primary
          }}>
            <RefreshCw size={25} className="animate-spin" />
            <p>Loading marketplace orders...</p>
          </div>
        ) : adminOrders.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table" style={{ minWidth: '1050px' }}>
              <thead>
                <tr>
                  {[
                    'Order Details',
                    'Buyer',
                    'Items',
                    'Date',
                    'Amount',
                    'Payment',
                    'Order Status',
                    'Update Status'
                  ].map(item => (
                    <th key={item}>{item}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {adminOrders.map(order => {
                  const currentStatus = String(order.status || '').toLowerCase()
                  const isUpdating = updatingOrderId === order.id
                  const isLocked = ['cancelled', 'delivered'].includes(currentStatus)

                  return (
                    <tr key={order.id}>
                      <td>
                        <strong>{order.order_number}</strong>
                        <p className="admin-muted" style={{ margin: '5px 0 0', fontSize: '11px' }}>
                          Order #{order.id}
                        </p>
                      </td>

                      <td>
                        <strong>{order.buyer_name || 'N/A'}</strong>
                        <p className="admin-muted" style={{ margin: '5px 0 0', fontSize: '11px' }}>
                          {order.buyer_email || ''}
                        </p>
                      </td>

                      <td style={{ minWidth: '170px' }}>
                        {order.items?.length > 0 ? (
                          order.items.map((item, index) => (
                            <div key={`${item.product_id}-${index}`} style={{ marginBottom: '8px' }}>
                              <strong>{item.product_name}</strong>
                              <p className="admin-muted" style={{ margin: '3px 0 0' }}>
                                Qty: {item.quantity} × {formatPrice(item.unit_price)}
                              </p>
                            </div>
                          ))
                        ) : (
                          <span className="admin-muted">No item details</span>
                        )}
                      </td>

                      <td style={{ whiteSpace: 'nowrap' }}>
                        {formatDate(order.created_at)}
                      </td>

                      <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                        {formatPrice(order.total_amount)}
                      </td>

                      <td>
                        <StatusBadge status={order.payment_status} />
                        <p className="admin-muted" style={{ margin: '7px 0 0', fontSize: '11px' }}>
                          {order.payment_method || 'N/A'}
                        </p>
                      </td>

                      <td><StatusBadge status={order.status} /></td>

                      <td style={{ minWidth: '185px' }}>
                        <select
                          value={selectedStatuses[order.id] || currentStatus}
                          onChange={event => handleStatusChange(order.id, event.target.value)}
                          disabled={isUpdating || isLocked}
                          className="admin-input"
                          style={{
                            width: '100%',
                            fontSize: '12px',
                            marginBottom: '8px',
                            background: isLocked ? (isDark ? '#343b35' : '#f0f0ed') : inputBackground
                          }}
                        >
                          {ORDER_STATUSES.map(status => (
                            <option key={status} value={status}>
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </option>
                          ))}
                        </select>

                        {isLocked ? (
                          <span className="admin-muted" style={{ fontSize: '11px' }}>
                            No further updates
                          </span>
                        ) : (
                          <button
                            onClick={() => updateOrderStatus(order.id, currentStatus)}
                            disabled={
                              isUpdating ||
                              selectedStatuses[order.id] === currentStatus
                            }
                            style={{
                              width: '100%',
                              display: 'flex',
                              justifyContent: 'center',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '9px',
                              border: 'none',
                              borderRadius: '7px',
                              background: COLORS.primary,
                              color: '#fff',
                              cursor: 'pointer',
                              opacity: (
                                isUpdating ||
                                selectedStatuses[order.id] === currentStatus
                              ) ? 0.55 : 1
                            }}
                          >
                            {isUpdating
                              ? <RefreshCw size={14} className="animate-spin" />
                              : <Check size={14} />}
                            {isUpdating ? 'Saving...' : 'Save Status'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          !ordersError && (
            <div style={{
              textAlign: 'center',
              padding: '35px',
              color: mutedColor
            }}>
              <ShoppingCart size={32} />
              <p>No marketplace orders found.</p>
            </div>
          )
        )}
      </section>

      {/* Contact messages submitted by buyers and sellers. */}
      <section className="admin-card" style={cardStyle}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px'
        }}>
          <div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '9px',
              marginBottom: '5px'
            }}>
              <MessageSquare size={20} color={isDark ? '#b8d3c0' : COLORS.primary} />
              <h3 style={{ margin: 0, fontSize: '17px' }}>
                Contact Messages
              </h3>
            </div>
            <p className="admin-muted" style={{ margin: 0, fontSize: '12px' }}>
              View and manage queries and feedback from buyers and sellers.
            </p>
          </div>

          <button
            onClick={fetchContactMessages}
            disabled={messagesLoading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              border: `1px solid ${borderColor}`,
              background: cardBackground,
              color: isDark ? '#b8d3c0' : COLORS.primary,
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={15} />
            {messagesLoading ? 'Refreshing...' : 'Refresh Messages'}
          </button>
        </div>

        {messagesError && (
          <div style={{
            padding: '13px',
            background: isDark ? '#432d2a' : COLORS.redSoft,
            color: isDark ? '#e2aaa2' : '#a34e42',
            borderRadius: '8px',
            marginBottom: '15px'
          }}>
            {messagesError}
          </div>
        )}

        {messagesLoading ? (
          <div style={{
            textAlign: 'center',
            padding: '30px',
            color: isDark ? '#b8d3c0' : COLORS.primary
          }}>
            <RefreshCw size={25} className="animate-spin" />
            <p>Loading contact messages...</p>
          </div>
        ) : contactMessages.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table" style={{ minWidth: '850px' }}>
              <thead>
                <tr>
                  {['Sender', 'Email', 'User Type', 'Subject', 'Date', 'Status', 'Actions'].map(item => (
                    <th key={item}>{item}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {contactMessages.map(message => (
                  <tr key={message.id}>
                    <td><strong>{message.full_name}</strong></td>
                    <td>{message.email}</td>
                    <td><StatusBadge status={message.user_type} /></td>
                    <td>{message.subject}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {formatDate(message.created_at)}
                    </td>
                    <td><StatusBadge status={message.status} /></td>
                    <td>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '7px'
                      }}>
                        <button
                          onClick={() => setSelectedMessage(message)}
                          title="View message"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '8px 10px',
                            border: 'none',
                            borderRadius: '7px',
                            background: isDark ? '#263c31' : COLORS.greenSoft,
                            color: isDark ? '#b8d3c0' : COLORS.primary,
                            cursor: 'pointer'
                          }}
                        >
                          <Eye size={14} />
                          View
                        </button>

                        <select
                          value={message.status}
                          disabled={updatingMessageId === message.id}
                          onChange={event =>
                            updateContactMessageStatus(message.id, event.target.value)
                          }
                          className="admin-input"
                          style={{ fontSize: '11px', padding: '8px' }}
                        >
                          <option value="new">New</option>
                          <option value="read">Read</option>
                          <option value="replied">Replied</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '35px',
            color: mutedColor
          }}>
            <Mail size={32} />
            <p>No contact messages received yet.</p>
          </div>
        )}
      </section>

      {/* Selected contact message details. */}
      {selectedMessage && (
        <div
          onClick={() => setSelectedMessage(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1000
          }}
        >
          <div
            onClick={event => event.stopPropagation()}
            className="admin-card"
            style={{
              borderRadius: '16px',
              padding: '25px',
              width: '100%',
              maxWidth: '550px',
              maxHeight: '85vh',
              overflowY: 'auto'
            }}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '20px'
            }}>
              <h3 style={{ margin: 0 }}>
                Contact Message
              </h3>

              <button
                onClick={() => setSelectedMessage(null)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: textColor,
                  cursor: 'pointer'
                }}
              >
                <X size={21} />
              </button>
            </div>

            <p><strong>Name:</strong> {selectedMessage.full_name}</p>
            <p><strong>Email:</strong> {selectedMessage.email}</p>
            <p><strong>User Type:</strong> {selectedMessage.user_type}</p>
            <p><strong>Subject:</strong> {selectedMessage.subject}</p>
            <p><strong>Date:</strong> {formatDate(selectedMessage.created_at)}</p>

            <div className="admin-subcard" style={{ marginTop: '15px' }}>
              <strong>Message:</strong>
              <p style={{
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                lineHeight: 1.7,
                marginBottom: 0
              }}>
                {selectedMessage.message}
              </p>
            </div>

            <a
              href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(selectedMessage.email)}&su=${encodeURIComponent(`Re: ${selectedMessage.subject}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                marginTop: '18px',
                background: COLORS.primary,
                color: '#fff',
                borderRadius: '8px',
                textDecoration: 'none',
                fontWeight: 600
              }}
            >
              <Mail size={16} />
              Reply by Email
            </a>
          </div>
        </div>
      )}

      {/* Recent orders summary. */}
      <section className="admin-card" style={cardStyle}>
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ margin: '0 0 5px', fontSize: '17px' }}>
            Recent Orders Summary
          </h3>
          <p className="admin-muted" style={{ margin: 0, fontSize: '12px' }}>
            Latest marketplace transactions
          </p>
        </div>

        {dashboard?.recent_orders?.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table" style={{ minWidth: '650px' }}>
              <thead>
                <tr>
                  {['Order ID', 'Buyer', 'Date', 'Amount', 'Order Status', 'Payment'].map(item => (
                    <th key={item}>{item}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {dashboard.recent_orders.map(order => (
                  <tr key={order.id}>
                    <td><strong>{order.order_number}</strong></td>
                    <td>{order.buyer_name || 'N/A'}</td>
                    <td>{formatDate(order.created_at)}</td>
                    <td><strong>{formatPrice(order.total_amount)}</strong></td>
                    <td><StatusBadge status={order.status} /></td>
                    <td><StatusBadge status={order.payment_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{
            textAlign: 'center',
            padding: '25px',
            color: mutedColor
          }}>
            No recent orders found.
          </div>
        )}
      </section>

      {/* Admin footer. */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        color: mutedColor,
        fontSize: '12px',
        paddingBottom: '20px'
      }}>
        <ShieldCheck size={16} color={isDark ? '#b8d3c0' : COLORS.primary} />
        MarketSphere Administration · Secure Admin Access
      </div>
    </div>
  )
}

export default AdminDashboard
