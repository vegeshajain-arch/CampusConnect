# CampusConnect — Project Context

> **Tagline:** One Campus. Every Opportunity.  
> **Scope:** College-independent platform (single-institution deployment ready; schema keeps future multi-college support feasible without multi-tenancy overhead).  
> **Current Phase:** Branding & Feature Refinements (College-independent identity, Indigo/Violet/Sky Blue palette, Official Cloudinary SDK) (Completed)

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
1. **`User`** — Added `currentYearOfStudy` (`'1st Year' | '2nd Year' | '3rd Year' | '4th Year' | ''`, default `''`) as a **separate** field alongside untouched `graduationYear`. Existing student records without `currentYearOfStudy` remain fully compatible.
2. **`Opportunity`** — Added `isManuallyEdited` (`Boolean`, default `false`). When an admin edits or changes the status of an externally synced opportunity, `isManuallyEdited` becomes `true`, and Brabble re-sync refreshes only `lastVerifiedAt` (and `Expired` status if past deadline) without overwriting admin customizations.
3. **`Event`** — Preserved `image` (URL string for backward compatibility) and added optional `imagePublicId` and `imageMeta` (`format`, `width`, `height`, `bytes`, `originalName`) for Cloudinary uploads.
4. **`Bookmark`**, **`EventRegistration`**, **`Announcement`**, **`SyncLog`** — Unchanged; all unique & query indexes preserved.

## 3. New & Updated API Endpoints (Phase 6)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/students` | Admin | Paginated student directory with `search`, `yearOfStudy` filter (`1st Year`–`4th Year`, `unspecified`), and year-wise count breakdown |
| `GET` | `/api/events/upload-status` | Admin | Reports whether Cloudinary credentials are configured in backend env |
| `POST` | `/api/events/upload-image` | Admin | Memory-only `multer` upload (`JPG`/`PNG`/`WebP`, max 5 MB) signed and stored on Cloudinary (Render-compatible) |
| `GET` | `/api/opportunities/dashboard/student` | Student | Now includes `campusWorkshopsCount`, `totalDiscoverable`, and `Workshops` category breakdown (`opportunityCount` + `campusEventCount`) |
| `GET` | `/api/events/:id/registrations` | Admin | Populates `currentYearOfStudy` alongside `graduationYear` |

## 4. Campus Workshops in Opportunity Hub
- Zero duplicate database records: `OpportunityHubPage.jsx` merges active MongoDB `Opportunity` records with upcoming non-expired `Workshop` events fetched from `GET /api/events?category=Workshop&status=Upcoming`.
- Workshop cards display a prominent `CAMPUS EVENT` badge, optional uploaded image banner, and link directly to `/student/events/:id` so students register via the existing internal registration flow.
- Search, location/venue filter, mode filter (`Offline` for campus workshops), sorting (`newest`/`deadline`), and category counts stay consistent.

## 5. Image Upload Architecture
- Uses `multer` (`memoryStorage()` — never writes to local disk) + the **official `cloudinary` Node SDK** (`v2.uploader.upload_stream` / `destroy`) in `backend/services/cloudinaryService.js`.
- Validates MIME type (`image/jpeg`, `image/png`, `image/webp`) and file size (≤ 5 MB) on both frontend and backend.
- Best-effort cleanup of replaced or deleted Cloudinary assets when `imagePublicId` exists.
- Handles unconfigured state (`503`) and upload errors gracefully without losing existing event data.

## 6. Completed Phases & Tests
- **Phases 1–5:** Foundation, Auth & Profiles, Opportunity CRUD & Bookmarks, Events/Registrations/Announcements, Brabble API Sync & `SyncLog`.
- **Phase 6:** All 7 Opportunity Hub categories, Campus Workshops integration, Cloudinary Event Image Upload, `currentYearOfStudy` + Admin Student Directory, Brabble edit-safety (`isManuallyEdited`), and full Navy/Teal University UI/UX Redesign.
- **Backend tests (`npm test`):** **27/27 passing** across 5 suites (`auth`, `opportunities`, `eventsAnnouncements`, `sync`, `phase6`).
- **Frontend build (`npm run build`):** Passed cleanly.

## 7. Required Environment Variables (`backend/.env`)
```env
# Existing
MONGODB_URI=
JWT_SECRET=
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
BRABBLE_API_BASE_URL=https://brabble.ai
BRABBLE_API_KEY=
SYNC_ENABLED=false
SYNC_INTERVAL_MS=21600000
SEED_ADMIN_NAME=
SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=

# New for Phase 6 — Cloudinary Event Image Upload
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_UPLOAD_FOLDER=campusconnect/events
```
