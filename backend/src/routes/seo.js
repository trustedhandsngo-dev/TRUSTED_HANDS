import { Router } from 'express';
import { Campaign, Event, News, Page } from '../models/index.js';
import { getOrganization, getSetting } from '../services/settings.js';
import { siteUrl } from '../services/email.js';
import { escapeHtml } from '../templates/emails.js';
import { PUBLIC_CAMPAIGN_STATUS } from '../config/constants.js';

const STATIC = {
  '/': ['', ''], '/about': ['About us', 'Our history, mission, team and registration information.'], '/campaigns': ['Campaigns', 'Explore our campaigns and see verified progress.'],
  '/donate': ['Donate', 'Give by UPI or bank transfer. Receipts follow verification.'], '/volunteer': ['Volunteer', 'Join our volunteer team.'], '/volunteer/register': ['Volunteer registration', 'Apply to volunteer.'],
  '/events': ['Events', 'Upcoming and past events.'], '/news': ['News and updates', 'Stories, announcements and reports from our work.'], '/gallery': ['Gallery', 'Photos and videos from our activities.'],
  '/library': ['Digital library', 'Reports, publications and resources to download.'], '/contact': ['Contact us', 'Get in touch with our team.'],
};
const LEGAL = ['privacy-policy', 'terms', 'donation-policy', 'refund-policy', 'volunteer-guidelines', 'disclaimer', 'faq'];
const published = () => ({ status: 'Published', publishedAt: { $lte: new Date() } });
const imageUrl = (media) => {
  if (!media) return '';
  const { url } = media.toJSON();
  return url.startsWith('http') ? url : siteUrl(url);
};

async function describe(path) {
  const [, section, slug] = path.split('/');
  if (STATIC[path]) return { title: STATIC[path][0], description: STATIC[path][1] };
  if (LEGAL.includes(section) && !slug) {
    const page = await Page.findOne({ slug: section, published: true });
    return page && { title: page.seoTitle || page.title, description: page.seoDescription || page.summary, body: page.content };
  }
  if (section === 'campaigns' && slug) {
    const c = await Campaign.findOne({ slug, status: { $in: PUBLIC_CAMPAIGN_STATUS } }).populate('coverImage');
    return c && { title: c.seoTitle || c.title, description: c.seoDescription || c.shortDescription, image: imageUrl(c.coverImage), body: c.fullDescription, crumbs: ['Campaigns', c.title] };
  }
  if (section === 'news' && slug) {
    const n = await News.findOne({ slug, ...published() }).populate('featuredImage');
    return n && {
      title: n.seoTitle || n.title, description: n.seoDescription || n.excerpt, image: imageUrl(n.featuredImage), body: n.content, type: 'article', crumbs: ['News', n.title],
      data: { '@type': 'Article', headline: n.title, datePublished: n.publishedAt, dateModified: n.updatedAt, author: { '@type': 'Person', name: n.author }, image: imageUrl(n.featuredImage) || undefined },
    };
  }
  if (section === 'events' && slug) {
    const e = await Event.findOne({ slug, published: true }).populate('coverImage');
    return e && {
      title: e.seoTitle || e.title, description: e.seoDescription || e.shortDescription, image: imageUrl(e.coverImage), body: e.description, crumbs: ['Events', e.title],
      data: { '@type': 'Event', name: e.title, startDate: e.startDate, endDate: e.endDate, eventStatus: `https://schema.org/${e.status === 'Cancelled' ? 'EventCancelled' : 'EventScheduled'}`, location: { '@type': 'Place', name: e.location, address: e.address || e.location }, image: imageUrl(e.coverImage) || undefined },
    };
  }
  return null;
}

const xml = (v) => escapeHtml(v);

