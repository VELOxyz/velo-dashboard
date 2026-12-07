# Contributing

Velo is split across [velo-core](https://github.com/daniel6yi8-gif/velo-core), [velo-dashboard](https://github.com/daniel6yi8-gif/velo-dashboard) and [velo-sdk](https://github.com/daniel6yi8-gif/velo-sdk). The general rules (picking issues, PR checklist, money-code tests) are in [velo-core's CONTRIBUTING.md](https://github.com/daniel6yi8-gif/velo-core/blob/main/CONTRIBUTING.md).

1. Pick an open issue here, comment that you want it, and wait to be assigned.
2. One issue per PR, reference it (`Closes #N`), keep CI green.

## Set up

```bash
cp .env.example .env.local     # NEXT_PUBLIC_API_URL → a running velo-core API
npm ci && npm run dev          # :3000
npm run build                  # what CI runs
```
The landing page is plain HTML at `public/landing.html`; the app is Next.js under `app/`.

Security issues: don't open a public issue. Use **Security → Report a vulnerability** on this repo.
