# 🎉 LocalFest — Hyperlocal Event Booking Platform

India's premier event discovery and ticketing platform for tier-2 and tier-3 cities.

## Architecture

```
localfest-backend/     Node.js + Express + MongoDB REST API
localfest-frontend/    React 18 + Vite + TailwindCSS SPA
```

---

## 🚀 Quick Start

### 1. Backend Setup

```bash
cd localfest-backend
npm install
cp .env.example .env
# Fill in all values in .env
npm run dev
```

### 2. Frontend Setup

```bash
cd localfest-frontend
npm install
cp .env.example .env.local
# Set VITE_API_URL=http://localhost:5000
npm run dev
```

---

## 🔧 Environment Variables

### Backend `.env`
| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_ACCESS_SECRET` | Min 32-char random string for access tokens |
| `JWT_REFRESH_SECRET` | Min 32-char random string for refresh tokens |
| `CLOUDINARY_*` | Cloudinary credentials for image hosting |
| `RAZORPAY_KEY_ID` | Razorpay test/live key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret |
| `SMTP_*` | SendGrid or SMTP email credentials |
| `ENCRYPTION_KEY` | 32-byte hex key for AES-256 bank detail encryption |

Generate encryption key:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 📦 Tech Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js 4.x
- **Database**: MongoDB + Mongoose (2dsphere geo indexing)
- **Auth**: JWT (access + refresh token rotation, httpOnly cookies)
- **Payments**: Razorpay (HMAC-SHA256 signature verification)
- **Email**: Nodemailer + SendGrid
- **Storage**: Cloudinary (CDN delivery)
- **Jobs**: node-cron (event reminders, mark completed, popularity scores)
- **Security**: Helmet, CORS, rate-limiter, express-mongo-sanitize, XSS sanitization
- **Logging**: Winston + Morgan

### Frontend
- **Framework**: React 18 + Vite
- **Styling**: TailwindCSS v3 (no component library)
- **Routing**: React Router v6 (lazy loading)
- **Server State**: TanStack Query (React Query)
- **Client State**: Zustand
- **Forms**: React Hook Form + Zod validation
- **HTTP**: Axios with auto token refresh interceptor
- **Animation**: Framer Motion
- **Maps**: Leaflet + OpenStreetMap (free, no API key)
- **Icons**: Lucide React

---

## 🏗️ Database Indexes

The following indexes are automatically created:
- `Event.venue.coordinates` — 2dsphere (geo queries)
- `Event` — full-text on title, tags, description, venue.name
- `Event` — compound on (status, startDate), (city, category, status)
- `Booking` — compound on (user, createdAt), (event, paymentStatus)
- `User.email` — unique index

---

## 💳 Payment Flow

1. User selects tickets → `POST /api/bookings/initiate` creates Razorpay order
2. Frontend opens Razorpay checkout
3. On payment → `POST /api/bookings/verify` verifies HMAC-SHA256 signature
4. If valid → MongoDB transaction decrements ticket quantities atomically
5. QR codes generated per ticket, booking confirmed
6. Confirmation email + in-app notification sent

---

## 👥 User Roles

| Role | Access |
|------|--------|
| `attendee` | Browse, book tickets, reviews, wishlist |
| `organizer` | Create events, analytics, check-in, payouts |
| `admin` | Full platform management, approve events/organizers |

### Creating Admin User
```javascript
// In MongoDB shell or compass
db.users.updateOne(
  { email: "admin@localfest.in" },
  { $set: { role: "admin", isEmailVerified: true } }
)
```

---

## 🗂️ API Reference

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | — | Register new user |
| POST | `/auth/verify-email` | — | Verify OTP |
| POST | `/auth/login` | — | Login |
| GET | `/events` | Optional | Discover events (geo/filters) |
| GET | `/events/featured` | — | Featured events |
| GET | `/events/:slug` | Optional | Event detail |
| POST | `/bookings/initiate` | ✓ | Create Razorpay order |
| POST | `/bookings/verify` | ✓ | Verify payment |
| GET | `/organizer/dashboard` | Organizer | Stats overview |
| POST | `/organizer/events` | Organizer | Create event |
| POST | `/organizer/events/:id/check-in` | Organizer | QR check-in |
| GET | `/admin/dashboard` | Admin | Platform stats |
| PUT | `/admin/events/:id/approve` | Admin | Approve event |

---

## 🚢 Deployment

### Backend → Railway or Render
```bash
# Set all env vars in platform dashboard
# Build command: npm install
# Start command: npm start
```

### Frontend → Vercel
```bash
npm run build
# Deploy dist/ folder
# Set VITE_API_URL to backend URL
```

### MongoDB → Atlas
1. Create free M0 cluster
2. Whitelist all IPs (0.0.0.0/0) or your server IP
3. Copy connection string to MONGODB_URI

---

## 🔐 Security Checklist

- [x] Passwords hashed with bcryptjs (12 salt rounds)
- [x] JWT access tokens (15min) + httpOnly refresh tokens (7d)
- [x] Refresh token rotation on every use
- [x] HMAC-SHA256 Razorpay signature verification
- [x] MongoDB injection prevention (express-mongo-sanitize)
- [x] XSS sanitization on rich text (xss package)
- [x] Bank details AES-256 encrypted at rest
- [x] Rate limiting (100/15min global, 5/15min auth)
- [x] Helmet.js security headers
- [x] CORS whitelist
- [x] File upload validation (type + size)
- [x] Input validation on all endpoints (express-validator)
- [x] Admin role double-checked in middleware

---

## 📊 Platform Fee Structure

- **Free events**: ₹0 platform fee
- **Paid events**: 5% of ticket price (organizer receives 95%)
- **Payout**: Manual by admin after event completion

---

## 🛠️ Development Notes

- All API responses follow `{ success, message, data, pagination }` format
- Geo queries require lat/lng or fallback to city name
- Events must be submitted by organizer → approved by admin before going live
- QR codes are unique per ticket: `LF-{eventId}-{bookingId}-{index}-{hash}`
- Popularity score recalculated every 6 hours via cron

---

## 📝 License

MIT License — LocalFest © 2025
