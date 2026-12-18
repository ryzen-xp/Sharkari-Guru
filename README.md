# Sharkari Guru

A modern, mobile-first portal for Sarkari jobs, results, admit cards, and exam notices. Built as a UI with dummy data — not affiliated with any government body.

## Run locally

Use Node.js 22.13 or newer and pnpm 11.9.0. Install pnpm once if needed:

```bash
npm install --global pnpm@11.9.0
```

Then install dependencies and start the app:

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
pnpm lint
pnpm build
pnpm start
```

Commit `pnpm-lock.yaml` when dependencies change. In CI, use
`pnpm install --frozen-lockfile` for reproducible installs.

## Deployment URL

Set `SITE_URL` to the full public URL (for example, `https://your-domain.com`)
in your deployment environment before building. It is used to create absolute
Open Graph and Twitter image URLs. On Vercel, `VERCEL_PROJECT_PRODUCTION_URL`
is used automatically when `SITE_URL` is unset. Local development defaults to
`http://localhost:3000` (or the port in `PORT`).

## What’s included

- Homepage with search, categories, latest jobs/results, and closing-soon cards
- Listings with state, qualification, and exam-body filters
- One-page notice details (dates, eligibility, official link)
- Hindi/English, dark mode, saved posts (localStorage), exam calendar
- About, contact, and disclaimer pages

Apply and result links always go to official sites. Sharkari Guru does not accept applications.
