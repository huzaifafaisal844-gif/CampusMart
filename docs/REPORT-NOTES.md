# Report notes (evidence and tables for the 10–15 page report)

Raw material for the technical report. Numbers were measured on this build; re-run the scripts on your own machine
and deployment and replace them before submitting.

## 1. Rendering strategy matrix (M2.2) — see `next build` output

| Page | Strategy | Implementation | Why |
|---|---|---|---|
| `/help/[[...slug]]` | SSG | `generateStaticParams` returns `[]`, topics and articles; `dynamicParams = false` | Content ships with the code and is the same for everyone; build once, serve from the CDN, unknown paths are 404 without server work. |
| `/` | ISR 60 s | `revalidate = 60`; data from `unstable_cache` tagged `products` | Public, SEO-critical, same for everyone; a minute of staleness is fine and product edits also drop the tag. |
| `/vendors/[slug]` | ISR 60 s | `revalidate = 60`, `generateStaticParams` for approved shops, tag `vendor:<slug>` | Storefronts change rarely; profile edits revalidate the tag. `/s/:slug` rewrites here. |
| `/products/[id]` | ISR + on-demand | `revalidate = 60`, top 100 most-ordered prebuilt, rest on first request; tags `products`, `product:<id>` | Must be indexable and fast; vendor Save = `revalidateTag(tag, "max")` (fresh within the window), Publish now = `updateTag` (immediate). |
| `/products` | ISR + on-demand | `src/proxy.ts` rewrites `/products?q=&category=&min=&max=&sort=&cursor=` to the internal route `/catalogue/[key]`, where `key` is the validated, canonical query as base64url (`src/lib/catalogue-key.ts`). That page has `revalidate = 60`, prebuilds `/catalogue/all` (no filters) and renders other searches on first request; data tagged `products` | Reading `searchParams` would make the page dynamic. Folding the query into a path segment makes every search a cached ISR page, while the address bar keeps `/products?...`. Canonicalising (fixed order, defaults and junk dropped) keeps `?sort=new&utm=x` on the same cached page. Build output shows `● /catalogue/all`. |
| `/categories/[...path]` | ISR | top-level categories prebuilt, deeper paths on first request (`dynamicParams = true`) | Bounded set, SEO-relevant, cheap to generate lazily. |
| `/account/*`, `/vendor/*`, `/admin/*` | SSR (dynamic) | `cookies()` in `getUser()`; no caching of personal data | Personalised and must always be fresh. |
| Stock badge | CSR | `StockBadge` (SWR, 5 s polling of `/api/products/[id]/stock`, `no-store`) | Changes every reservation; the surrounding page stays static. |
| Reviews | Streamed SSR | `<Suspense>` around `Reviews` inside the product page | Shell (title, price, Reserve) isn't blocked by the reviews query. |

Catalogue cache limit: each distinct search is one cache entry. Next's ISR cache is an LRU in memory with files
on disk, so rare searches fall out; on Vercel the entries live in its data cache. Cache hits show as `x-nextjs-cache: HIT`.
`/catalogue/` is disallowed in `robots.ts` and the page's canonical URL is `/products`, so search engines only see the public URL.

## 2. Client components (M2.3)

