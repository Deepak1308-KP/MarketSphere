
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Store,
  ShieldCheck,
  HeartHandshake,
  Users,
  Package,
  Truck,
  ShoppingBag
} from 'lucide-react'

function About() {
  return (
    <main className="about-page">

      {/* Hero section */}
      <section className="about-hero">
        <div className="about-hero-content">
          <span className="about-kicker">THE STORY OF MARKETSPHERE</span>

          <h1>
            Discover better.
            <br />
            <em>Live beautifully.</em>
          </h1>

          <p>
            A marketplace where independent sellers, thoughtful products,
            and everyday discoveries come together. Find everything you love
            in one convenient place.
          </p>

          <Link to="/shop" className="about-primary-btn">
            Explore Marketplace <ArrowRight size={18} />
          </Link>

          <div className="about-hero-note">
            <span></span>
            THOUGHTFULLY CHOSEN. BETTER LIVING.
          </div>
        </div>

        {/* Your selected hero image */}
        <div className="about-hero-image">
 <img
  src="/images/about-hero.png"
  alt="MarketSphere products"
/>


          <div className="about-image-label">
            <ShoppingBag size={20} />
            <div>
              <strong>Everything in one place</strong>
              <span>Discover your next favourite</span>
            </div>
          </div>
          </div>
        
      </section>

      {/* Our story */}
      <section className="about-story">
        <div className="about-section-label">01 / OUR STORY</div>

        <div className="about-story-grid">
          <h2>
            Bringing good products and
            <em> great people together.</em>
          </h2>

          <div>
            <p>
              MarketSphere is built around a simple idea: shopping should
              connect people with products they love and sellers they can trust.
            </p>
            <p>
              We bring different categories and independent sellers together
              in one convenient marketplace, making it easier to discover,
              explore, and shop.
            </p>
            <p>
              Whether you are looking for something practical or special,
              MarketSphere makes every discovery meaningful.
            </p>
          </div>
        </div>
      </section>

      {/* Marketplace values */}
      <section className="about-values">
        <div className="about-section-heading">
          <span className="about-section-label">02 / WHAT WE BELIEVE</span>
          <h2>A better way to <em>discover.</em></h2>
          <p>The principles behind a marketplace designed for everyone.</p>
        </div>

        <div className="about-value-grid">
          <article className="about-value-card">
            <Store />
            <h3>Independent Sellers</h3>
            <p>Helping sellers showcase products and connect with customers.</p>
          </article>

          <article className="about-value-card">
            <ShieldCheck />
            <h3>Trust & Transparency</h3>
            <p>Clear product information and an organized shopping experience.</p>
          </article>

          <article className="about-value-card">
            <HeartHandshake />
            <h3>Customer First</h3>
            <p>Simple browsing and convenient shopping for every customer.</p>
          </article>

          <article className="about-value-card">
            <Users />
            <h3>One Community</h3>
            <p>Bringing buyers and sellers together in one marketplace.</p>
          </article>
        </div>
      </section>

      {/* Marketplace roles */}
      <section className="about-roles">
        <div className="about-section-heading">
          <span className="about-section-label">03 / ONE PLATFORM</span>
          <h2>Different roles. <em>One marketplace.</em></h2>
          <p>Every part of MarketSphere works together.</p>
        </div>

        <div className="about-role-grid">
          <article>
            <ShoppingBag />
            <span>01</span>
            <h3>For Buyers</h3>
            <p>Discover products, manage your wishlist and track your orders.</p>
            <Link to="/shop">Start exploring <ArrowUpRight size={16} /></Link>
          </article>

          <article>
            <Package />
            <span>02</span>
            <h3>For Sellers</h3>
            <p>Create listings, manage inventory and grow your store.</p>
            <Link to="/register">Join as a seller <ArrowUpRight size={16} /></Link>
          </article>

          <article>
            <Truck />
            <span>03</span>
            <h3>For Administrators</h3>
            <p>Manage marketplace activity and review product listings.</p>
            <Link to="/login">Administrator login <ArrowUpRight size={16} /></Link>
          </article>
        </div>
      </section>

      {/* Final call to action */}
      <section className="about-cta">
        <div>
          <span>YOUR NEXT DISCOVERY STARTS HERE</span>
          <h2>Find something <em>you love.</em></h2>
          <p>Explore a world of products from independent sellers.</p>
        </div>

        <Link to="/shop">
          Discover MarketSphere <ArrowRight size={18} />
        </Link>
      </section>
 {/* Premium MarketSphere footer */}
      <footer className="ms-footer">
        <div className="ms-footer-main">

          {/* Brand, tagline and social links */}
          <div className="ms-footer-brand">
            <Link to="/" className="ms-footer-logo">
              Market<span>Sphere</span>
            </Link>

            <p className="ms-footer-kicker">
              A MARKETPLACE FOR BETTER LIVING
            </p>

            <h2>
              Discover better.<br />
              <em>Shop thoughtfully.</em>
            </h2>

            {/* FOLLOW appears directly below the brand tagline */}
            <div className="ms-footer-follow">
              <h3>FOLLOW</h3>

              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noreferrer"
              >
                Instagram <ArrowUpRight size={14} />
              </a>

              <a
                href="https://www.pinterest.com/"
                target="_blank"
                rel="noreferrer"
              >
                Pinterest <ArrowUpRight size={14} />
              </a>

              <a
                href="https://www.facebook.com/"
                target="_blank"
                rel="noreferrer"
              >
                Facebook <ArrowUpRight size={14} />
              </a>
            </div>
          </div>

          {/* Explore links */}
          <div className="ms-footer-column">
            <h3>EXPLORE</h3>
            <Link to="/">Home</Link>
            <Link to="/shop">Shop</Link>
            <a href="/#marketplace" onClick={goToMarketplace}>
              Collections
            </a>
            <Link to="/about">About</Link>
          </div>

          {/* Account links */}
          <div className="ms-footer-column">
            <h3>ACCOUNT</h3>
            <Link to="/profile">My Profile</Link>
            <Link to="/orders">My Orders</Link>
            <Link to="/wishlist">Wishlist</Link>
            <Link to="/cart">Shopping Cart</Link>
          </div>

          {/* Support links */}
          <div className="ms-footer-column">
            <h3>SUPPORT</h3>
            <Link to="/contact">Contact Us</Link>
            <Link to="/contact">Send Feedback</Link>
            <Link to="/contact">Report an Issue</Link>
          </div>

        </div>

        {/* Copyright bottom bar */}
        <div className="ms-footer-bottom">
          <span>© 2026 DEEPAK K P. ALL RIGHTS RESERVED.</span>
          <span>MADE WITH CARE FOR MARKETSPHERE.</span>
        </div>
      </footer>
    </main>
  )
}

export default About
