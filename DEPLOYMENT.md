# Production deployment — Alleyoops

## Railway (backend)

1. Create a Node service from `backend/` (root directory: `backend`).
2. Add **MySQL** and **Redis** plugins; reference their variables in the service env.
3. Set required variables from `backend/ENV.example`.
4. `SESSION_SECRET_CURRENT` must be **≥ 64 bytes** of random hex.
5. `FRONTEND_URL` = exact Vercel URL (no trailing slash).
6. Health check path: `/health` (public). Send `X-Health-Token: <HEALTH_SECRET>` for service detail.

## Vercel (frontend)

1. Import `frontend/` as the project root.
2. Build: `npm run build` — Output: `dist`
3. Set `VITE_API_URL` = `https://<railway-host>/api`
4. Enable **credentials** for API calls (already configured in `client.js`).

## Schema

Apply the MySQL dump to Railway MySQL before first deploy. The backend expects:

- `audit_log`, `notifications`, `booking_slots`, `courts.deleted_at`, `time_slots.locked_until`, `time_slots.status` including `blocked`.

## Post-deploy smoke test

- `GET /health` → 200
- Public `GET /api/slots`
- Admin login → dashboard
- Create booking → notification bell updates
