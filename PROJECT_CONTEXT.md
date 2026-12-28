# CampusConnect — Project Context

> **Tagline:** One Platform. Every Opportunity.  
> **Current Phase:** Phase 5 — Brabble API Integration, Modular External Providers & Sync History (Completed)

## 1. Project Overview
CampusConnect is a centralised **College Opportunity Discovery & Campus Engagement Platform**. Students can:
- Discover opportunities across 7 categories (Internships, Hackathons, Coding Competitions, Case Competitions, Scholarships, Workshops, Other Opportunities).
- Search, filter, sort, paginate, bookmark, and apply directly via the original organiser's website.
- Browse upcoming college events, register/cancel with duplicate prevention, deadline checks, and seat limits.
- Read prioritised campus announcements (expired notices automatically hidden from student listings).

Administrators manage opportunities, college events, event registrations, announcements, and modular external data synchronisation (including Brabble API for hackathons, case competitions, and coding contests) from a central console.

## 2. Technology Stack
### Frontend
- React 18 + Vite 6 (JavaScript ES modules, no TypeScript)
- Tailwind CSS 3.4
- React Router DOM 7
- Axios (Bearer token request interceptor)
- Lucide React
- Recharts

### Backend
- Node.js + Express 4 (JavaScript ES modules, `"type": "module"`)
- MongoDB Atlas + Mongoose 8
- `bcryptjs`, `jsonwebtoken`, CORS, dotenv, morgan
- Native Node `fetch` + `AbortSignal.timeout()` for external API calls (no extra HTTP deps)
- Dev/Test: `mongodb-memory-server` + Node built-in `node:test`

## 3. Folder Structure
```text
CampusConnect/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/         # Logo, Button, Badge, Card, FormField, Tabs, EmptyState, PageHeader, ModulePlaceholder
│   │   │   ├── dashboard/      # StatCard
│   │   │   ├── opportunities/  # OpportunityCard
│   │   │   ├── events/         # EventCard
│   │   │   └── layout/         # Sidebar, Navbar
│   │   ├── context/            # AuthContext
│   │   ├── layouts/            # PublicLayout, StudentLayout, AdminLayout
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx
│   │   │   ├── NotFoundPage.jsx
│   │   │   ├── auth/           # LoginPage, RegisterPage
│   │   │   ├── student/        # StudentDashboard, OpportunityHubPage, OpportunityDetailsPage, BookmarksPage, EventsPage, EventDetailsPage, MyRegistrationsPage, AnnouncementsPage, StudentPlaceholders (StudentProfilePage)
│   │   │   └── admin/          # AdminDashboard, ManageOpportunitiesPage, OpportunityFormPage, ManageEventsPage, EventFormPage, EventRegistrationsPage, ManageAnnouncementsPage, AnnouncementFormPage, DataSourceStatusPage
│   │   ├── routes/             # AppRoutes.jsx, ProtectedRoute.jsx
│   │   ├── services/           # api.js, authService.js, opportunityService.js, bookmarkService.js, eventService.js, announcementService.js, syncService.js
│   │   ├── utils/              # cn.js, constants.js, dateUtils.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── opportunityController.js
│   │   ├── bookmarkController.js
│   │   ├── eventController.js
│   │   ├── announcementController.js
│   │   └── syncController.js
│   ├── jobs/
│   │   └── syncJob.js                    # Optional periodic sync scheduler (SYNC_ENABLED=true)
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Opportunity.js
│   │   ├── Bookmark.js
│   │   ├── Event.js
│   │   ├── EventRegistration.js
│   │   ├── Announcement.js
│   │   └── SyncLog.js
│   ├── routes/
│   │   ├── healthRoutes.js
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── opportunityRoutes.js
│   │   ├── bookmarkRoutes.js
│   │   ├── eventRoutes.js
│   │   ├── announcementRoutes.js
│   │   ├── adminRoutes.js
│   │   └── index.js
│   ├── scripts/seedAdmin.js
│   ├── services/
│   │   ├── expiryService.js
│   │   ├── syncService.js                # Provider orchestration, upsert, locking, status aggregation
│   │   └── providers/
│   │       ├── baseProvider.js           # Provider contract validator
│   │       ├── brabbleProvider.js        # Brabble AI Listings API adapter
│   │       └── index.js                  # Registry (getProviders, getProviderById, registerProvider)
│   ├── tests/
│   │   ├── auth.test.js                  # 8 tests
│   │   ├── opportunities.test.js         # 5 tests
│   │   ├── eventsAnnouncements.test.js   # 4 tests
│   │   └── sync.test.js                  # 5 tests
│   ├── utils/
│   │   ├── asyncHandler.js
│   │   ├── token.js
│   │   ├── validators.js
│   │   ├── opportunityValidators.js
│   │   └── eventValidators.js
│   ├── app.js
│   ├── server.js
│   └── package.json
├── PROJECT_CONTEXT.md
├── README.md
└── .gitignore
```

