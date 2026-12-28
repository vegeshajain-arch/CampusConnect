# CampusConnect

**One Platform. Every Opportunity.**

CampusConnect is a full-stack College Opportunity Discovery & Campus Engagement Platform that brings internships, hackathons, coding competitions, case competitions, scholarships, workshops, and college events into one unified platform.

> **Current Status:** Phase 1 (Foundation) complete — design system, responsive layouts, routing, placeholder modules, and Express/MongoDB server foundation are ready. Authentication, database models, and business logic begin in Phase 2.

## Tech Stack
- **Frontend:** React 18, Vite, JavaScript, Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express (ES modules), MongoDB Atlas, Mongoose

## Getting Started

### Prerequisites
- Node.js 18+ (tested on v24.13.0)
- npm 9+

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env   # Configure MONGODB_URI and CLIENT_URL when ready
npm run dev            # Runs on http://localhost:5000
```

Health check: `GET http://localhost:5000/api/health`

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env   # Optional; defaults to http://localhost:5000/api
npm run dev            # Runs on http://localhost:5173
```

### Build Frontend for Production
```bash
cd frontend
npm run build
```

## Key Preview Routes (Phase 1)
- `/` — Landing Page
- `/login` — Sign In UI (Student & Admin tabs)
- `/register` — Student Registration UI
- `/student/dashboard` — Student Dashboard Layout
- `/student/opportunities` — Opportunity Hub Layout
- `/student/events` — Campus Events Layout
- `/admin/dashboard` — Admin Dashboard Layout
- `/admin/data-sources` — Data Source Status

See [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) for architecture details, design tokens, and the Phase 2/3 roadmap.
