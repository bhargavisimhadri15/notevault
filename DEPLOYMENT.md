# Deployment Guide

## Frontend Option: Vercel

1. Open Vercel and click **New Project**.
2. Import your GitHub repo.
3. In **Configure Project** either:
   - Set **Root Directory**: `frontend` (recommended), or
   - Keep repo root (the repo includes a root `vercel.json` that builds/deploys `frontend`)
4. Add environment variable:
   - `REACT_APP_API_URL=https://<your-backend-domain>/api`
5. Deploy. Your frontend URL will be:
   - `https://<project>.vercel.app`

If you use React Router routes (SPA), the repo includes `frontend/vercel.json` for rewrites.

## Backend Option 1: Render

1. Open `https://dashboard.render.com/blueprints`.
2. Connect repo: `bhargavisimhadri15/notevault`.
3. Render will detect [render.yaml](./render.yaml) and create service `notevault-api`.
4. Set required env vars:
   - `MONGODB_URI`
   - `FRONTEND_URL` (your Netlify URL, e.g. `https://<site>.netlify.app`)
5. Deploy. Your API URL will be:
   - `https://notevault-api.onrender.com`

Health check:
- `https://notevault-api.onrender.com/api/health`

## Backend Option 2: Railway

1. Open `https://railway.app/new`.
2. Deploy from GitHub repo: `bhargavisimhadri15/notevault`.
3. Railway will use [railway.json](./railway.json).
4. Set required env vars:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `JWT_EXPIRE=7d`
   - `NODE_ENV=production`
   - `FRONTEND_URL=https://<site>.netlify.app`
   - `RATE_LIMIT_WINDOW_MS=900000`
   - `RATE_LIMIT_MAX=100`
5. Deploy and copy generated public domain from Railway settings.

Health check:
- `https://<railway-domain>/api/health`

## Connect Frontend (Netlify) to Backend

In Netlify site settings, set:

```env
REACT_APP_API_URL=https://<your-backend-domain>/api
```

Then trigger a Netlify redeploy.
