# MarketSphere – Multi-Vendor Marketplace

MarketSphere is a multi-vendor e-commerce platform where buyers can explore products, sellers can manage their stores, and administrators can manage marketplace activities.

## Technologies Used

**Frontend**
- React.js
- Vite
- Tailwind CSS
- JavaScript
- React Router
- Lucide React

**Backend**
- Python
- Flask
- Flask-CORS
- MySQL
- REST API

## Main Features

### Buyer
- User registration and login
- Email OTP verification
- Forgot password and password reset
- Browse and search approved products
- Product details and image gallery
- Shopping cart and wishlist
- Checkout with simulated payment options
- Order history
- Profile management
- Contact support

### Seller
- Seller registration and login
- Seller dashboard
- Create and manage products
- Upload multiple product images
- Manage product stock
- View seller orders
- Track store performance

### Admin
- Admin dashboard
- Manage users and sellers
- Block and unblock users
- Approve or reject products
- Manage orders
- View contact messages
- Manage contact message status
- Monitor marketplace activity

## Project Structure

```text
MarketSphere/
├── backend/
│   ├── app.py
│   ├── auth.py
│   ├── create_admin.py
│   ├── db.py
│   ├── decorators.py
│   ├── email_services.py
│   ├── orders.py
│   ├── products.py
│   ├── seller.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd MarketSphere
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment.

**Windows PowerShell:**

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your environment variables for MySQL and email services using the variable names required by the backend.

Create the MySQL database and configure its tables before starting the application.

Start the Flask server:

```bash
python app.py
```

Backend runs at:

`http://localhost:5000`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## Database

Database: MySQL

Database name: `marketsphere`

The application uses MySQL for persistent storage of users, seller profiles, products, orders, payments, inventory and other marketplace information.

Configure your database connection before running the backend.

## Security Notes

- Never commit `.env` files or passwords.
- Configure your own database credentials.
- Use your own email SMTP credentials.
- Do not publish real user or administrator passwords.

## Project Status

Developed as a full-stack multi-vendor marketplace project using React, Flask and MySQL.

