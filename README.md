# TRiPSPHERE — Full-Stack Travel Planning Platform

**Discover the World. Plan Your Journey. Make Memories.**

TRiPSPHERE is a complete, responsive full-stack travel planning application built with **HTML5, CSS3, Vanilla JavaScript**, **Node.js**, **Express.js**, and **MongoDB / Mongoose**.

---

## Core Features

- **62 Curated Destinations**: 40 Indian destinations across 16 states & UTs (with signature highlights for Manali, Kashmir, Darjeeling, Araku Valley, Coorg, and Munnar) plus 22 international escapes across Asia, Europe, Oceania, and Africa.
- **Destination Explorer & Detail Guides**: Live search with suggestions, state/country/region/category/budget filters, popularity & INR budget sorting, traveler reviews, and optional live weather via OpenWeatherMap.
- **Smart Trip Planner**: Personalized day-wise itinerary generator using destination-specific attractions and travel preferences, with full inline activity editing, saving, updating, and deletion.
- **Smart INR Budget Calculator**: Real-time calculation across Accommodation, Food, Transportation, Activities, Shopping, and Other categories, per-person breakdown, remaining budget status, and international currency conversion.
- **User Authentication & RBAC**: Bcrypt password hashing, signed JWT authentication (HttpOnly Secure SameSite=None Partitioned cookies + Bearer header support), duplicate email checks, protected routes, and role-based Admin Dashboard.
- **Personal Travel Hub**: Wishlist management, My Trips Dashboard (upcoming vs completed trips, budget summaries), and per-trip interactive Packing Checklists across 7 categories.
- **Admin Dashboard**: Add, edit, and delete destinations, inspect category distributions, view registered users (without password hashes), monitor trip statistics, and moderate reviews.

---

## Project Structure

```text
TripSphere/
├── frontend/
│   ├── index.html
│   ├── explore-india.html
│   ├── explore-world.html
│   ├── destination.html
│   ├── planner.html
│   ├── my-trips.html
│   ├── wishlist.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── css/
│   │   ├── style.css
│   │   ├── animations.css
│   │   └── responsive.css
│   └── js/
│       ├── api.js
│       ├── app.js
│       ├── auth.js
│       ├── destinations.js
│       ├── planner.js
│       ├── budget.js
│       ├── wishlist.js
│       └── dashboard.js
├── backend/
│   ├── config/
│   │   ├── database.js
│   │   └── store.js
│   ├── data/
│   │   └── seedDestinations.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Destination.js
│   │   ├── Trip.js
│   │   ├── Wishlist.js
│   │   ├── Review.js
│   │   └── Checklist.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── destinationController.js
│   │   ├── tripController.js
│   │   ├── wishlistController.js
│   │   └── extraController.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── destinationRoutes.js
│   │   ├── tripRoutes.js
│   │   ├── wishlistRoutes.js
│   │   └── extraRoutes.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── adminMiddleware.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── server.ts
├── .env.example
└── .gitignore
```

---

## REST API Endpoints

| Domain | Endpoints |
| :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/auth/admin-status`, `POST /api/auth/claim-admin` |
| **Destinations** | `GET /api/destinations`, `GET /api/destinations/:id`, `POST /api/destinations` (admin), `PUT /api/destinations/:id` (admin), `DELETE /api/destinations/:id` (admin) |
| **Trips** | `POST /api/trips`, `GET /api/trips`, `GET /api/trips/:id`, `PUT /api/trips/:id`, `DELETE /api/trips/:id` |
| **Wishlist** | `GET /api/wishlist`, `POST /api/wishlist`, `DELETE /api/wishlist/:id` |
| **Checklist** | `GET /api/checklists/:tripId`, `POST /api/checklists/:tripId`, `PUT /api/checklists/:tripId`, `DELETE /api/checklists/:tripId` |
| **Reviews** | `GET /api/reviews/:destinationId`, `POST /api/reviews/:destinationId`, `DELETE /api/reviews/:id` (admin) |
| **Admin & Utilities** | `GET /api/admin/stats` (admin), `GET /api/weather?city=...`, `GET /api/exchange-rates`, `GET /api/health` |

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure:
   - `MONGO_URI` (MongoDB Atlas connection string — if left blank, TripSphere runs with automatic local JSON persistence for offline demos).
   - `JWT_SECRET` (long random secret string).
   - Optional: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `WEATHER_API_KEY`, `EXCHANGE_RATE_API_KEY`.
3. Start the server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.

---

## Cloud Deployment Guide

### 1. MongoDB Atlas
1. Create a free M0 cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow network access for your Render backend IP range.
3. Copy your SRV connection string into `MONGO_URI`. On first startup, `backend/config/database.js` automatically seeds all 62 destinations into the `destinations` collection.

### 2. Backend Hosting (Render)
1. Push this repository to GitHub (confirm `.env` is ignored by `.gitignore`).
2. Create a **New Web Service** on [Render](https://render.com) connected to your GitHub repo.
3. Set Root Directory to `backend`, Build Command to `npm install`, Start Command to `npm start`.
4. Add Environment Variables: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your Netlify URL), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optionally `WEATHER_API_KEY`.

### 3. Frontend Hosting (Netlify)
1. Create a new site on [Netlify](https://www.netlify.com) from the same GitHub repository.
2. Set Publish Directory to `frontend` (and copy `src/assets/images` to `frontend/assets/images` or host full-stack directly from Render).
3. If hosting frontend separately from backend, set `window.TRIPSPHERE_API_BASE = 'https://your-render-service.onrender.com'` in a `<script>` tag before the page module script.