## 4. Database Models & Indexes
1. **`User`** — `name`, `email` (unique), `password` (`bcryptjs`, `select: false`), `role` (`student` | `admin`), `college`, `course`, `branch`, `graduationYear`, `interests`, `timestamps`. Indexes: unique `{ email: 1 }`, `{ role: 1 }`.
2. **`Opportunity`** — `title`, `organisation`, `description`, `category`, `location`, `mode`, `stipendOrPrize`, `deadline`, `applicationUrl`, `sourceName`, `externalId`, `lastVerifiedAt`, `status` (`Active` | `Expired`), `createdBy`, `timestamps`. Indexes: text `(title, organisation, description)`, `{ category: 1, status: 1, deadline: 1 }`, `{ deadline: 1 }`, unique partial `{ sourceName: 1, externalId: 1 }` (`externalId` string).
3. **`Bookmark`** — `user`, `opportunity`, `timestamps`. Indexes: unique `{ user: 1, opportunity: 1 }`, `{ user: 1, createdAt: -1 }`.
4. **`Event`** — `title`, `description`, `category`, `image`, `venue`, `eventDate`, `startTime`, `endTime`, `registrationDeadline`, `maxParticipants`, `organizer`, `status` (`Upcoming` | `Completed` | `Cancelled`), `createdBy`, `timestamps`. Indexes: `{ status: 1, eventDate: 1 }`, `{ category: 1, status: 1 }`, `{ registrationDeadline: 1 }`, text `(title, venue, organizer)`.
5. **`EventRegistration`** — `event`, `student`, `registrationStatus` (`Registered` | `Cancelled`), `registeredAt`, `timestamps`. Indexes: unique `{ event: 1, student: 1 }`, `{ student: 1, registrationStatus: 1, registeredAt: -1 }`, `{ event: 1, registrationStatus: 1 }`.
6. **`Announcement`** — `title`, `description`, `category`, `priority` (`Normal` | `Important` | `Urgent`), `expiryDate`, `createdBy`, `timestamps`. Indexes: `{ expiryDate: 1, priority: 1 }`, `{ category: 1, expiryDate: 1 }`, `{ createdAt: -1 }`.
7. **`SyncLog`** ([SyncLog.js](backend/models/SyncLog.js)) — `provider`, `sourceName`, `trigger` (`manual` | `scheduled`), `status` (`running` | `success` | `partial` | `failed` | `skipped`), `startedAt`, `finishedAt`, `durationMs`, `fetchedCount`, `insertedCount`, `updatedCount`, `skippedDuplicates`, `invalidCount`, `errorMessage`, `rateLimit` (`{ limit, remaining }`), `triggeredBy` (ref `User`), `timestamps`. Indexes: `{ provider: 1, startedAt: -1 }`, `{ status: 1, startedAt: -1 }`, `{ createdAt: -1 }`.

## 5. Implemented API Endpoints
### Health, Auth & Profile
- `GET /api/health` (Public)
- `POST /api/auth/register` (Public — student only)
- `POST /api/auth/login` (Public)
- `POST /api/auth/logout` (Public)
- `GET /api/auth/me`, `PUT /api/auth/profile` (Private)
- `GET /api/users/me`, `PUT /api/users/me` (Private)
- `GET /api/admin/access-check` (Admin)

### Opportunities, Bookmarks & Dashboard Stats
- `GET /api/opportunities` (Private — search, filter, sort, paginate; active only for students)
- `GET /api/opportunities/dashboard/student` (Student)
- `GET /api/opportunities/:id` (Private)
- `POST /api/opportunities`, `PUT /api/opportunities/:id`, `PATCH /api/opportunities/:id/status`, `DELETE /api/opportunities/:id` (Admin)
- `GET /api/admin/stats` (Admin)
- `GET /api/bookmarks`, `POST /api/bookmarks/:opportunityId`, `DELETE /api/bookmarks/:opportunityId` (Student)