| Component | Why it needs `"use client"` |
|---|---|
| `components/NavLink` | `usePathname` for active link + `aria-current` |
| `components/SearchBox` | `useRouter`/`useSearchParams`, debounced `router.replace`, suggestions fetch |
| `components/SegmentError` (+ every `error.tsx`) | Error boundaries must be client components; `retry()` button |
| `products/[id]/_components/StockBadge` | SWR polling (CSR requirement) |
| `products/[id]/_components/ReserveForm` | Quantity picker state, `useActionState` for pending/error |
| `products/[id]/_components/WishlistButton` | Optimistic toggle with rollback |
| `products/[id]/_components/ReviewForm` | `useActionState` field errors |
| `catalogue/[key]/_components/FilterDrawer` | Open/close state on phones |
| `(auth)/_components/AuthForms` | `useActionState` for login/register |
| `vendor/_components/ProductForm`, `RowActions`, `OrderStatusForm` | Form state, two-step delete, pending states |
| `admin/_components/AdminButton` | `useTransition` pending state for bound actions |
| `(marketing)/_components/HeroStage`, `HeroBooks` | WebGL needs the browser; loaded with `next/dynamic` only on ≥900 px screens after idle |
| `(marketing)/_components/Parallax` | Pointer position → CSS variables on the pinned board, no re-renders |
| `(marketing)/_components/ReserveRoute` | Pinned scroll stage: reads scroll position in one rAF-throttled listener and draws the reservation route, the step highlight and the counters straight onto the DOM. Server HTML is the finished route and the full step list, so no-JS and crawlers see everything |
| `components/InkLens` | Interactive background: pointer position (eased in rAF) moves a CSS mask over a red-ink copy of the contour tile. Viewport-sized fixed layer, frame loop stops when settled, off on touch and reduced motion |
| `(marketing)/_components/FaqObjects` + `FaqScene.ts` | 3D help cards: three.js imported only near the band on wide mouse screens; one shared renderer copies each object to its card's 2D canvas; hover turntable eases with `1-exp(-10dt)` and returns along the shortest angle |
| `components/Carousel` | Previous/Next buttons and arrow keys for the shelf row; the row itself is a native scroll-snap list that works without JS |
| `global-error.tsx` | Required to be a client component |

No page or layout file has `"use client"`.

## 3. Route groups, layouts, special files (M1.3–M1.5)

- `(marketing)` home + help (header without search) · `(shop)` catalogue, product, categories, vendors (header **with** search, footer) · `(auth)` minimal centred layout · `(dashboard)` signed-in areas with nested `account/`, `vendor/`, `admin/` layouts whose sidebars persist.
- Groups used only to scope loading skeletons: `account/(home)`, `account/orders/(list)`, `vendor/products/(list)`. Reason: a `loading.tsx` above a page that calls `notFound()` starts streaming with status 200, so a foreign order would return 200 + not-found UI instead of a real 404 (verified with curl and Playwright).
- Skeletons (`loading.tsx`) on: auth, account home, order list, wishlist, admin, vendor dashboard, vendor orders, vendor product list, new product, help, catalogue, categories, product page, vendors. Two pages have none on purpose: `account/orders/[orderId]` and `vendor/products/[id]/edit`. Both call `notFound()` for someone else's order or product, and a loading boundary would turn that 404 into a 200 (the e2e test "another buyer's order is a 404" fails with one in place).
- Internal route `/catalogue/[key]`: the catalogue page lives here and is reached through the `proxy.ts` rewrite of `/products` (see section 1).
- Private folders: `_components`, `_content`.
- Root `template.tsx` wraps every page in React's `<ViewTransition>`, so each navigation slides the old page out and the new one in (the header has its own transition name and stays put). It has to be a template: a layout keeps its instance between navigations, so the transition would never re-run. Product images share a name (`product-<id>`) between the card and the product page, so the picture morphs from the grid into place.
- `error.tsx` in every major segment (shared `SegmentError`, `retry()`), `not-found.tsx` at root, `products/[id]` and `account/orders/[orderId]`, `global-error.tsx` at root.

## 4. Security (M3, section 7)

