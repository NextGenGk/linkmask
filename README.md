# LinkMask

Paste any long URL (e.g. a Lovable.app-hosted site) and get back a short,
masked URL under your own domain. When someone visits the short link, the
address bar shows only your domain — the original source is never revealed
(unless the source blocks iframe embedding, see "Known limitations" below).

## Stack

- Next.js 14 (App Router) + TypeScript
- Prisma + PostgreSQL (built/tested against Neon)
- Clerk for authentication
- Tailwind CSS
- Upstash Redis for rate limiting (optional — falls back to in-memory)

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create a Postgres database** (Neon is the easiest free option:
   https://neon.tech — create a project, copy the connection string).

3. **Create a Clerk application** at https://dashboard.clerk.com and grab
   your publishable + secret keys.

4. **Copy the env file and fill in your values**

   ```bash
   cp .env.example .env
   ```

   Required:
   - `DATABASE_URL` — your Postgres connection string
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY`
   - `NEXT_PUBLIC_APP_URL` — `http://localhost:3000` for local dev

   Optional:
   - `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` — for real,
     multi-instance-safe rate limiting. If left blank, an in-memory limiter
     is used instead (fine for local dev, NOT safe for a multi-instance
     production deploy since it resets per server instance).

5. **Push the Prisma schema to your database**

   ```bash
   npx prisma migrate dev --name init
   ```

6. **Run it**

   ```bash
   npm run dev
   ```

   Visit `http://localhost:3000`, sign up, and paste a URL on `/dashboard`.

## How masking works

1. When you submit a URL, the server sends a `HEAD` (falling back to `GET`)
   request to the target and inspects the response headers.
2. If `X-Frame-Options: DENY`/`SAMEORIGIN` is present, or a
   `Content-Security-Policy` header includes a restrictive
   `frame-ancestors` directive, the target **blocks iframe embedding**.
3. If embedding is allowed, the link is marked `framingBlocked: false` and
   `/s/{slug}` renders the target inside a full-viewport, sandboxed
   `<iframe>`. The address bar keeps showing your domain.
4. If embedding is blocked, the link is still created, but `/s/{slug}`
   performs a normal server-side redirect instead — the real domain
   becomes visible, since there's no way around a site's own framing
   policy. The dashboard shows a "Redirect only" badge on these links so
   you know upfront which ones actually mask the URL.

## Security notes

- **SSRF protection**: before checking headers or creating a link, the
  target URL's hostname is resolved and checked against localhost,
  private IP ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and
  link-local addresses (`169.254.0.0/16`, which includes cloud metadata
  endpoints like `169.254.169.254`). This check runs on the resolved IP,
  not just the string, to prevent DNS-rebinding bypasses.
- **Sandboxed iframe**: the mask page's iframe uses a `sandbox` attribute
  permitting scripts, same-origin, forms, and popups — enough for most
  SPA auth/quiz flows to function, while still restricting top-level
  navigation hijacking.
- **Ownership checks**: deleting a link verifies `userId` ownership
  server-side before allowing the delete.

## Known limitations (good V2 improvements)

- **The framing check only runs once, at link-creation time.** If a site
  later adds `X-Frame-Options` after you've already created a "Masked"
  link, that link will start failing to load in the iframe (browsers
  enforce the header at render time, independent of what LinkMask
  recorded). A good follow-up: a periodic cron job (e.g. via Vercel Cron
  or Inngest, which is already in this stack's spirit) that re-checks all
  `framingBlocked: false` links and flips them to `true` if the target's
  headers changed.
- **Client-side JS bundles aren't rewritten.** This project intentionally
  uses the iframe approach (not a full HTML-rewriting reverse proxy), so
  there's no string-replacement risk breaking a target site's compiled JS.
  The tradeoff: sites that actively detect/break out of iframes (rare, but
  possible via `if (window.top !== window.self) window.top.location = ...`)
  will still escape the mask. There's no way to prevent this without a
  full proxy, which trades this problem for the JS-bundle-rewriting
  problems described earlier in this project's design discussion.
- **In-memory rate limiter is single-instance only.** Set up Upstash
  Redis before deploying to more than one server instance (e.g. Vercel's
  default serverless deployment already counts as effectively
  multi-instance).

## Project structure

```
app/
  page.tsx                    Landing page
  sign-in/[[...sign-in]]/     Clerk sign-in
  sign-up/[[...sign-up]]/     Clerk sign-up
  dashboard/
    page.tsx                  Server component — fetches user's links
    DashboardClient.tsx       Client component — form, table, copy/delete
  s/[slug]/
    page.tsx                  Public short-link resolver
    IframeMask.tsx             The masking iframe with loading state
    not-found.tsx              Branded 404 for missing slugs
  api/links/
    route.ts                  POST create / GET list
    [id]/route.ts             DELETE a link (ownership-checked)
lib/
  prisma.ts                   Prisma client singleton
  ssrf.ts                     SSRF protection (DNS resolution + IP checks)
  frameCheck.ts               X-Frame-Options / CSP detection
  rateLimit.ts                Upstash or in-memory rate limiting
prisma/schema.prisma          Database schema
middleware.ts                 Clerk route protection
```
