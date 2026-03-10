# SmartPlan — MongoDB Edition

Full-stack academic productivity app with MongoDB as the database.

## Quick Start

### 1. Install MongoDB (if not already)
- Download MongoDB Community: https://www.mongodb.com/try/download/community
- Or use MongoDB Atlas (cloud): https://cloud.mongodb.com
- Open **MongoDB Compass** and connect to `mongodb://localhost:27017`

### 2. Backend Setup
```bash
cd backend
npm install
cp ../.env.example .env
# Edit .env — set MONGODB_URI, JWT_SECRET, GROQ_API_KEY
npm run dev
```
Expected: `SmartPlan API running on http://localhost:5000`
Expected: `✅ MongoDB connected`

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Expected: `http://localhost:3000`

## Environment Variables (backend/.env)

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | `mongodb://localhost:27017/smartplan` |
| `JWT_SECRET` | Any random secret string |
| `GROQ_API_KEY` | Get from console.groq.com (free) |
| `EMAIL_USER` | Gmail address for notifications |
| `EMAIL_PASS` | Gmail App Password |

## MongoDB Collections

| Collection | Stores |
|------------|--------|
| `users` | Accounts + settings |
| `subjects` | Subjects per user |
| `tasks` | Tasks with subtasks |
| `attendances` | Attendance records |
| `pomodorosessions` | Study sessions |
| `timetableslots` | Daily timetable |
| `notifications` | App notifications |
| `chatmessages` | AI chatbot history |
| `ailogs` | AI activity log |
| `airecs` | AI recommendations |
| `aireports` | Generated reports |
| `studyplans` | AI study plans |

No SQL, no migrations needed — collections are created automatically on first use.