- Passwords: bcrypt cost 10; constant-time path for unknown emails (dummy hash).
- Sessions: 32 random bytes in an `HttpOnly`, `SameSite=Lax`, `Secure` (prod) cookie; only the SHA-256 is stored in `sessions`.
- Two-level protection: `src/proxy.ts` redirects signed-out users from `/account`, `/vendor`, `/admin` to `/login?next=`; every protected page, Server Action and handler re-checks role (`requireRole`) and ownership (in the SQL `where`). Wrong role → 404.
- `next` validated by `safeNext` (relative, no `//`, no backslash). Unit-tested.
- Zod on every action and handler; prices, stock and ownership re-read from the DB, never trusted from the client.
- Parameterised SQL only (Drizzle `sql` template tags and `pg` placeholders); LIKE wildcards escaped.
- Server Actions are POST-only with origin checks (CSRF-safe).
- Login rate limit: 5 attempts / 15 min per IP+email (in-memory; Redis for multi-instance — known limitation).
- Uploads: type + size + count validated, server-generated UUID names, served by a handler that only accepts that name pattern.
- `/api/revalidate`: secret compared with `timingSafeEqual`.
- Uploads: photo bytes are stored in Postgres (`upload_files`, migration `0002`) and served by `/api/uploads/[name]` with an immutable cache header, so they work on serverless hosts with no writable disk. At most 5 photos, 2 MB each and 4 MB per save (Vercel's request limit is 4.5 MB).
- Known limitations: in-memory rate limiter (per server instance); photos share the database's storage quota (move to S3/R2/Vercel Blob at scale); vendor order status covers orders that mix vendors.

## 5. Database (M4.1) — measured on 100,000 products / 100,000 orders

| Query | Before | After | Index |
|---|---|---|---|
| Catalogue, newest first | 21.08 ms (Seq Scan) | 0.05 ms (Index Scan) | `products_published_new_idx (created_at desc, id desc) where status='published'` |
| Search ILIKE '%calculus%' | 47.49 ms (Seq Scan) | 0.61 ms | same partial index walked in order + filter |
| Rare search ILIKE '%tanenbaum%' | 47.63 ms | 3.80 ms | `products_title_trgm_idx` (GIN, pg_trgm) available; planner prefers the ordered index for LIMIT 25 |
| Price sort, deep page via OFFSET 20000 | 42.58 ms | 22.94 ms | `products_published_price_idx (price_cents, id) where status='published'` |
| Same page via keyset `(price_cents,id) > (…)` | 15.87 ms | **0.07 ms** | same index; keyset is ~330× faster than OFFSET at this depth |

Full plans: `docs/explain-before.md`, `docs/explain-after.md`. Migration: `drizzle/0001_perf_indexes.sql`.

**N+1** (`npm run n+1`, catalogue cards with vendor name + average rating): before 49 queries / 13.2 ms, after 1 query / 0.7 ms.

**Pooling:** one `pg.Pool` per server process (`DB_POOL_MAX`). On serverless each function instance opens its own pool, so
hundreds of cold instances could exhaust Postgres `max_connections`; point `DATABASE_URL` at a transaction pooler
(Neon `-pooler`, Supabase 6543, PgBouncer) and keep `DB_POOL_MAX` small.

**Slow-query log:** every pool query is timed (`src/db/index.ts`); e.g. during build: `{"level":"warn","msg":"slow_query","durationMs":453,"sql":"select v.id, v.slug ... from vendors"}` — the vendor-directory rating subquery, a good next index candidate.

## 6. Front-end performance (M4.2) — Lighthouse 12, mobile, local production build

Two throttling modes were measured on the same build. "Simulated" is Lighthouse's default: it loads the page
unthrottled and *estimates* a slow phone from that trace, so on a busy 4-core container identical runs swing by up
to 1.5 s. "Devtools" really slows the network and CPU while loading, and is steady. Run each page 3–5 times on your
own machine and report the median.

| Page | Perf | A11y | Best pr. | SEO | LCP, devtools | LCP, simulated (5 runs) | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| `/` | 95–99 | 100 | 100 | 100 | **1.6 s** | 2.1–2.8 s | 0 | 80–120 ms |
| `/products` | 91–99 | 100 | 100 | 100 | **1.6 s** | 2.1–3.5 s, median 2.3 s | 0 | 80–170 ms |
| `/products/[id]` | 95–99 | 100 | 100 | 100 | **1.6 s** | 1.9–2.7 s | 0 | 60–120 ms |

Before this round (simulated): `/` 3.4 s, `/products` 3.4 s, `/products/[id]` 2.7 s.

What changed, and why:
- **Contour background**: path data rewritten as whole-pixel relative steps, 39.8 KB → 8.4 KB gzip. It is a CSS background, so it was fetched at high priority before the first paint on every page.
- **Below-the-fold sections skip layout** (`content-visibility: auto` on the home bands and on product cards after the fourth). Their lazy pictures no longer download during the first paint. Before, ~30 shelf, shop and card images were in flight before LCP.
- **Catalogue**: the first four cards load eagerly at high priority with synchronous decoding (the LCP image was a lazy, low-priority card picture). The page is now static ISR HTML instead of a per-request render.
- Tried and rejected: inlining the CSS (`experimental.inlineCss`) made the HTML 48 KB and LCP worse; not preloading the font delayed first paint by 0.3 s.
- What's left in the critical path is Next.js and React themselves (~110 KB gzip of the 178 KB below) plus one 26 KB font.

### Bundle analysis (`npm run analyze`, report in `docs/bundle/client.html`)

JavaScript the home page downloads before any scrolling, gzip, measured with `node scripts/js-weight.mjs` (Playwright sums every chunk the page loaded):

| | Home page JS | Largest chunk |
|---|---|---|
| Before: three.js imported statically by `HeroStage` and `FaqObjects` | 308 KB (21 chunks) | three.js, 133 KB |
| After: `next/dynamic` / `import()` when the band nears the screen, wide screens with a mouse only | **178 KB** | react-dom, 72 KB |

The largest client component bundle was the 3D layer (`HeroBooks`, `FaqScene` → three.js). Phones never download it.

## 7. Design notes

- Direction "stencil notice board": paper `#f2efe6`, ink `#15171a`, one red `#b5301a` (4.6:1 on paper, 5.3:1 white on red), Public Sans via `next/font`.
- Generative art "Margin Drift" (`src/lib/art.ts`): seeded value-noise flow field traced into evenly spaced streamlines (Jobard–Lefer style), drawn as dashed stencil strokes; the two longest lines are "underlined in red". Rendered to SVG on the server, seeded by vendor slug / product id / category path — every shop, product and category has its own cover with zero client JS.
- 3D: lit stack of textbooks (Three.js, PBR materials, soft shadows, damped pointer orbit, pauses off-screen, still frame on `prefers-reduced-motion`).

## 8. AI declaration (section 13)

This codebase was generated with an AI assistant (Claude). Declare it in the report, and make sure every member can explain
every file before the viva. Commit it in meaningful pieces from each member's account rather than one bulk commit.

## Visual layer (generated art)

- Product pictures: `npm run catalog:art` draws 80 two-ink illustrations (20 shelves x 4 variants).
- Page background: `node scripts/catalog-art/background.mjs` draws a seamless 960 px tile of survey-map contour lines (sum of waves with whole-number frequencies, so it wraps; marching squares joined into polylines; 40 KB gzipped).
- Shop covers: `components/ShopCover` draws each approved shop as a market stall (striped awning, initials sign, counter) with its newest products pinned up. Colours come from a hash of the shop slug, so a shop keeps its look; every sign colour passes 4.5:1 contrast.
- `robots.ts` fix: `Disallow: /vendor` also blocked `/vendors` (all shop pages) because robots rules match prefixes; it is now `/vendor/`.
- Interactive background: the same script also writes `bg-contours-ink.svg` (red lines) for the pointer lens.
- 3D: the "Sell here" book stack and the four help-card objects (hourglass, magnifier, map pin, coins) are built from three.js primitives, so no model files are downloaded.

## Round 5: calmer pictures, believable listings, phone hero

- Product pictures now sit on four muted paper stocks (`BG` in `scripts/catalog-art/draw.mjs`). The ink objects keep their colour, so the red is left for prices and the main button.
- The seed matches sellers to what they sell (`SELLS` in `scripts/seed.ts`): Campus Bakes sells baked goods, Calc Kings sells calculators, societies sell merch, tutoring and books. Named students sell second-hand books and kit. Conditions depend on the item: books can show highlighting, electronics are boxed or used, clothes have a size, and food and services have none. The art-supplies items are now pencils, matching the picture.
- On phones the hero board shows two cards side by side with the note below, and titles wrap to two lines. The board picks one card per category.
- The scrolling red ticker is gone.
