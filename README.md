# Shop Management System (PERN)

PostgreSQL + Express + React (Vite) + Node.js. Inventory, orders, role-based access and a sales dashboard.

## Features
- JWT login with bcrypt-hashed passwords; **Admin** and **Staff** roles
  - Admin: dashboard, full product CRUD, all orders and status changes, team management
  - Staff: view inventory, create orders, see only their own orders
- Transactional order processing: stock is checked and decremented atomically; cancelling restocks
- Sales dashboard built with SQL aggregation: today / month sales, 14-day chart, best sellers, low-stock list
- Protected API routes (auth + role middleware) and protected client routes (React Router)

## Local setup
1. Database
   ```
   createdb shopdb
   psql shopdb -f database/schema.sql
   ```
2. Server
   ```
   cd server
   cp .env.example .env        # set DATABASE_URL and JWT_SECRET
   npm install
   npm run seed                # creates the admin user from .env
   npm run dev                 # http://localhost:5000
   ```
3. Client (new terminal)
   ```
   cd client
   npm install
   npm run dev                 # http://localhost:5173
   ```
Sign in with the admin email and password from `server/.env` (default `admin@shop.com` / `admin123`; change it).

## API
| Method | Route | Access |
|---|---|---|
| POST | /api/auth/login | public |
| GET | /api/auth/me | signed in |
| GET/POST/DELETE | /api/auth/users | admin |
| GET | /api/products | signed in |
| POST/PUT/DELETE | /api/products | admin |
| GET/POST | /api/orders | signed in (staff see own) |
| PATCH | /api/orders/:id/status | admin |
| GET | /api/dashboard | admin |

See `DEPLOY.md` for hosting on Neon + Render + Vercel.
