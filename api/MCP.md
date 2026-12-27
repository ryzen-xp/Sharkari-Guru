# AI draft connector

This local MCP server lets an AI assistant submit source-backed drafts. It does not fetch arbitrary websites or publish posts. The host assistant uses its browsing tools to read official sources, then calls the connector. Writers edit the draft; another reviewer approves it before publication.

## Setup

1. Install dependencies (`pnpm install`) and build (`pnpm --filter @sharkari/api build`).
2. Restart the API. Its normal startup applies migration `004_publication_integrations.sql`, which adds publication timestamps and connection tokens.
3. Sign in as an active staff member or owner. Open **AI connections** in your workspace (`/staff/integrations`; the owner’s existing `/admin/integrations` link also works). Create a token restricted to the required categories. Copy it once; only its SHA-256 hash is stored in the database. Tokens expire in 30 days and can be revoked from this page. Staff can select only categories where they currently have permission to create posts. Each person can list and revoke only their own connections. The page also provides a copyable MCP configuration with a token placeholder.
4. Add this stdio server to an MCP-compatible local client. Replace the path, origin, and token placeholders:

```json
{
  "mcpServers": {
    "sharkari-guru": {
      "command": "node",
      "args": ["/absolute/path/to/Sharkari-Guru/api/dist/mcp.js"],
      "env": {
        "SHARKARI_API_URL": "https://your-site.example",
        "SHARKARI_API_TOKEN": "YOUR_CONNECTION_TOKEN"
      }
    }
  }
}
```

Use the site origin that proxies `/api` to Fastify, or the API origin directly. HTTP is supported only for localhost development. This is a **stdio** connector for clients that launch local processes; it is not a remotely hosted HTTP MCP endpoint. Keep tokens in the client's private configuration, never in source control or frontend environment variables.

## Tools

The connector sends a category-specific posting guide during initialization and in `get_posting_access`. AI drafts must include a complete `bodyMarkdown` article with at least 400 characters, three meaningful `##` sections, and a titled HTTPS source/action link. Short placeholders are rejected with actionable issues (HTTP 422 through the integration API). These are structural checks, not factual verification; never add filler or invent missing details. Brief source notices can still be handled manually through the staff editor.

Use `extraLinks: [{ "title": "Apply online", "url": "https://official.example/application" }]` for additional verified actions. The portable skill is at `skills/sharkari-posting/SKILL.md` in the repository. Install it in your AI client's skill directory if supported; MCP instructions work independently of skill installation. Rebuild/restart the API and reconnect the local MCP process after updating to load the new schema and guide.

- `get_posting_access`: checks token validity and lists categories currently allowed by both the token and its creator's role.
- `create_draft`: accepts category, slug, and content. Required content fields: `titleEn`, `summary`, `officialUrl`, `sourceUrl`. Optional `bodyMarkdown` enables freeform posts; structured fields include dates, fee, eligibility, vacancies, and application instructions. Markdown is limited to 30,000 characters. URLs must use HTTPS.

Example prompt:

> Read this official recruitment notice using your browser. Check my Sharkari Guru posting access, then create a jobs draft with a source link, verified dates and eligibility, and a Markdown table. Omit information the source does not provide. Do not publish it.

Drafts appear in `/staff`. Saving never makes a post public. The existing workflow remains draft → submitted → approved → published. Self-approval is prohibited, including for owners. An AI draft is attributed to the connection creator, so another authorized reviewer must approve it. Reusing a category/slug returns a conflict instead of duplicating the post; after a timeout, check the dashboard before retrying.

Revoking a token, removing staff access, or deactivating the creator blocks subsequent calls. Category permissions are rechecked on every request. The bearer token authorizes only the integration endpoints; it cannot authenticate to staff publishing routes.

Implemented with the [official MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk). The editor uses [react-markdown](https://github.com/remarkjs/react-markdown) and GFM, with raw HTML disabled.
