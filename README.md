# CampusMart

A multi-vendor campus marketplace for CSC337 Advanced Web Technologies (Lab Terminal).
Student societies and shops list products; students browse, reserve, review; an admin moderates.

Next.js 16.5 (App Router, TypeScript strict) · PostgreSQL 16 · Drizzle ORM · own auth (bcrypt + DB sessions) · Zod · SWR · Three.js (home hero only) · Vitest · Playwright

**Deployed URL:** _add after deployment_

## Setup

```bash
npm install
cp .env.example .env.local      # then edit DATABASE_URL and REVALIDATE_SECRET
cp .env.local .env              # drizzle-kit and the scripts read .env
npm run db:migrate              # schema + performance indexes (drizzle/)
npm run db:seed                 # 50 vendors, 2,000 products, 500 users, 5,000 orders
npm run build && npm start      # http://localhost:3000
```

Local Postgres with Docker: `docker run -d --name campusmart-db -e POSTGRES_USER=campus -e POSTGRES_PASSWORD=campus -e POSTGRES_DB=campusmart -p 5432:5432 postgres:16`

For performance work seed more rows: `SEED_PRODUCTS=100000 SEED_ORDERS=100000 npm run db:seed`.

Demo accounts (password `password123`): `buyer@campusmart.test`, `vendor@campusmart.test`, `admin@campusmart.test`.

## Environment variables

| Name | Purpose | Public? |
|---|---|---|
| `DATABASE_URL` | Postgres connection. On Vercel/serverless use the **pooled** URL (Neon `-pooler` host or PgBouncer) | no |
| `DB_POOL_MAX` | Max connections per server instance (default 10; use 1–5 on serverless) | no |
| `REVALIDATE_SECRET` | Shared secret for `POST /api/revalidate` (`x-revalidate-secret` header) | no |
| `NEXT_PUBLIC_SITE_URL` | Base URL for sitemap, canonical and Open Graph URLs | yes |
| `UPLOAD_CDN_HOST` | Optional object-storage host added to `images.remotePatterns` | no |
| `SLOW_QUERY_MS` | Queries slower than this are logged as `slow_query` (default 200) | no |
| `LOG_SQL` | `1` logs every SQL statement (used for N+1 counts) | no |

## Scripts

| Command | What it does |
|---|---|
| `npm test` | 24 Vitest tests (validation, money, open-redirect guard, rate limit, cursors, art) + DB concurrency test |
| `PW_CHROMIUM=<path> npm run test:e2e` | Playwright: register → browse → reserve → view order; foreign order is 404 |
| `npm run race -- [productId] [buyers]` | Fires N simultaneous reservations at the last unit; exactly one succeeds |
| `npm run explain -- before\|after` | EXPLAIN ANALYZE of the hot queries → `docs/explain-<label>.md` |
| `npm run catalog:art` | Redraws the 80 product illustrations in `public/catalog` (needs Playwright's Chromium) |
| `npm run n+1` | Query count / time of the catalogue cards, N+1 vs one query |
| `npm run analyze` | Bundle analyzer (webpack build) |
| `npm run typecheck`, `npm run lint` | Strict TS and ESLint |

## Route handlers

| Route | Notes |
|---|---|
| `GET /api/products?q=&category=&cursor=` | Keyset-paginated JSON, feeds search suggestions |
| `GET /api/products/[id]/stock` | `no-store`, polled by the live stock badge |
| `POST /api/revalidate` | `x-revalidate-secret` header, body `{"tag":"products"}` or `{"path":"/products/12"}` |
| `GET /api/health` | DB ping latency + pool stats; 503 when the DB is down |

All errors use one shape: `{ "error": { "code": "not_found", "message": "..." } }` with 400/401/403/404/409/429/503.

Bundle report: `docs/bundle/client.html` (`npm run analyze`), JS weight per page: `node scripts/js-weight.mjs`.

See `docs/REPORT-NOTES.md` for the rendering matrix, client-component table, app tree, security notes and measured results.
