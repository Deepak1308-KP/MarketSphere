
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom'

import Home from './pages/Home.jsx'
import Shop from './pages/Shop.jsx'
import ProductDetails from './pages/ProductDetails.jsx'
import MarketplaceNavbar from './components/MarketplaceNavbar.jsx'
import Cart from './pages/Cart.jsx'
import Wishlist from './pages/Wishlist.jsx'
import Checkout from './pages/Checkout.jsx'
import Profile from './pages/Profile.jsx'
import Orders from './pages/Orders.jsx'
import Login from './pages/Login.jsx'
import BuyerDashboard from './pages/BuyerDashboard.jsx'
import SellerDashboard from './pages/SellerDashboard.jsx'
import SellerProducts from './pages/SellerProducts.jsx'
import SellerOrders from './pages/SellerOrders.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import About from './pages/About.jsx'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ContactUs from './pages/ContactUs'



// Shared layout for marketplace pages.
function MarketplaceLayout() {
  return (
    <>
      <MarketplaceNavbar />
      <Outlet />
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Homepage */}
        <Route path="/" element={<Home />} />

        {/* Shared marketplace layout */}
        <Route element={<MarketplaceLayout />}>
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/login" element={<Login />} />

          {/* Buyer Dashboard */}
          <Route path="/dashboard" element={<BuyerDashboard />} />

          {/* Seller Dashboard */}
          <Route path="/seller-dashboard" element={<SellerDashboard />} />
          <Route path="/seller-products" element={<SellerProducts />} />
          <Route path="/seller-orders" element={<SellerOrders />} />

          {/* Admin Dashboard */}
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
          <Route path="/about" element={<About />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/contact" element={<ContactUs />} />
        </Route>

        {/* Fallback for unknown URLs */}
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
