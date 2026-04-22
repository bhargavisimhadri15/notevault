# NoteVault 📝

A full-stack notes application with user authentication, rich note management, and beautiful dark UI.

## ✨ Features

- **User Authentication** — Register, login, JWT-secured sessions
- **Create, Edit, Delete Notes** — Full CRUD with auto-save
- **Pin Notes** — Keep important notes at the top
- **Color Coding** — 10 colors for visual organization
- **Tag System** — Add up to 10 tags per note, filter by tags
- **Full-Text Search** — MongoDB text indexes for fast search
- **Archive** — Archive notes without deleting them
- **Bulk Delete** — Select multiple notes and delete at once
- **Responsive Design** — Works on desktop and mobile
- **Dark Mode UI** — Polished dark theme with subtle animations

## 🛠 Tech Stack

### Backend
- **Express.js** — REST API
- **MongoDB + Mongoose** — Database
- **JWT** — Authentication
- **bcryptjs** — Password hashing
- **express-validator** — Input validation
- **express-rate-limit** — Rate limiting

### Frontend
- **React 18** — UI framework
- **React Router v6** — Routing
- **Axios** — HTTP client
- **react-hot-toast** — Notifications
- **lucide-react** — Icons
- **date-fns** — Date formatting

## 🚀 Getting Started

### Prerequisites
- Node.js 16+
- MongoDB (local or Atlas)

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
# In /backend, copy .env.example to .env
cp .env.example .env
```

Edit `.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/notevault
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRE=7d
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### 3. Start MongoDB

```bash
# If using local MongoDB
mongod

# Or use MongoDB Atlas (update MONGODB_URI in .env)
```

### 4. Run the App

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm start
```

The app will open at **http://localhost:3000**

API runs at **http://localhost:5000**

## 📁 Project Structure

```
notevault/
├── backend/
│   ├── middleware/
│   │   └── auth.js          # JWT auth middleware
│   ├── models/
│   │   ├── User.js           # User model
│   │   └── Note.js           # Note model
│   ├── routes/
│   │   ├── auth.js           # Auth routes
│   │   └── notes.js          # Notes CRUD routes
│   ├── .env.example
│   ├── package.json
│   └── server.js             # Express app entry
│
└── frontend/
    ├── public/
    │   └── index.html
    └── src/
        ├── components/
        │   ├── NoteCard.js   # Note card component
        │   ├── NoteEditor.js # Note create/edit modal
        │   └── Sidebar.js    # Navigation sidebar
        ├── context/
        │   ├── AuthContext.js # Auth state management
        │   └── NotesContext.js# Notes state management
        ├── pages/
        │   ├── AuthPage.js   # Login/Register
        │   └── Dashboard.js  # Main notes view
        ├── services/
        │   └── api.js        # Axios API client
        ├── App.js
        ├── App.css           # Global styles
        └── index.js
```

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update profile |

### Notes
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notes` | Get all notes (with search/filter) |
| POST | `/api/notes` | Create note |
| GET | `/api/notes/:id` | Get single note |
| PUT | `/api/notes/:id` | Update note |
| DELETE | `/api/notes/:id` | Delete note |
| DELETE | `/api/notes` | Bulk delete notes |
| GET | `/api/notes/meta/tags` | Get all user tags |
| GET | `/api/notes/meta/stats` | Get note statistics |

### Query Parameters (GET /api/notes)
- `search` — Full-text search
- `color` — Filter by color (red, blue, etc.)
- `archived` — true/false
- `tags` — Comma-separated tag list
- `sort` — Sort field (updatedAt, createdAt, title)
- `order` — asc/desc
- `page`, `limit` — Pagination

## 🎨 Note Colors
default, red, orange, yellow, green, teal, blue, purple, pink, brown

## 🔒 Security Features
- Passwords hashed with bcrypt (12 salt rounds)
- JWT token authentication
- Rate limiting (100 req/15 min)
- Input validation and sanitization
- User-scoped data (users can only access their own notes)

## Netlify Deployment (Frontend)

This repo is configured for Netlify with `netlify.toml`:
- Base directory: `frontend`
- Build command: `npm run build`
- Publish directory: `frontend/build`
- SPA redirect: `/* -> /index.html`

### Required Netlify Environment Variable

Set this in Netlify Site Settings -> Environment Variables:

```env
REACT_APP_API_URL=https://your-backend-domain.com/api
```

Example:

```env
REACT_APP_API_URL=https://notevault-api.onrender.com/api
```

### Backend CORS Reminder

In backend environment variables, set:

```env
FRONTEND_URL=https://your-netlify-site.netlify.app
```

## Vercel Deployment (Frontend)

Vercel settings:
- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `build`

Set this environment variable in Vercel:

```env
REACT_APP_API_URL=https://your-backend-domain.com/api
```

SPA routing is handled via `frontend/vercel.json`.

## Backend Deploy

For Render/Railway backend setup, see `DEPLOYMENT.md`.
