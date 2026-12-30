# CampusConnect — Project Context

> **Tagline:** One Platform. Every Opportunity.
> **Scope:** College-independent platform (single-institution deployment ready; schema keeps future multi-college support feasible without multi-tenancy overhead).  
> **Current Phase:** Phase 7 — Code Quality, Security & Deployment Hardening (Completed)

## 1. Visual Identity
- **Direction:** Modern University & Student Community Portal — college-independent CampusConnect identity.
- **Palette:** Primary Deep Indigo (`#3730A3`), Secondary Soft Violet (`#7C3AED`), Accent Sky Blue (`#0EA5E9`), Soft Lavender White Canvas (`#F8F7FC`), White Cards (`#FFFFFF`), Deep Charcoal Text (`#1E293B`), Light Grey Borders (`#E5E7EB`).
- **Typography:** `Plus Jakarta Sans` (display/headings) + `DM Sans` (body UI) via Google Fonts.
- **Distinct Workspace Layouts:**
  - **Student Portal (`StudentLayout.jsx`):** Two-tier collegiate top header (deep Indigo masthead + white horizontal sub-nav tab bar with violet underline indicator) and responsive mobile drawer.
  - **Admin Console (`AdminLayout.jsx`):** Dark Indigo vertical command rail with violet/sky active indicators and light contextual top bar.
  - **Auth Pages:** Split-screen layout with deep Indigo branded identity panel + clean form canvas.
  - **Opportunity Hub:** Horizontal category chip ribbon (all 7 categories) + 2-column responsive feed integrating campus `Workshop` events with a prominent `CAMPUS EVENT` badge.
  - **Events:** Editorial poster cards with full-bleed banner, floating date badge (`28 DEC`), and seat progress bar.

## 2. Database Models & Extensions
1. **`User`** — `name`, `email` (unique), `password` (`bcryptjs`), `role` (`student` | `admin`), `college`, `course`, `branch`, `currentYearOfStudy` (`1st Year`–`4th Year` | `''`), `graduationYear` (separate untouched field), `interests`, `timestamps`.
2. **`Opportunity`** — All 7 categories, `sourceName`, `externalId` (unique partial index with `sourceName`), `isManuallyEdited` (protects admin edits during Brabble re-sync), `lastVerifiedAt`, `status` (`Active` | `Expired`), text/category/deadline indexes.
3. **`Event`** — `title`, `description`, `category`, `image`, `imagePublicId` (partial index), `imageMeta`, `venue`, `eventDate`, `startTime`, `endTime`, `registrationDeadline`, `maxParticipants`, `registeredCount` (atomic seat counter for concurrency-safe registrations), `organizer`, `status` (`Upcoming` | `Completed` | `Cancelled`), `createdBy`, `timestamps`.
4. **`Bookmark`**, **`EventRegistration`** (unique `{ event, student }`), **`Announcement`**, **`SyncLog`**.

## 3. Phase 7 Security & Hardening Summary
- **Event Registration Concurrency (`models/Event.js`, `controllers/eventController.js`):**
  - Atomic `Event.findOneAndUpdate` reserving 1 seat under `{ status: 'Upcoming', registrationDeadline: { $gte: now }, $expr: { $lt: [{ $ifNull: ['$registeredCount', 0] }, '$maxParticipants'] } }`.
  - Rollback on duplicate key (`11000`) or DB errors; atomic cancellation transition (`Registered` → `Cancelled`) preventing double capacity release; backward-compatible lazy initialization of `registeredCount` for legacy events.
- **Cloudinary Security (`middleware/uploadMiddleware.js`, `services/cloudinaryService.js`, `controllers/eventController.js`):**
  - Actual file signature (magic-byte) validation for `JPEG` (`FF D8 FF`), `PNG` (`89 50 4E 47 0D 0A 1A 0A`), and `WebP` (`RIFF` + `WEBP`) — rejects spoofed MIME types.
  - Admin-only `DELETE /api/events/upload-image` orphan cleanup called by `EventFormPage` when DB save fails after upload.
  - Replaced/deleted images are removed **only after** DB success and **only if** no other `Event` references that `imagePublicId`.
- **API Security (`middleware/rateLimitMiddleware.js`, `app.js`, `middleware/errorMiddleware.js`):**
  - Zero-dependency bounded in-memory rate limiters on `/api/auth/login`, `/api/auth/register`, `/api/events/upload-image`, `/api/events/:id/register`, and `/api/admin/sync/:providerId`.
  - Safe `trust proxy` (`1`) in production / `TRUST_PROXY=true`, `x-powered-by` disabled, baseline headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), `403` CORS errors, malformed JSON `400` mapping, and sanitized `500` responses with no stack traces in production.
- **Backend Reliability (`utils/validateEnv.js`, `config/db.js`, `services/expiryService.js`, `jobs/syncJob.js`, `server.js`):**
  - Startup env validation without ever echoing secret values.
  - MongoDB connection listeners; public DNS fallback restricted to non-production.
  - Singleton scheduler guards + `isRunning` overlap protection + `stop*()` exports.
  - Graceful `SIGTERM`/`SIGINT` shutdown with 10s force-exit timeout.
- **Frontend Reliability & Deployment (`frontend/src/services/api.js`, `AuthContext.jsx`, `frontend/vercel.json`):**
  - Eliminated silent production fallback to `localhost`; added `401` expiry event handling with clean listener teardown; memoized `AuthContext` value; added timeout/network error messages.
  - Added `frontend/vercel.json` with SPA rewrites and static security headers.

## 4. Verification Status
- **Automated backend tests (`npm test`):** Run across 6 suites (`auth`, `opportunities`, `eventsAnnouncements`, `sync`, `phase6`, `phase7`).
- **Frontend build (`npm run build`):** Verified cleanly for Vercel deployment.
- **Manual setup still required:** Add real `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` to `backend/.env` (and Render env vars) to enable live Cloudinary uploads.
