# ⚡ Short.ly — Production-Ready SaaS URL Shortener

A full-featured, Bitly-like URL shortener built with **Node.js + Express + MongoDB**. Upgraded from a basic C++ Crow prototype into a scalable SaaS with analytics, authentication, and a stunning dark-mode frontend.

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js 18+, Express 4 |
| Database | MongoDB + Mongoose |
| Cache | Redis (optional, graceful fallback) |
| Auth | JWT + bcryptjs |
| Analytics | geoip-lite + ua-parser-js |
| QR Codes | qrcode |
| Rate Limiting | express-rate-limit |
| Security | helmet, CORS |
| Frontend | Vanilla HTML/CSS/JS, Chart.js |

---

## ✨ Features

| Feature | Details |
|---------|---------|
| 🔗 URL Shortening | Base62 random 7-char codes |
| 🎯 Custom Aliases | `short.ly/my-brand` |
| ⏱️ Link Expiry | Auto-disables via TTL |
| 🔒 Password Protection | bcrypt-secured links |
| 📱 QR Code Generation | PNG download |
| 📊 Full Analytics | Geo, device, browser, time-series |
| 🌍 Geo-tracking | Country, city via geoip-lite |
| 📁 Bulk Shortening | CSV upload or JSON array |
| 🔐 JWT Auth | Register/Login with 7-day tokens |
| ⚡ Redis Caching | Sub-5ms redirects |
| 🛡️ Rate Limiting | Per-IP + per-route limits |
| 👑 Admin Panel | Global stats, user list, force-delete |
| 🌐 OG Preview | Fetch page title/image metadata |

---

## 📁 Project Structure

```
url-shortener-main/
├── .env                  # Environment variables (don't commit!)
├── .env.example          # Template
├── package.json
└── src/
    ├── server.js         # Entry point
    ├── app.js            # Express app + middleware
    ├── config/
    │   ├── db.js         # MongoDB connection
    │   └── redis.js      # Redis connection
    ├── models/
    │   ├── User.js       # User schema
    │   ├── Url.js        # URL schema (alias, expiry, password, OG)
    │   └── Click.js      # Analytics click events
    ├── services/
    │   ├── url.service.js        # Core shortening logic
    │   ├── analytics.service.js  # Stats aggregation
    │   ├── cache.service.js      # Redis wrapper
    │   ├── geo.service.js        # IP + UA parsing
    │   └── qr.service.js         # QR generation
    ├── controllers/      # Request handlers
    ├── routes/           # API route definitions
    ├── middleware/        # Auth, rate limit, validation, errors
    └── utils/            # base62, response helpers, logger
frontend/
    ├── index.html        # Landing page + shortener widget
    ├── auth.html         # Login / Register
    ├── dashboard.html    # User dashboard (links + analytics)
    ├── unlock.html       # Password-protected link gate
    ├── style.css         # Full design system (dark glassmorphism)
    ├── app.js            # Landing page logic
    ├── auth.js           # Auth logic
    └── dashboard.js      # Dashboard + charts
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- MongoDB running locally (`mongod`) OR MongoDB Atlas URI
- Redis (optional — set `REDIS_ENABLED=false` to skip)

### 1. Setup

```powershell
cd url-shortener-main

# Install dependencies
npm install

# Configure environment
copy .env.example .env
# Edit .env: set MONGODB_URI and JWT_SECRET
```

### 2. Start MongoDB

```powershell
# Windows — start MongoDB service
net start MongoDB

# Or with mongod directly
mongod --dbpath C:\data\db
```

### 3. Run the Server

```powershell
# Development (auto-reload)
npm run dev

# Production
npm start
```

Server starts at **http://localhost:3000**

---

## 🔌 API Reference

### Auth

```
POST /api/v1/auth/register    { name, email, password }
POST /api/v1/auth/login       { email, password }
GET  /api/v1/auth/me          [Bearer token]
```

### URLs

```
POST   /api/v1/urls           { longUrl, alias?, expiresAt?, password? }
GET    /api/v1/urls           [Bearer token] ?page=1&limit=10&search=
DELETE /api/v1/urls/:code     [Bearer token]
GET    /api/v1/urls/:code/qr
GET    /api/v1/urls/:code/preview
POST   /api/v1/urls/:code/verify-password  { password }
POST   /api/v1/urls/bulk      { urls: [] } OR multipart CSV
```

### Analytics

```
GET /api/v1/analytics/:code   [Bearer token] — returns full stats
```

### Admin (admin users only)

```
GET    /api/v1/admin/stats
GET    /api/v1/admin/users
DELETE /api/v1/admin/urls/:code
```

### Redirect

```
GET /:code  → 302 to long URL (cached in Redis)
```

---

## 🌐 Deployment

### Environment Variables (`.env`)

```env
PORT=3000
NODE_ENV=production
BASE_URL=https://yourdomain.com
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/urlshortener
JWT_SECRET=your_very_long_random_secret_here
JWT_EXPIRES_IN=7d
REDIS_ENABLED=true
REDIS_URL=redis://your-redis-host:6379
```

### Render.com

1. Connect your GitHub repo
2. Build command: `npm install`
3. Start command: `npm start`
4. Add environment variables in Render dashboard

### Railway / Vercel (Server)

```bash
# Railway
railway up

# Vercel (with express adapter)
vercel --prod
```

---

## 🔒 Security Features

- **Helmet.js** — HTTP security headers
- **CORS** — Configured origin whitelisting
- **Rate Limiting** — Auth: 10/15min, API: 60/min, Redirects: 300/min
- **bcrypt** — Password hashing (cost factor 12)
- **JWT** — Signed tokens with configurable expiry
- **Input Validation** — express-validator on all endpoints
- **SQL Injection** — Not applicable (MongoDB)
- **Sensitive data** — Passwords never returned in API responses

---

## 📊 Analytics Data

Each click records:
- IP address, Country, City, Region
- Browser name + version
- OS + Device type (desktop/mobile/tablet/bot)
- Referrer URL
- Unique visitor fingerprint (24h window)
- Timestamp

---

## 🧪 Testing

```powershell
# Health check
curl http://localhost:3000/health

# Register
curl -X POST http://localhost:3000/api/v1/auth/register `
  -H "Content-Type: application/json" `
  -d '{"name":"Test User","email":"test@test.com","password":"Test1234!"}'

# Shorten (anonymous)
curl -X POST http://localhost:3000/api/v1/urls `
  -H "Content-Type: application/json" `
  -d '{"longUrl":"https://google.com"}'

# Visit short URL in browser → triggers analytics
```
