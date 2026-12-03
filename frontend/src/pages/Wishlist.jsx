
import { Link } from 'react-router-dom'
import { Heart, ShoppingCart, Trash2 } from 'lucide-react'
import { useStore } from '../context/StoreContext.jsx'

function Wishlist() {
  // Get shared wishlist and cart functions.
  const {
    wishlist,
    toggleWishlist,
    addToCart
  } = useStore()

  // Handle adding a wishlist product to the cart.
  const handleAddToCart = (product) => {
    const result = addToCart(product)

    if (result === 'already-added') {
      alert('This product is already in your cart.')
      return
    }

    if (result) {
      alert('Product added to your cart.')
      return
    }

    alert('Please login or register to add products to your cart.')
  }

  // Remove a product from the wishlist.
  const handleRemove = (product) => {
    toggleWishlist(product)
  }

  return (
    <main className="mx-auto min-h-screen max-w-[1200px] px-6 py-16">

      {/* Wishlist heading */}
      <div className="mb-10">
        <p className="text-sm uppercase tracking-widest text-[#96703b]">
          Your favourites
        </p>

        <h1 className="mt-2 font-display text-4xl font-semibold text-[#202820] dark:text-[#f5f3ed]">
          My Wishlist
        </h1>

        <p className="text-[#454F48] dark:text-gray-500">
          Products you love, saved in one place.
        </p>
      </div>

      {/* Empty wishlist */}
      {wishlist.length === 0 ? (
        <section className="py-16 text-center">
          <Heart size={50} className="mx-auto text-gray-400" />

          <h2 className="mt-5 text-2xl font-semibold text-[#202820] dark:text-[#f5f3ed]">
            Your wishlist is empty
          </h2>

          <p className="mt-3 text-gray-500 dark:text-gray-600">
            Save your favourite products and find them here.
          </p>

          <Link to="/shop" className="primary-button mt-7 inline-flex">
            Explore Products
          </Link>
        </section>
      ) : (
        /* Wishlist product cards */
        <section className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {wishlist.map(product => (
            <article
              key={product.id}
              className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#202820]"
            >
              <Link to={`/product/${product.id}`}>
                <img
                  src={product.image}
                  alt={product.name}
                  className="h-64 w-full object-cover"
                />
              </Link>

              <div className="p-5">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {product.category}
                </p>

                <h2 className="mb-2 line-clamp-2 text-lg font-semibold text-gray-900 dark:text-white">
                  {product.name}
                </h2>

                <p className="mt-3 text-lg font-semibold text-[#28584b] dark:text-[#f5f3ed]">
                  ₹{Number(product.price).toLocaleString('en-IN')}
                </p>

                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => handleAddToCart(product)}
                    className="primary-button flex flex-1 items-center justify-center gap-2"
                  >
                    <ShoppingCart size={17} />
                    Add to Cart
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemove(product)}
                    aria-label={`Remove ${product.name} from wishlist`}
                    className="flex items-center justify-center rounded-lg border border-gray-300 px-4 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  )
}

export default Wishlist
