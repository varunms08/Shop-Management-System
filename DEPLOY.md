# Deploying (free tiers)

Stack: **Neon** (PostgreSQL) + **Render** (Express API) + **Vercel** (React). Check each provider's current free-tier limits first.

## 1. Database (Neon)
1. Create a project at neon.tech and copy the connection string.
2. Load the schema and create the admin (PowerShell shown; use your own admin email/password):
   ```
   psql "YOUR_NEON_URL" -f database/schema.sql
   cd server
   $env:DATABASE_URL="YOUR_NEON_URL"; $env:DATABASE_SSL="true"; $env:ADMIN_EMAIL="you@example.com"; $env:ADMIN_PASSWORD="a-strong-password"; npm run seed
   ```

## 2. API (Render)
New Web Service from your GitHub repo:
- Root directory: `server`
- Build command: `npm install`
- Start command: `npm start`
- Environment variables: `DATABASE_URL` (Neon URL), `DATABASE_SSL=true`, `JWT_SECRET` (long random string), `CLIENT_URL` (your Vercel URL, set after step 3)

Test it: open `https://YOUR-API.onrender.com/api/health`.

## 3. Frontend (Vercel)
Import the repo:
- Root directory: `client`
- Framework preset: Vite
- Environment variable: `VITE_API_URL` = your Render URL (no trailing slash)

Then go back to Render and set `CLIENT_URL` to the Vercel URL, and redeploy the API.

Note: Render's free web service sleeps when idle, so the first request after a pause can take about a minute.
