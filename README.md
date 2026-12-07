# Velo dashboard

Merchant dashboard (invoices, API keys, webhooks, payout address, settlements) and the hosted checkout page `/pay/:id` (QR code / SEP-7 link, Freighter, live "Paid" via SSE).

> Status: **testnet only.** See [velo-core: Before mainnet](https://github.com/daniel6yi8-gif/velo-core#before-mainnet).

Velo is split into three repos:

| Repo | What |
|---|---|
| [velo-core](https://github.com/daniel6yi8-gif/velo-core) | API (NestJS), Horizon reconciler (Rust), Postgres schema |
| [velo-dashboard](https://github.com/daniel6yi8-gif/velo-dashboard) | Merchant dashboard + hosted checkout (`/pay/:id`), Next.js |
| [velo-sdk](https://github.com/daniel6yi8-gif/velo-sdk) | `@velo/pay`: create invoices, verify webhooks |

The home page `/` is a static landing page, `public/landing.html` (served via a rewrite in `next.config.ts`; Tailwind from its CDN, no build step).

## Run it

Needs Node 22+ and a running [velo-core](https://github.com/daniel6yi8-gif/velo-core) API.

```bash
cp .env.example .env.local   # NEXT_PUBLIC_API_URL = the API, default http://localhost:3001
npm ci && npm run build && npm start   # :3000
```

The API must list this origin in its `CORS_ORIGINS`, and in production share a parent domain (`COOKIE_DOMAIN`) so the session cookie reaches the dashboard.

MIT licensed.
