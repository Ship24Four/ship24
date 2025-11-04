# Ship24

A minimal shipping tracker with an admin panel. Built with Express + SQLite and server-rendered EJS views.

Features:
- Public tracking page: search by tracking number
- Admin login/logout
- Admin dashboard: create shipments, update status, view recent shipments
- Simple JSON API: `GET /api/track/:trackingNumber`

## Quick start

1) Install dependencies
```bash
npm install
```

2) Initialize the database and seed an admin user
```bash
npm run seed
```
This creates (or reuses) an admin user:
- Email: `admin@ship24.local`
- Password: `admin123`

3) Run the server
```bash
npm run dev
```
Open `http://localhost:3000`

- Public tracking: `http://localhost:3000/track`
- Admin login: `http://localhost:3000/admin/login`

## Environment variables
Create a `.env` (optional):
```
PORT=3000
SESSION_SECRET=change-me
SEED_ADMIN_EMAIL=admin@ship24.local
SEED_ADMIN_PASSWORD=admin123
```

## Notes
- This project uses a local SQLite database file `data.sqlite` in the project directory.
- For production, set a strong `SESSION_SECRET` and run with `npm start`.
- UI is original Ship24 styling; no third-party branding or trade dress is used.

## Netlify (serverless) deployment
This repo also includes a Netlify serverless variant:
- Static site in `web/`
- Serverless functions in `netlify/functions`
- Postgres schema in `scripts/pg_migrate.sql`

Set these environment variables in Netlify:
- `PG_CONNECTION_STRING` (Neon/Supabase/Render Postgres)
- `JWT_SECRET` (random string)

Routes (via redirects):
- Public track: `GET /api/track?number=...`
- Login: `POST /api/login` (sets HttpOnly cookie)
- Logout: `GET /api/logout`
- Admin list/create shipments: `GET/POST /api/shipments` (auth)
- Update status: `POST /api/updateStatus` (auth)

Deploy steps:
1) Create database and run `scripts/pg_migrate.sql`.
2) In Netlify, create a new site from your repo. Build dir: `web` (handled by `netlify.toml`).
3) Add env vars (`PG_CONNECTION_STRING`, `JWT_SECRET`).
4) Deploy, then open `/login.html` to sign in. Seed an admin row manually for first login.


