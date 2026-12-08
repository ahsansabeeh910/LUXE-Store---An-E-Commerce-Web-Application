# LUXE Store — Production Deployment Guide

This repository maintains seamless deployment for the existing **Vercel** hosting while providing a clean, portable production path for the Node.js API and PostgreSQL database.

---

## 1. Frontend Hosting (Vercel — Existing Hosted Site)

`vercel.json` is pre-configured to build `client/` into `client/dist`, apply immutable asset caching headers, and rewrite all SPA routes cleanly to `/index.html`.

### Vercel Project Settings
1. Connect GitHub repository `ahsansabeeh910/LUXE-Store---An-E-Commerce-Web-Application` (`main` branch).
2. Add Environment Variables in **Vercel → Settings → Environment Variables**:
   - `VITE_API_URL`: `https://<your-backend-domain>/api`
   - `VITE_RAZORPAY_KEY_ID`: Your Razorpay public key (`rzp_test_...` or `rzp_live_...`)
3. Push to `main` — Vercel automatically installs `client/` dependencies and builds `client/dist`.

---

## 2. Managed PostgreSQL 16 (Supabase or Neon)

1. Provision a PostgreSQL 16 database on **Supabase** or **Neon**.
2. Copy the pooled connection string (`DATABASE_URL`) with `?sslmode=require`.
3. Run migrations and initial seed from your local machine or CI:
   ```bash
   DATABASE_URL="postgresql://..." npm --prefix server run db:migrate
   DATABASE_URL="postgresql://..." npm --prefix server run db:seed
   ```

---

## 3. Backend API Hosting (Render / Railway / Docker)

### Option A: Render or Railway (Native Node or Dockerfile)
1. Point service to this repository using the included `Dockerfile` (auto-runs `prisma migrate deploy` before starting `server/dist/server.js`).
2. Configure environment variables:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `CLIENT_URL=https://<your-vercel-domain>`
   - `DATABASE_URL=<postgres-connection-string>`
   - `JWT_ACCESS_SECRET=<64-char random hex>`
   - `JWT_REFRESH_SECRET=<64-char random hex>`
   - `COOKIE_SECURE=true`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
   - Optional: `CLOUDINARY_*`, `SMTP_*`, `REDIS_URL`
3. Verify health at `https://<your-backend-domain>/api/health` and OpenAPI docs at `/api/docs`.

### Option B: Self-Hosted Docker Compose
```bash
docker compose up -d --build
```

---

## 4. Razorpay Webhook & HTTPS Checklist
1. Configure Razorpay webhook endpoint: `https://<your-backend-domain>/api/payments/webhook`.
2. Subscribe to events: `payment.captured` and `payment.failed`.
3. Set `RAZORPAY_WEBHOOK_SECRET` in backend env vars to match the Razorpay dashboard secret.
4. Enforce HTTPS on both frontend and backend origins and set `COOKIE_SECURE=true` in production.
