# FoodWagon — Multi-Restaurant Food Delivery Web Application

A full-stack **MERN** multi-vendor food delivery platform featuring geolocation-based nearby restaurant discovery, strictly isolated restaurant profiles/menus/orders, smart profile-synced delivery addresses, **dynamic UPI / QR code payments**, and role-based dashboards for **Customers**, **Restaurant Owners**, and **Admins**.

- **Live Frontend:** [https://foodwagon-app.vercel.app](https://foodwagon-app.vercel.app)
- **Repository:** [https://github.com/Ad2iti2003/food_delivery_web](https://github.com/Ad2iti2003/food_delivery_web)

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Material UI (MUI v7), Emotion, React Router v7, Axios, React Context API, `react-slick` |
| **Backend** | Node.js, Express 5, Mongoose 8 |
| **Database** | MongoDB |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, role & ownership middleware |
| **Media Uploads** | `multer` (local `/uploads` static serving) |
| **Payments** | Dynamic UPI QR (`qrcode` + NPCI `upi://pay` URI spec), Cash on Delivery |
| **Location & Maps** | Browser Geolocation API, OpenStreetMap Nominatim Geocoding, Haversine distance filtering |
| **Deployment** | Vercel (Frontend) |

---

## Implemented Features

### Authentication & Role-Based Access Control
- Signup and login with **JWT** authentication and **bcryptjs** password hashing.
- Three isolated roles: **Customer (`user`)**, **Restaurant Owner (`restaurant`)**, and **Admin (`admin`)**.
- Protected frontend routes and Express middleware enforcing role checks and per-resource ownership so restaurants cannot view or modify another restaurant's profile, menu, or orders.
- Automatic redirects keeping restaurant accounts inside `/restaurant/*` instead of customer `/profile` or `/my-orders`.

### Geolocation-Based Nearby Restaurant Discovery
- Search restaurants and menu items by **city, area, pincode, cuisine, or restaurant name**, or detect location via **GPS (Use Current Location)**.
- Backend Haversine distance filtering (`GET /api/restaurant/nearby`) with configurable radius (`5 km` – `100 km`), returning restaurants sorted nearest-first with their attached menu items.
- Friendly empty-state fallback with a **Create Restaurant Profile** button (pre-selecting `role=restaurant` and pre-filling the searched location) when no restaurants are available nearby.
- Dedicated restaurant detail pages (`/restaurants/:id`) showing storefront profile, full address, opening hours, contact details, and full menu with **Add to Cart**.

### Multi-Vendor Restaurant Panel (`/restaurant`)
- **Separate Restaurant Profile & Store Address:** Each owner is uniquely linked (`owner: unique`) to one restaurant profile with business email/phone, cuisine, opening hours, logo upload, coordinates (`latitude`/`longitude`), and structured store/pickup address (`address`, `landmark`, `city`, `state`, `pincode`) — completely separate from customer delivery addresses.
- **Independent Menu Management:** Owners can **add, edit, search, filter by category, and delete** only their own menu items (with image upload, price, description, category, and Veg/Non-Veg labels).
- **Isolated Order Management:** Multi-restaurant customer carts are **automatically split server-side** into separate orders (one per restaurant with DB-verified totals), so each restaurant sees and updates status (`Pending → Preparing → Out for Delivery → Delivered / Cancelled`) only for its own orders.

### Customer Experience
- Home discovery page displaying live API restaurants, nearby menu items, categories, and cart badges.
- Shopping cart powered by **React Context API** with quantity controls and per-item restaurant attribution.
- **Profile-Synced Checkout Addresses:** Automatically fetches saved delivery addresses from the customer's MongoDB profile, pre-selects the **default address**, supports switching/setting a default, adding new addresses inline, and auto-filling with **current GPS location**.
- Customer Profile (`/profile`) for managing personal details, saved delivery addresses, saved payment methods (UPI/Card with primary selection), and order history (`/my-orders`) displaying restaurant pickup address, delivery address, payment status, and UTR reference.

### Dynamic UPI / QR Code Payments
- Generates scannable **dynamic UPI QR codes** server-side using `qrcode` and the standard **NPCI `upi://pay`** deep-link spec (no external gateway API keys required).
- Embeds authoritative server-calculated order totals, unique transaction references (`FW...`), and a **10-minute expiry timer**.
- Includes copyable UPI ID, **Open in UPI App** mobile deep-link button (Google Pay, PhonePe, Paytm, BHIM), UTR reference submission (`Awaiting Verification`), cancellation handling (`Failed`), `₹1` QR verification option for saving payment methods, and **Cash on Delivery**.

### Admin Dashboard (`/admin`)
- Live platform stats: **Total Users**, **Total Restaurants**, **Total Orders**, and **Delivered Revenue**.
- Tabs for **Recent Orders**, **All Users** (view/delete), and **All Orders** (with restaurant attribution and status updates).
- One-click **Mark Paid** and **Reject** controls to verify submitted UPI QR payments.

---

## Project Structure

```text
food_delivery_web/
├── backend/
│   ├── controllers/
│   │   ├── authController.js
│   │   └── restaurantController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── roleMiddleware.js
│   ├── models/
│   │   ├── Menu.js
│   │   ├── Order.js
│   │   ├── Restaurant.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── menuRoutes.js
│   │   ├── orderRoutes.js
│   │   ├── paymentRoutes.js
│   │   ├── recommendRoutes.js
│   │   ├── restaurantRoutes.js
│   │   └── userRoutes.js
│   ├── uploads/                 # Uploaded restaurant & menu images
│   ├── .env.example
│   ├── createAdmin.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── Components/
│   │   │   ├── profile/         # AccountDetails, MyAddresses, MyOrders, Payments
│   │   │   ├── FeaturedRestaurants.js
│   │   │   ├── Hero.js
│   │   │   ├── Navbar.js
│   │   │   ├── PopularItems.js
│   │   │   ├── Profile.js
│   │   │   ├── ProtectedRoute.js
│   │   │   └── UpiQrDialog.js
│   │   ├── Context/
│   │   │   └── CartContext.js
│   │   ├── pages/
│   │   │   ├── AdminDashboard.js
│   │   │   ├── Cart.js
│   │   │   ├── Home.js
│   │   │   ├── Login.js
│   │   │   ├── Menu.js
│   │   │   ├── MyOrders.js
│   │   │   ├── Register.js
│   │   │   ├── Restaurant.js
│   │   │   ├── RestaurantDashboard.js
│   │   │   ├── RestaurantMenu.js
│   │   │   ├── RestaurantOrders.js
│   │   │   └── RestaurantProfile.js
│   │   ├── App.js
│   │   └── config.js            # Central API_BASE_URL configuration
│   ├── package.json
│   └── vercel.json              # SPA fallback rewrite rules
└── README.md
```

---

## API Overview

| Group | Method & Endpoint | Access | Description |
| --- | --- | --- | --- |
| **Auth** | `POST /api/auth/register` | Public | Register customer or restaurant owner (auto-creates restaurant profile) |
| | `POST /api/auth/login` | Public | Authenticate user and return JWT + role + `restaurantId` |
| **User** | `GET /api/user/me` | Auth | Get logged-in user profile, saved addresses & payment methods |
| | `PUT /api/user/update/:id` | Owner/Admin | Update user profile details or addresses |
| | `POST /api/user/addresses` | Auth | Add delivery address (optional `setAsDefault`) |
| | `PUT /api/user/addresses/:addressId/default` | Auth | Set default delivery address |
| | `DELETE /api/user/addresses/:addressId` | Auth | Delete saved delivery address |
| **Restaurant** | `GET /api/restaurant/nearby` | Public | Fetch nearby restaurants & menu items (`lat`, `lng`, `radiusKm`, `q`, `city`) |
| | `GET /api/restaurant` | Public | List all restaurants |
| | `GET /api/restaurant/:id` | Public | Get single restaurant profile |
| | `GET /api/restaurant/:id/menu` | Public | Get menu items for a specific restaurant |
| | `GET / POST / PUT /api/restaurant/my-profile` | Restaurant | Manage logged-in owner's restaurant profile, image & address |
| **Menu** | `GET /api/menu` | Public | List all menu items with populated restaurant info |
| | `GET /api/menu/my-menu` | Restaurant | Get logged-in restaurant's own menu items |
| | `POST /api/menu` | Restaurant | Add menu item (with optional image upload) |
| | `PUT /api/menu/:id` | Owner | Update own menu item |
| | `DELETE /api/menu/:id` | Owner | Delete own menu item |
| **Orders** | `POST /api/orders` | Auth | Place order (auto-splits multi-restaurant carts per restaurant) |
| | `GET /api/orders/my-orders` | Auth | Get logged-in customer's orders |
| | `GET /api/orders/restaurant-orders` | Restaurant | Get orders strictly for logged-in restaurant |
| | `GET /api/orders/all` | Admin | Get all platform orders |
| | `PUT /api/orders/:id/status` | Owner/Admin | Update order status |
| **Payments** | `GET /api/payment/config` | Public | Get public UPI merchant configuration |
| | `POST /api/payment/upi/create-qr` | Auth | Generate expiring dynamic UPI QR code from server-computed total |
| | `POST /api/payment/upi/confirm` | Auth | Submit UTR reference number (`Awaiting Verification`) |
| | `POST /api/payment/upi/cancel` | Auth | Mark pending UPI order payment as `Failed` |
| | `PUT /api/payment/upi/verify-status/:orderId` | Admin | Verify (`Paid`) or reject (`Failed`) submitted UPI payment |
| | `GET /api/payment/methods` | Auth | List saved payment methods |
| | `POST /api/payment/save-method` | Auth | Save UPI ID or card reference |
| | `PUT /api/payment/set-primary/:methodId` | Auth | Set primary payment method |
| | `DELETE /api/payment/delete-method/:methodId` | Auth | Remove saved payment method |
| **Admin** | `GET /api/admin/stats` | Admin | Dashboard counts, revenue & recent orders |
| | `GET /api/admin/users` | Admin | List all users |
| | `DELETE /api/admin/users/:id` | Admin | Delete user |
| | `GET /api/admin/orders` | Admin | List all orders with restaurant attribution |
| | `PUT /api/admin/orders/:id` | Admin | Update order status |
| **Recommend** | `POST /api/recommend` | Public | Simple static dish-pairing recommendation stub |

---

## Local Setup

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB (running locally on port `27017` or a MongoDB Atlas URI)

### 1. Clone the repository
```bash
git clone https://github.com/Ad2iti2003/food_delivery_web.git
cd food_delivery_web
```

### 2. Configure & start the Backend
Copy `backend/.env.example` to `backend/.env` and update values:

```env
MONGO_URI=mongodb://127.0.0.1:27017/food_delivery_web
PORT=5000
JWT_SECRET=your_jwt_secret_here

# Dynamic UPI / QR Payment Configuration
UPI_ID=yourmerchant@upi
UPI_MERCHANT_NAME=FoodWagon
```

Install dependencies and run:
```bash
cd backend
npm install
npm start
```
The backend runs at `http://localhost:5000`.

### 3. Start the Frontend
In a second terminal:
```bash
cd frontend
npm install
npm start
```
The frontend runs at `http://localhost:3000`.

In development, [frontend/src/config.js](frontend/src/config.js) automatically targets `http://localhost:5000`. In production builds, set `REACT_APP_API_URL` to your deployed backend URL (or leave blank for same-origin `/api/*`).

---

## Deployment

- **Frontend (Vercel):** Deployed with root directory `frontend/`, build command `npm run build`, output directory `build/`, and SPA rewrites via [frontend/vercel.json](frontend/vercel.json).
- **Backend & Database:** To connect the live frontend to a production backend:
  1. Provision a **MongoDB Atlas** cluster and obtain a `mongodb+srv://...` URI.
  2. Deploy `backend/` to a Node hosting platform (e.g., Render, Railway, or Vercel) with `MONGO_URI`, `JWT_SECRET`, `UPI_ID`, and `UPI_MERCHANT_NAME`.
  3. Set `REACT_APP_API_URL` in Vercel **Environment Variables** to your live backend URL and redeploy.

---

## Planned / Future Enhancements
- Cloud image storage (**Cloudinary**) to replace local disk `multer` uploads for persistent serverless deployments
- AI-powered natural language food search (e.g., *"spicy Chinese food under ₹300"*)
- Sentiment analysis on customer reviews
- Dynamic pricing / discount prediction
- AI food assistant chatbot
- Automated UPI payment webhook verification (note: `razorpay` remains installed in `backend/package.json` but is unused in the active checkout flow)
