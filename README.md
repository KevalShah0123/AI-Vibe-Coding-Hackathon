# AI Sales Call Analyzer & Coaching Platform

Production-style full-stack app: upload sales call audio, transcribe with OpenAI Whisper, run LLM analysis for summary, sentiment, talk-time split, keywords, action items, **coaching feedback** (positive/negative observations + AI notes), a **15-question client sales question library** (YES/NO per question from the transcript), and agent dimension scores (1–10).

## Stack

| Layer | Tech |
|--------|------|
| Frontend | React 18, Vite 5, React Router, Tailwind, Recharts, Axios |
| Backend | Node 18+, Express, Mongoose, JWT, Multer |
| Database | MongoDB |
| AI | OpenAI Whisper + Chat Completions (`OPENAI_API_KEY` required for transcribe/analyze) |

## Prerequisites

- Node.js ≥ 18  
- MongoDB (local or Atlas)  
- [OpenAI API key](https://platform.openai.com/) for transcription and analysis  

## Quick start

### 1. MongoDB

Ensure MongoDB is running and you have a connection string (e.g. `mongodb://127.0.0.1:27017/sales_call_analyzer`).

### 2. Backend

```bash
cd backend
cp .env.example .env
# Edit .env: set MONGODB_URI, JWT_SECRET, and OPENAI_API_KEY
npm install
npm run dev
```

Server defaults to `http://localhost:5000`. Health: `GET http://localhost:5000/api/health`.

### 3. Frontend

```bash
cd frontend
cp .env.example .env
# Default VITE_API_URL=http://localhost:5000/api is fine for local dev
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). Register, sign in, upload an `.mp3` or `.wav`, then open the call detail page.

## API (all under `/api`, JWT except auth)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Sign up `{ name, email, password }` |
| POST | `/auth/login` | Login `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | Current user (Bearer token) |
| POST | `/upload` | Multipart `audio` field |
| POST | `/transcribe` | `{ callId, force? }` — Whisper → status `transcribed` |
| POST | `/analyze` | `{ callId, force? }` — LLM on transcript → status `completed` |
| GET | `/calls` | List calls — query `page` (default 1), `limit` (default 10, max 100); response `{ calls, total, page, limit, totalPages }` |
| DELETE | `/calls/:id` | Delete call (removes file on disk when present) |
| GET | `/calls/:id` | Call detail |
| GET | `/calls/:id/audio` | Stream audio (use Axios `blob` + object URL for `<audio>`) |
| GET | `/dashboard` | Aggregates for dashboard charts |

Send `Authorization: Bearer <token>` for protected routes.

## Environment notes

- **`OPENAI_API_KEY`**: required for `/transcribe` and `/analyze`.  
- **`STALE_ANALYSIS_MS`**: if a job is stuck in `transcribing` / `analyzing`, retries with `force: true` work after this window (default 5 minutes).  

## Project layout

```
backend/   Express app, MVC (routes → controllers → models/services)
frontend/  Vite React SPA
```

## License

Hackathon / demo use.
