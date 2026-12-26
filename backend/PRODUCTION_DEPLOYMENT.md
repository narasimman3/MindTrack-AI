# MindTrack AI — Production Backend Deployment Guide

## 1. Environment Variables
Copy `.env.example` to `.env` on your server (never commit `.env` to Git):

```bash
cp .env.example .env
```

Required production variables:
| Variable | Requirement |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | Assigned port (default `5000`) |
| `DB_HOST` | Managed MySQL hostname |
| `DB_USER` | Dedicated least-privilege MySQL user |
| `DB_PASSWORD` | Strong password (never empty in production) |
| `DB_NAME` | `mindtrack_ai` |
| `JWT_SECRET` | Random secret >= 32 characters (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `CORS_ORIGINS` | Comma-separated HTTPS web origins allowed |
| `GEMINI_API_KEY` | Google AI Studio API key (backend only) |
| `GEMINI_MODEL` | Supported Gemini model name (e.g. `gemini-2.5-flash`) |

## 2. Database Setup & Migrations
The backend verifies tables automatically on startup (`initDatabase()`), or you can apply the safe, idempotent schema manually (never drops tables or deletes data):

```bash
mysql -h "$DB_HOST" -u "$DB_USER" -p "$DB_NAME" < sql/verify_schema.sql
```

Tables provisioned:
- `users`
- `journals` (FK → `users.id`)
- `moods` (FK → `users.id`, unique `user_id + mood_date`)
- `reminder_settings` (FK → `users.id`, unique `user_id`)

## 3. HTTPS & Reverse Proxy
Terminate TLS (HTTPS) in front of Express using your hosting platform (Render, Railway, Fly.io, Cloud Run) or Nginx + Let's Encrypt Certbot. `server.js` enables `app.set('trust proxy', 1)` automatically when `NODE_ENV=production` so rate limiting reads client IPs accurately behind HTTPS proxies.

## 4. Install & Run
```bash
cd backend
npm ci --omit=dev
npm start
```

Verify health endpoint:
```bash
curl https://<YOUR_DEPLOYED_BACKEND_URL>/api/health
```
Expected response: `{"success":true,"status":"ok","service":"mindtrack-ai-backend"}`.

## 5. Run Automated Tests (Before Deploying)
```bash
npm test
```

## 6. Production Recommendations
- Replace in-memory rate limiting & analytics caching with Redis if running multiple server instances.
- Use managed MySQL automated daily backups and TLS connections.
- Never log `.env`, JWT tokens, passwords, or private journal content.
