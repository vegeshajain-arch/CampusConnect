# CampusConnect

**One Platform. Every Opportunity.**

CampusConnect is a full-stack, college-independent opportunity discovery and campus engagement platform bringing internships, scholarships, workshops, hackathons, coding competitions, case competitions, and college events into one unified portal.

## Tech Stack
- **Frontend:** React 18, Vite 6, JavaScript, Tailwind CSS 3.4, React Router DOM 7, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express 4 (ES modules), MongoDB Atlas, Mongoose 8, `bcryptjs`, `jsonwebtoken`, `multer`, `cloudinary`
- **External Integration:** Brabble AI Listings API (modular provider architecture with `SyncLog`)
- **Deployment:** Vercel (frontend) & Render (backend)

## Local Development

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env   # Fill in MongoDB URI, JWT_SECRET, and optional Brabble/Cloudinary keys
npm run seed:admin     # Optional: creates first admin account from SEED_ADMIN_* env vars
npm run dev            # Runs on http://localhost:5000
```

Health check: `GET http://localhost:5000/api/health`

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env   # Set VITE_API_BASE_URL=http://localhost:5000/api
npm run dev            # Runs on http://localhost:5173
```

## Testing & Production Build

```bash
# Backend integration tests (runs with mongodb-memory-server; does not touch Atlas)
cd backend
npm test

# Frontend production build
cd frontend
npm run build
```

## Security & Hardening Highlights (Phase 7)
- **Concurrency-safe event registration:** Atomic seat reservation (`findOneAndUpdate`) + unique `{ event, student }` index + rollback on duplicate/error prevents overbooking and double-cancellation.
- **Cloudinary upload security:** Admin-only, memory-only `multer` streaming (Render-compatible), actual magic-byte file signature checks (`JPG`/`PNG`/`WebP`), 5 MB cap, orphan cleanup on DB save failure, and reference-safe asset deletion.
- **API security:** Rate limiting on login, registration, uploads, event registrations, and manual sync triggers; safe `trust proxy` for Render; baseline HTTP security headers; sanitized production errors with no stack traces.
- **Backend reliability:** Startup env validation (without printing secret values), singleton scheduler guards, MongoDB disconnect/error listeners, and graceful `SIGTERM`/`SIGINT` shutdown.
- **Frontend reliability:** Production-safe API URL resolution, automatic `401` session expiry cleanup, memoized `AuthContext`, and SPA routing via `frontend/vercel.json`.

## Deployment Checklist

### Render (Backend)
- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Required Env Vars:** `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (your Vercel URL)
- **Optional Env Vars:** `JWT_EXPIRES_IN`, `BRABBLE_API_BASE_URL`, `BRABBLE_API_KEY`, `SYNC_ENABLED`, `SYNC_INTERVAL_MS`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_FOLDER`, `TRUST_PROXY`

### Vercel (Frontend)
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Env Var:** `VITE_API_BASE_URL` (e.g. `https://<your-render-service>.onrender.com/api`)
- SPA route rewrites & security headers are pre-configured in [frontend/vercel.json](./frontend/vercel.json).

See [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) for architecture details, models, API endpoints, and full phase history.
