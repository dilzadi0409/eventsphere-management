# EventSphere Management

A full-stack MERN **Expo & Trade Show Management System** built with React (Vite), Tailwind CSS, Recharts, Socket.io, Node.js, Express, and MongoDB/Mongoose.

## Features
- **Authentication & RBAC**: Role-based registration (`admin`, `exhibitor`, `attendee`), bcrypt password hashing, JWT authentication, and forgot/reset password flow via Nodemailer.
- **Admin / Organizer Console**: Expo CRUD, interactive floor plan booth creation/grid generator & allocation, exhibitor application review with document inspection, schedule/session management, feedback queue, and real-time Recharts analytics.
- **Exhibitor Portal**: Apply to expos with logo and compliance document uploads (Multer), manage company profile, reserve available booths on live floor plans, configure booth products/staff, and message organizers & neighboring exhibitors.
- **Attendee Hub**: Browse expos, register for expos and sessions, bookmark sessions with reminder notifications, search/filter exhibitors by category/product/keyword, inspect booths on the floor plan, and message exhibitors.
- **Real-Time Updates (Socket.io)**: Live updates for schedule changes, booth allocations, notifications, and direct messages.

## Project Structure
```
eventsphere/
├── client/                         # React + Vite + Tailwind CSS frontend
├── server/                         # Node.js + Express + Mongoose + Socket.io backend
├── README.md
├── USER_GUIDE.md
└── EventSphere.postman_collection.json
```

## Setup & Installation

### Prerequisites
- Node.js v18+ (tested with v26.3.0)
- MongoDB Community Server running on `mongodb://127.0.0.1:27017`

### 1. Server Setup
```bash
cd eventsphere/server
cp .env.example .env
npm install
npm run seed       # Seeds sample admin, exhibitors, attendees, expo, booths, and sessions
npm run dev        # Starts backend on http://localhost:5000
```

### 2. Client Setup
```bash
cd eventsphere/client
cp .env.example .env
npm install
npm run dev        # Starts frontend on http://localhost:5173
```

### Environment Variables (`server/.env`)
| Variable | Description | Default |
|---|---|---|
| `PORT` | Express server port | `5000` |
| `NODE_ENV` | Environment mode | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/eventsphere` |
| `JWT_SECRET` | Secret key for signing JWT tokens | *(set your own secret)* |
| `JWT_EXPIRES_IN` | Token expiration window | `7d` |
| `CLIENT_URL` | Frontend origin for CORS & Socket.io | `http://localhost:5173` |
| `SMTP_HOST` | SMTP host for password reset emails | *(optional in dev)* |
| `SMTP_PORT` | SMTP port | `587` |
| `SMTP_USER` | SMTP username | *(optional in dev)* |
| `SMTP_PASS` | SMTP password | *(optional in dev)* |
| `EMAIL_FROM` | Sender address | `EventSphere <noreply@eventsphere.local>` |

### Seeded Demo Accounts (Password: `Password123!`)
- **Admin**: `admin@eventsphere.com`
- **Exhibitor 1**: `exhibitor1@techcorp.com`
- **Exhibitor 2**: `exhibitor2@greenai.com`
- **Exhibitor 3**: `exhibitor3@cloudnexus.com`
- **Attendee 1**: `attendee1@example.com`

## Running Tests
```bash
cd eventsphere/server
npm test
```

## API Endpoints Overview
- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password/:token`, `GET /api/auth/me`, `PUT /api/auth/profile`
- **Public Expos**: `GET /api/expos`, `GET /api/expos/:id`, `GET /api/expos/:id/booths`, `POST /api/expos/:id/booths/:boothId/visit`, `GET /api/expos/:id/sessions`, `GET /api/expos/:id/exhibitors`
- **Admin**: `POST/PUT/DELETE /api/admin/expos`, `POST /api/admin/expos/:id/booths`, `POST /api/admin/expos/:id/booths/generate`, `PUT/DELETE /api/admin/booths/:boothId`, `GET /api/admin/applications`, `PUT /api/admin/applications/:id/review`, `POST /api/admin/expos/:id/sessions`, `PUT/DELETE /api/admin/sessions/:sessionId`, `GET /api/admin/users`
- **Exhibitor**: `GET/POST /api/exhibitor/applications`, `GET /api/exhibitor/booths`, `POST /api/exhibitor/expos/:expoId/booths/:boothId/reserve`, `PUT /api/exhibitor/booths/:boothId`, `GET /api/exhibitor/expos/:expoId/neighbors`
- **Attendee**: `GET /api/attendee/exhibitors`, `GET /api/attendee/registrations`, `POST /api/attendee/expos/:expoId/register`, `POST /api/attendee/sessions/:sessionId/register`, `DELETE /api/attendee/registrations/:id`, `GET /api/attendee/bookmarks`, `POST /api/attendee/sessions/:sessionId/bookmark`
- **Messages & Notifications**: `GET /api/messages/contacts`, `GET/POST /api/messages`, `PUT /api/messages/:id/read`, `GET /api/notifications`, `PUT /api/notifications/read-all`, `PUT /api/notifications/:id/read`
- **Analytics & Feedback**: `GET /api/analytics/overview`, `POST /api/feedback`, `GET /api/feedback/mine`, `GET /api/feedback`, `PUT /api/feedback/:id`