### Events & Registrations
- `GET /api/events`, `GET /api/events/:id` (Private)
- `GET /api/events/registered`, `POST /api/events/:id/register`, `DELETE /api/events/:id/register` (Student)
- `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `GET /api/events/:id/registrations` (Admin)

### Announcements
- `GET /api/announcements`, `GET /api/announcements/:id` (Private — expired excluded for students)
- `POST /api/announcements`, `PUT /api/announcements/:id`, `DELETE /api/announcements/:id` (Admin)

### External Data Sync (Phase 5)
- `GET /api/admin/sync/status` (Admin — live config/health, DB record counts per source, latest run, rate-limit quota, scheduler info)
- `GET /api/admin/sync/logs` (Admin — paginated `SyncLog` history filtered by optional `provider`/`status`)
- `POST /api/admin/sync/:providerId` (Admin — manual sync trigger; `404` unknown provider, `400` unconfigured, `409` concurrent run lock)

## 6. Completed Features
### Phases 1–4
- [x] Foundation, design system, layouts, reusable components, Landing Page.
- [x] `User`, `Opportunity`, `Bookmark` models, JWT + `bcryptjs` auth, admin seed script, protected routes.
- [x] Opportunity CRUD, MongoDB search/filter/sort/paginate, deadline expiry service, student bookmarks.
- [x] `Event`, `EventRegistration`, `Announcement` models, CRUD, duplicate-free registration/cancellation, priority/expiry filtering, live dashboard metrics.

### Phase 5 — Brabble Integration, Modular Providers & Sync History
- [x] `SyncLog` Mongoose model with query indexes and rate-limit tracking.
- [x] Modular provider contract (`baseProvider.js`) and registry (`providers/index.js`).
- [x] Brabble AI Listings API adapter (`brabbleProvider.js`) fetching `hackathons`, `case-competitions`, and `coding-contests`, normalizing fields (mode, city, prize, factual description, field-length clamping), capturing rate-limit headers, and deduplicating across hubs.
- [x] Fault-tolerant `syncService.js` with in-memory per-provider concurrency lock, individual item validation, idempotent `{ sourceName, externalId }` upsert, partial/failed status reporting, and **zero deletion** of existing records on upstream errors.
- [x] Periodic `jobs/syncJob.js` gated by `SYNC_ENABLED=true` and `SYNC_INTERVAL_MS` (default 6h, `.unref()`).
- [x] Admin sync routes in `adminRoutes.js` and `syncController.js`.
- [x] Live `DataSourceStatusPage.jsx` with provider health cards, record counts, quota display, manual **Sync Now**, and paginated/filterable `SyncLog` history.
- [x] Live data source health card wired into `AdminDashboard.jsx` (replacing static Phase 4 label).
- [x] Automated backend tests: **22/22 passing** across 4 suites (including mocked Brabble sync tests).
- [x] Production frontend build (`npm run build`): passed cleanly.

## 7. Optional Future Enhancements
- [ ] Configure live `MONGODB_URI` and `BRABBLE_API_KEY` in `backend/.env` to enable Atlas persistence and live Brabble sync.
- [ ] Add additional external providers via `registerProvider()` as needed.
- [ ] Optional: route-level code splitting (`React.lazy`) to reduce initial JS bundle size.

## 8. Important Configuration Details
- Copy `backend/.env.example` to `backend/.env` and configure:
  - `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `SEED_ADMIN_*`
  - `BRABBLE_API_BASE_URL` (defaults to `https://brabble.ai`)
  - `BRABBLE_API_KEY` (from Brabble AI developer settings; required to enable sync)
  - `SYNC_ENABLED` (`true` to enable scheduled sync; default `false`)
  - `SYNC_INTERVAL_MS` (default `21600000` = 6 hours; minimum 15 minutes)
- Copy `frontend/.env.example` to `frontend/.env` to customise `VITE_API_BASE_URL` (defaults to `http://localhost:5000/api`).
- Never commit `.env` files or real credentials.
