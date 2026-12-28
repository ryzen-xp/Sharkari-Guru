export function siteUrl(path = "/"): string {
  const origin = new URL(process.env.SITE_URL || "https://www.sharkariguru.online");
  if (!['http:', 'https:'].includes(origin.protocol) || origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password) {
    throw new Error('SITE_URL must be an HTTP(S) origin without a path, query, or credentials');
  }
  return new URL(path, origin).toString();
}
