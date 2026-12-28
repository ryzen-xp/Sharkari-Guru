# Google Search setup

## Deploy and verify ownership

1. Set `SITE_URL=https://www.sharkariguru.online` and the correct `API_ORIGIN` in the frontend hosting environment. `API_ORIGIN` must point to the backend serving published notices.
2. In [Google Search Console](https://search.google.com/search-console), add the URL-prefix property `https://www.sharkariguru.online/` and choose the HTML tag verification method.
3. Copy only the `content` value from Google's verification meta tag into `GOOGLE_SITE_VERIFICATION` in the frontend environment. Rebuild and deploy. The root layout emits the tag on the homepage. Do not use the AdSense publisher ID here.
4. Click Verify in Search Console. Alternatively, a Domain property requires Google's DNS TXT record at the domain provider; the HTML tag does not verify a Domain property.
5. Confirm `/robots.txt`, `/sitemap.xml` and `/ads.txt` return 200 on the live domain. Submit `sitemap.xml` in Search Console's Sitemaps section.
6. Inspect the homepage and a published notice with URL Inspection; run Test Live URL and request indexing. Track indexing errors and search performance in Search Console.

The application supports verification but does not create a Search Console property, verify ownership or submit a sitemap automatically. Those steps require the owner's Google account and verification token.

Configure the hosting provider to redirect HTTP and the non-www hostname to HTTPS on `www.sharkariguru.online`, preserving the path and query. Canonical tags identify the preferred URLs; they do not configure DNS or redirects. Protect staging deployments with the host's preview access controls.

## Automatic site behavior

- `/sitemap.xml` includes public categories, information pages, bundled scheme guides and all published notices from the API, revalidating every 60 seconds. CMS notices override bundled schemes with the same URL. It excludes account pages, staff pages, search results and the coming-soon experts page. API failures fail the sitemap request instead of silently publishing a partial notice list.
- `/robots.txt` links to the sitemap and excludes admin, staff, setup and API paths. The file does not provide access control. Private/account pages also have `noindex` metadata; crawlers must be able to fetch a page to read its `noindex` tag.
- Public pages have specific titles, descriptions, canonical URLs and social metadata. Paginated category pages have their own canonical URLs. Filtered category views and internal search results are marked `noindex`.
- Notice pages have breadcrumb structured data and Article markup, or JobPosting markup when eligible. Missing notices use Next.js's not-found handling.
- Sitemaps use publication timestamps, never draft-edit timestamps. Bundled scheme review dates remain distinct from original publication dates.
- Internal category links, notice links and pagination use crawlable links. Fonts are served locally, and the AdSense script loads asynchronously. No live performance score is implied by these settings.

The current sitemap uses a single file. Split it before the site reaches the sitemap limit of 50,000 URLs or 50 MB uncompressed.

## Google job-search fields

The notice editor's Google job search section is available for Jobs and 10th/ITI notices. Enable it only for one verified role at a specific physical work location. Supply the role title, actual hiring employer, city, state/region, two-letter country code, original employer posting date and confirmed closing date. Include full duties, qualifications and application instructions in the article and retain official application/source links.

The fields are stored in the existing `editorFields` object; no database migration is required. Integrations can supply `jobSeoEnabled: "true"`, `jobTitle`, `organization`, `jobDatePosted`, `jobCity`, `jobRegion`, `jobCountry`, and the ordinary `dates.last` and `bodyMarkdown` fields.

Do not enable it for results, admit cards, exams without an actual job opening, multi-role roundups, remote work or unspecified locations. The current structured-data implementation supports one physical location. It omits markup for incomplete, future-dated, explicitly closed or expired openings. Date-only closing deadlines are interpreted as end of day in India (IST); do not use this opt-in if an earlier precise cutoff makes that inaccurate. Cached markup can take about 60 seconds to refresh after the deadline. Expired notices remain accessible as articles.

Test a deployed eligible URL in [Google's Rich Results Test](https://search.google.com/test/rich-results). Valid markup makes a page eligible for search features; Google decides whether to display it. See [Google's job-posting requirements](https://developers.google.com/search/docs/appearance/structured-data/job-posting).

## Editorial and performance review

- Write original, accurate summaries and descriptive titles. Include verified eligibility, fees, deadlines, application steps and official source links. Avoid copied promotion and keyword stuffing.
- Recheck the official source when correcting a notice. Close or unpublish withdrawn vacancies promptly, and retain clear historical context for expired notices. Software cannot verify source facts automatically.
- Check the live site on a phone and in [PageSpeed Insights](https://pagespeed.web.dev/) after deployment. Review Core Web Vitals in Search Console and avoid ads that obscure content or cause layout shifts.
- Run `pnpm typecheck`, `pnpm lint`, `pnpm test:seo` and `pnpm build` before deploying.

Follow [Google's SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide). AdSense is separate from organic ranking; neither these changes nor Search Console verification guarantees indexing or a top position.
