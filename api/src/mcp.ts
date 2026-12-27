import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';
import { fileURLToPath } from 'node:url';
import { categories } from './content-schema.ts';
import { postingGuide, draftQualityErrors } from './posting-guide.ts';
import { assembleTemplate, categorySchema, templateFields, templateInput } from './post-templates.ts';

export function createDraftServer(origin: string, token: string) {
  const url = new URL(origin);
  if (url.origin !== origin || url.username || url.password || (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))) throw new Error('SHARKARI_API_URL must be an HTTPS origin, or HTTP localhost for development.');
  if (!/^sg_[a-f0-9]{64}$/.test(token)) throw new Error('Set SHARKARI_API_TOKEN to a connection token created in the staff workspace → AI connections.');
  const server = new McpServer({ name: 'sharkari-guru-drafts', version: '1.1.0' }, { instructions: postingGuide });
  const call = async (path: string, body?: unknown) => {
    try {
      const response = await fetch(new URL(path, url), { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}), redirect: 'error', signal: AbortSignal.timeout(15000) });
      const data = await response.json();
      return { content: [{ type: 'text' as const, text: JSON.stringify(data) }], isError: !response.ok };
    } catch { return { content: [{ type: 'text' as const, text: 'The draft API is unavailable. Check the API URL and connection, then retry. Before retrying creation after a timeout, check the dashboard for the slug to avoid duplicates.' }], isError: true }; }
  };
  server.registerTool('get_posting_access', { description: 'Check which categories this connection can create drafts in. Does not grant publication permissions.', inputSchema: z.object({}), annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false } }, async () => call('/api/v1/integrations/access'));
  const https = z.string().max(2048).url().startsWith('https://');
  server.registerTool('get_post_template', {
    description: 'Select a category template before drafting. Returns ordered fields and table guidance. Read official sources, fill supported fields, then use create_template_draft.',
    inputSchema: z.object({ category: categorySchema }).strict(),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  }, async ({ category }) => ({ content: [{ type: 'text' as const, text: JSON.stringify({ category, required: ['title', 'slug', 'summary', 'officialUrl', 'sourceUrl'], suggestedFields: templateFields[category], steps: ['Check posting access', 'Read official notice', 'Fill verified fields in order; omit unknown fields', 'Add structured dates, vacancies and optional tables', 'Preview with create_template_draft previewOnly=true', 'Save with previewOnly=false'], tables: { jobs: 'Post / category / vacancies / qualification; physical standards only where applicable', 'answer-key': 'Paper / answer key link; objection dates and fees where confirmed', general: 'Use title, columns and rows; every row must match the columns. Blank columns are omitted.' }, instructions: postingGuide }) }] }));
  server.registerTool('create_template_draft', {
    description: 'Preferred draft tool: fill the selected category template with verified fields and optional tables. The server builds the complete article and retains editable fields. previewOnly=true performs no writes. Saving requires human publication review.',
    inputSchema: templateInput,
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  }, async input => {
    try {
      const content = assembleTemplate(input);
      const issues = draftQualityErrors({ bodyMarkdown: content.bodyMarkdown });
      if (String(content.bodyMarkdown).length > 30000) issues.push('Keep the complete article under 30,000 characters.');
      if (input.previewOnly) return { content: [{ type: 'text' as const, text: JSON.stringify({ content, issues, saved: false }) }] };
      if (issues.length) return { content: [{ type: 'text' as const, text: JSON.stringify({ issues, saved: false }) }], isError: true };
      return call('/api/v1/integrations/drafts', { category: input.category, slug: input.slug, content });
    } catch (error) { return { content: [{ type: 'text' as const, text: error instanceof Error ? error.message : 'Invalid template' }], isError: true }; }
  });
  server.registerTool('create_draft', {
    description: postingGuide,
    inputSchema: z.object({
      category: z.enum(categories as [string, ...string[]]),
      slug: z.string().max(180).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
      content: z.object({
        titleEn: z.string().min(3).max(300), titleHi: z.string().max(300).optional(), summary: z.string().min(1).max(10000),
        officialUrl: https, sourceUrl: https, bodyMarkdown: z.string().min(400).max(30000),
        extraLinks: z.array(z.object({ title: z.string().min(1).max(120), url: https }).strict()).max(30).optional(),
        examBody: z.string().max(100).optional(), state: z.string().max(100).optional(), qualification: z.string().max(100).optional(),
        vacancies: z.number().int().nonnegative().optional(), dates: z.object({ start: z.iso.date().optional(), last: z.iso.date().optional(), exam: z.iso.date().optional(), result: z.iso.date().optional() }).optional(),
        fee: z.string().max(10000).optional(), ageLimit: z.string().max(10000).optional(), eligibilityEn: z.string().max(10000).optional(), eligibilityHi: z.string().max(10000).optional(), howToEn: z.string().max(10000).optional(), howToHi: z.string().max(10000).optional(), requiredDocuments: z.string().max(10000).optional(), benefit: z.string().max(10000).optional(), beneficiaries: z.string().max(10000).optional(),
      }).strict(),
    }).strict(),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  }, async input => {
    const issues = draftQualityErrors(input.content);
    if (issues.length) return { content: [{ type: 'text' as const, text: JSON.stringify({ error: 'Draft needs more verified detail', issues }) }], isError: true };
    return call('/api/v1/integrations/drafts', input);
  });
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const origin = process.env.SHARKARI_API_URL ?? '';
  const token = process.env.SHARKARI_API_TOKEN ?? '';
  // Stdio belongs to MCP. Never print tokens or non-protocol output to stdout.
  void serveStdio(() => createDraftServer(origin, token));
}
