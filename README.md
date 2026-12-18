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

### Homepage portal columns

The homepage combines local Jobs/Results with sourced Yojana, admit card,
answer key, admission, document, trade-job, and syllabus links. External entries
show their source. Yojana entries first open local guides at `/yojana/[slug]`
with eligibility, benefits, documents, fees and application steps; official
portal links are inside those guides. Other sourced categories still open their
source pages and do not claim that an application is still open.

Refresh the public Sarkari Result category lists with Python 3:

```sh
python3 scripts/refresh-home-updates.py
```

The script validates the source structure and writes `data/home-updates.json`
atomically. On fetch/parse failure the existing snapshot is retained. Official
scheme, document, and syllabus resources are curated in
`data/official-resources.json`; review those links when refreshing. The displayed
update date records snapshot generation, not a notice's publication date.
Snapshots are bundled with the app: refresh and rebuild/redeploy to publish new
entries. No automatic background refresh is configured.

Yojana guide content and section-level sources are maintained in `data/yojana.ts`.
Update `reviewedAt` only after checking the cited official guidance. The
`detailPath` fields in `data/official-resources.json` preserve internal Yojana
navigation when the headline snapshot is refreshed.

All Yojana guides use the shared notice-style template in
`components/yojana/SchemeDetail.tsx`: short details, dates/fees, age conditions,
beneficiaries, eligibility, documents, application channels, numbered steps,
source-link tables and FAQs. FAQ answers reuse the scheme sections so fees and
requirements remain consistent. Review dates are labelled separately from
application dates; the template does not invent announcement or closing dates.
