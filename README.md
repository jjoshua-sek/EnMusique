# Ecommerce_Project

A full-stack music marketplace where users can browse, search, and purchase albums and instruments — with a full admin dashboard for managing products, users, and orders.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, React Router, Context API, Axios |
| Backend | Node.js, Express 5 |
| Database | MySQL |
| Auth | Role-based access control, Two-Factor Authentication (Speakeasy + QR Code) |
| File Uploads | Multer |

## Features

**Storefront**
- Browse and search albums and instruments
- Filter instruments by type (guitar, piano, etc.)
- Add items to cart with quantity management
- Place orders and track order status/history
- Embedded music video previews on the shop page

**User Accounts**
- Sign up and log in with role-based access (admin / customer)
- Edit profile information (username, email, contact, address)
- Enable/disable two-factor authentication via TOTP QR code

**Admin Dashboard**
- Full CRUD for albums and instruments (with image uploads)
- User management — view, create, update roles, deactivate, or delete users
- Order management — update order status and payment status
- Audit log with filtering, search, and statistics
- Sales statistics and analytics

## Getting Started

### Prerequisites

- Node.js
- MySQL

### Setup

1. **Clone the repo**
   ```bash
   git clone https://github.com/jjoshua-sek/Ecommerce_Project.git
   cd Ecommerce_Project
   ```

2. **Set up the database**

   Create a MySQL database called `marketplace` and set up the required tables (albums, instruments, users, cart, orders, order_items, audit_log).

3. **Configure the backend**

   Update the database credentials in `backend/index.js` if needed:
   ```js
   host: "localhost",
   user: "root",
   password: "admin",
   database: "marketplace"
   ```

4. **Install dependencies**
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

5. **Run the app**
   ```bash
   # Terminal 1 — backend
   cd backend && npm start

   # Terminal 2 — frontend
   cd frontend && npm start
   ```

   The frontend runs on `http://localhost:3000` and the backend on `http://localhost:8800`.

## What I Learned

This project was built incrementally — starting from basic CRUD operations and growing into a full e-commerce platform. Key takeaways:

- Designing and consuming a REST API with Express and MySQL
- Implementing role-based authentication and two-factor authentication (TOTP)
- Managing client-side state across components using React Context API
- Handling file uploads (album covers, instrument images) with Multer
- Building an admin audit log system with statistics and filtering
- Structuring a full-stack app with separate frontend and backend concerns
