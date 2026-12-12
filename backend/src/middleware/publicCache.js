import { REFRESH_COOKIE } from '../services/auth.js';

/**
 * Lets the CDN and the visitor's browser keep a short-lived copy of public, read-only pages.
 *
 * Without this every page view waits for the API, which on a sleeping host can take close to a minute.
 * With it, a visitor gets an instant answer from the edge while a fresh copy is fetched in the background
 * (stale-while-revalidate), so edits made in the admin panel appear within about a minute.
 */
const PUBLIC_READS = [
  /^\/home$/,
  /^\/organization$/,
  /^\/settings\/public$/,
  /^\/(campaigns|events|news|gallery|team|categories|packages)(\/[a-z0-9-]+)?$/,
  /^\/events\/calendar$/,
  /^\/pages\/[a-z0-9-]+$/,
  /^\/library$/,
];
// Words that mean "private or management route", whatever the pattern above allows.
const NEVER = /\/(manage|options|performance|file|feedback|volunteer-options)(\/|$)/;

// Kept short so a report or campaign saved in the admin panel shows on the website within about a minute.
export const PUBLIC_CACHE = 'public, max-age=0, s-maxage=15, stale-while-revalidate=45';

export function publicCache(req, res, next) {
  const cacheable = req.method === 'GET'
    && !req.headers.authorization
    && !req.headers.cookie?.includes(REFRESH_COOKIE)
    && PUBLIC_READS.some((rule) => rule.test(req.path))
    && !NEVER.test(req.path);
  if (!cacheable) return next();
  const send = res.json.bind(res);
  // Only successful, cookie-free answers are cached; errors and logins stay uncached.
  res.json = (body) => {
    if (res.statusCode === 200 && !res.getHeader('Set-Cookie')) {
      res.set('Cache-Control', PUBLIC_CACHE);
      // Older Vercel projects only cache answers from an outside server when this is set.
      res.set('x-vercel-enable-rewrite-caching', '1');
    }
    return send(body);
  };
  return next();
}