export async function sitemap(_req, res) {
  const [campaigns, events, news, pages] = await Promise.all([
    Campaign.find({ status: { $in: PUBLIC_CAMPAIGN_STATUS } }).select('slug updatedAt'), Event.find({ published: true }).select('slug updatedAt'),
    News.find(published()).select('slug updatedAt'), Page.find({ published: true, slug: { $in: LEGAL } }).select('slug updatedAt'),
  ]);
  const urls = [
    ...Object.keys(STATIC).map((p) => [p]), ...campaigns.map((d) => [`/campaigns/${d.slug}`, d.updatedAt]), ...events.map((d) => [`/events/${d.slug}`, d.updatedAt]),
    ...news.map((d) => [`/news/${d.slug}`, d.updatedAt]), ...pages.map((d) => [`/${d.slug}`, d.updatedAt]),
  ];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([p, m]) => `<url><loc>${xml(siteUrl(p))}</loc>${m ? `<lastmod>${m.toISOString()}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>`);
}

export async function robots(_req, res) {
  const seo = await getSetting('seo');
  const rules = seo.indexingEnabled
    ? ['Allow: /', 'Allow: /api/v1/media/', 'Disallow: /admin', 'Disallow: /api/', 'Disallow: /volunteer/dashboard', 'Disallow: /donate/receipt', 'Disallow: /donate/confirmation', 'Disallow: /reset-password', 'Disallow: /verify-email', 'Disallow: /events/feedback', 'Disallow: /unsubscribe']
    : ['Disallow: /'];
  res.type('text/plain').send(`User-agent: *\n${rules.join('\n')}\n\nSitemap: ${siteUrl('/sitemap.xml')}\n`);
}

/** Server-rendered head and readable content for crawlers and link previews, which may not run JavaScript. */
export async function render(req, res) {
  let path = String(req.query.path ?? '/').split('?')[0].slice(0, 200);
  path = `/${path.replace(/^\/+|\/+$/g, '')}`;
  const [page, org, seo] = await Promise.all([describe(path), getOrganization(['logo']), getSetting('seo')]);
  const found = Boolean(page);
  const name = org.websiteName || org.name;
  const title = found && page.title ? `${page.title} | ${seo.titleSuffix || name}` : found ? [name, org.tagline].filter(Boolean).join(' — ') : `Page not found | ${name}`;
  const description = page?.description || seo.defaultDescription || org.description || '';
  const image = page?.image || imageUrl(org.logo);
  const canonical = siteUrl(path === '/' ? '/' : path);
  const graph = [{ '@type': 'NGO', name: org.name, url: siteUrl('/'), ...(org.logo && { logo: imageUrl(org.logo) }), ...(org.email && !org.isSample && { email: org.email }) }];
  if (page?.data) graph.push(page.data);
  if (page?.crumbs) graph.push({ '@type': 'BreadcrumbList', itemListElement: page.crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c, item: i ? canonical : siteUrl(`/${path.split('/')[1]}`) })) });
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  const meta = (attr, key, value) => (value ? `<meta ${attr}="${key}" content="${escapeHtml(value)}">` : '');
  res.status(found ? 200 : 404).set('Cache-Control', 'public, max-age=300').type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>${meta('name', 'description', description)}${!found || !seo.indexingEnabled ? meta('name', 'robots', 'noindex') : ''}
<link rel="canonical" href="${escapeHtml(canonical)}">${meta('property', 'og:title', title)}${meta('property', 'og:description', description)}${meta('property', 'og:url', canonical)}${meta('property', 'og:type', page?.type || 'website')}${meta('property', 'og:site_name', name)}${meta('property', 'og:image', image)}${meta('name', 'twitter:card', image ? 'summary_large_image' : 'summary')}
<script type="application/ld+json">${json}</script></head><body><main><h1>${escapeHtml(page?.title || name)}</h1><p>${escapeHtml(description)}</p>${page?.body ? `<div style="white-space:pre-wrap">${escapeHtml(page.body.slice(0, 20000))}</div>` : ''}<nav>${Object.entries(STATIC).map(([p, [t]]) => `<a href="${escapeHtml(siteUrl(p))}">${escapeHtml(t || 'Home')}</a>`).join(' ')}</nav></main></body></html>`);
}

export const seoRoutes = Router();
seoRoutes.get('/render', render);
seoRoutes.get('/sitemap.xml', sitemap);
seoRoutes.get('/robots.txt', robots);
