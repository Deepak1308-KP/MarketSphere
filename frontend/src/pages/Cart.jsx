
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, Trash2, Plus, Minus } from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'

function Cart() {
  // Get shared cart data and functions.
  const { cart, updateCartQuantity, removeFromCart } = useStore()

  // Navigate to the checkout page.
  const navigate = useNavigate()

  // Calculate the cart subtotal.
  const subtotal = cart.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  )

  return (
    <main className="mx-auto max-w-[1200px] px-6 py-16">

      <p className="text-sm uppercase tracking-widest text-[#96703b]">
        Your shopping
      </p>

      <h1 className="mt-2 font-display text-4xl text-[#202820] dark:text-[#f5f3ed]">
  My Shopping Cart
</h1>

      {cart.length === 0 ? (
        // Empty cart message.
        <section className="py-16 text-center">
          <ShoppingBag size={48} className="mx-auto text-gray-400" />

          <h2 className="mt-5 text-2xl font-semibold text-[#202820] dark:text-[#f5f3ed]">
  Your cart is empty
</h2>

<p className="mt-3 text-gray-500 dark:text-gray-550">
  Discover something you love and add it to your cart.
</p>

          <Link to="/shop" className="primary-button mt-7 inline-flex">
            Continue Shopping
          </Link>
        </section>
      ) : (
        <div className="mt-10 grid gap-10 md:grid-cols-[1fr_340px]">

          {/* Cart product list */}
          <section className="space-y-6">
            {cart.map(item => (
              <article
                key={item.id}
                className="flex flex-col gap-5 border-b border-gray-200 pb-6 sm:flex-row"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-32 w-32 rounded-lg object-cover"
                />

                <div className="flex-1">
               <p className="text-sm text-gray-500 dark:text-gray-400">
  {item.category}
</p>

<h2 className="mt-1 text-lg font-semibold text-[#202820] dark:text-[#f5f3ed]">
  {item.name}
</h2>

                 <p className="mt-2 font-semibold text-[#202820] dark:text-[#f5f3ed]">
  ₹{Number(item.price).toLocaleString('en-IN')}
</p>

                  {/* Quantity controls */}
                  <div className="mt-4 flex items-center gap-3">
                    <button
                      onClick={() =>
                        updateCartQuantity(item.id, item.quantity - 1)
                      }
                      disabled={item.quantity <= 1}
                      aria-label="Decrease quantity"
                      className="rounded border p-2"
                    >
                      <Minus size={15} />
                    </button>

                    <span className="text-[#202820] dark:text-[#f5f3ed]">
  {item.quantity}
</span>

                    <button
                      onClick={() =>
                        updateCartQuantity(item.id, item.quantity + 1)
                      }
                      aria-label="Increase quantity"
                      className="rounded border p-2"
                    >
                      <Plus size={15} />
                    </button>

                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="ml-3 flex items-center gap-1 text-sm text-red-600"
                    >
                      <Trash2 size={16} />
                      Remove
                    </button>
                  </div>
                </div>

                <p className="font-semibold">
                  ₹{(Number(item.price) * item.quantity).toLocaleString('en-IN')}
                </p>
              </article>
            ))}
          </section>

        
{/* Order Summary - forced visible colors in both themes */}
<aside
  style={{
    backgroundColor: 'var(--summary-bg, #ffffff)',
    color: '#202820',
    border: '1px solid #b8b8b8',
    borderRadius: '12px',
    padding: '24px',
    height: 'fit-content'
  }}
  className="dark:!bg-[#202820] dark:!text-[#ffffff]"
>
  <h2 style={{ color: 'inherit', fontSize: '20px', fontWeight: '700' }}>
    Order Summary
  </h2>

  <div className="mt-6 flex justify-between">
    <span style={{ color: 'inherit', opacity: 0.85 }}>
      Subtotal
    </span>
    <span style={{ color: 'inherit', fontWeight: '600' }}>
      ₹{subtotal.toLocaleString('en-IN')}
    </span>
  </div>

  <div
    className="mt-4 flex justify-between border-t pt-4"
    style={{ borderColor: 'currentColor', fontWeight: '700' }}
  >
    <span style={{ color: 'inherit' }}>Total</span>
    <span style={{ color: 'inherit' }}>
      ₹{subtotal.toLocaleString('en-IN')}
    </span>
  </div>

  <button
    className="primary-button mt-7 w-full"
    onClick={() => navigate('/checkout')}
  >
    Proceed to Checkout
  </button>

  <Link
    to="/shop"
    className="mt-4 block text-center text-sm"
    style={{ color: 'inherit', opacity: 0.85 }}
  >
    Continue Shopping
  </Link>
</aside>

        </div>
      )}
    </main>
  )
}

export default Cart
