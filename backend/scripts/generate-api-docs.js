/**
 * Writes docs/api-documentation.md from the live Express routers, so methods, paths, permissions,
 * rate limits, upload fields and request bodies come from the code itself.
 *
 *   npm run docs:api              rewrite the file
 *   npm run docs:api -- --check   fail if the file is out of date
 */
import { readFile, writeFile } from 'node:fs/promises';
import express from 'express';
import { z } from 'zod';
import { NOTES, SECTIONS } from './api-docs-notes.js';

// Placeholder configuration: nothing connects to a database or sends anything.
process.env.MONGODB_URI ||= 'mongodb://127.0.0.1:27017/docs';
for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'DATA_ENCRYPTION_KEY']) process.env[key] ||= 'documentation-only-placeholder-value';

// Express does not keep the mount path of a nested router, so record it as routers are assembled.
const originalUse = express.Router.prototype.use;
express.Router.prototype.use = function use(...args) {
  const before = this.stack.length;
  const result = originalUse.apply(this, args);
  if (typeof args[0] === 'string') for (const layer of this.stack.slice(before)) layer.mount = args[0];
  return result;
};

const { API_ROUTES } = await import('../src/app.js');
const donations = await import('../src/routes/donations.js');
const organization = await import('../src/routes/organization.js');
const volunteers = await import('../src/routes/volunteers.js');
const media = await import('../src/routes/media.js');

// Routes that parse their body inside the handler (multipart or key-dependent bodies).
const INLINE_BODIES = {
  'POST /donations': donations.publicSchema,
  'POST /donations/manage/offline': donations.offlineSchema,
  'PATCH /organization/manage': organization.organisationSchema,
  'POST /volunteer-applications': volunteers.applicationSchema,
  'POST /volunteers/me/tasks/:id/submit': z.strictObject({ notes: z.string().min(5).max(3000) }),
  'POST /volunteers/manage/:id/certificates': z.strictObject({ title: z.string().min(1).max(180) }),
  'POST /media': media.meta.extend({ purpose: z.enum(['content', 'document', 'private-document', 'record-document']).optional() }),
};

function collect(router, prefix, inherited, found) {
  const middleware = [...inherited];
  for (const layer of router.stack) {
    if (layer.route) {
      for (const method of Object.keys(layer.route.methods)) {
        for (const routePath of [layer.route.path].flat()) {
          const path = `${prefix}${routePath}`.replace(/\/+$/, '') || '/';
          const own = layer.route.stack.map((entry) => entry.handle.doc).filter(Boolean);
          const crud = method === 'post' && routePath === '/' ? router.doc?.create : method === 'patch' && routePath === '/:id' ? router.doc?.update : null;
          found.push({ method: method.toUpperCase(), path, docs: [...middleware, ...own], crud });
        }
      }
    } else if (layer.handle.stack) collect(layer.handle, `${prefix}${layer.mount ?? ''}`, middleware, found);
    else if (layer.handle.doc) middleware.push(layer.handle.doc);
  }
  return found;
}

const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');

function typeOf(schema) {
  if (!schema || typeof schema !== 'object') return 'value';
  if (schema.const !== undefined) return `\`${schema.const}\``;
  if (schema.enum) {
    const values = schema.enum.filter((v) => v !== '');
    return values.length > 12 ? `one of ${values.length} listed values` : values.map((v) => `\`${v}\``).join(', ');
  }
  const union = schema.anyOf ?? schema.oneOf;
  if (union) {
    const parts = [...new Set(union.filter((s) => s.type !== 'null' && s.const !== '').map(typeOf))];
    return parts.join(' or ') || 'value';
  }
  if (schema.pattern?.includes('{24}')) return 'record id';
  if (Array.isArray(schema.type)) return schema.type.filter((t) => t !== 'null').join(' or ');
  if (schema.format === 'email') return 'email';
  if (schema.type === 'array') return `list of ${typeOf(schema.items)}`;
  if (schema.type === 'object') return schema.properties ? `object { ${Object.keys(schema.properties).join(', ')} }` : 'object';
  if (schema.type === 'string') {
    const limits = [schema.minLength > 1 && `min ${schema.minLength}`, schema.maxLength && `max ${schema.maxLength}`].filter(Boolean).join(', ');
    return limits ? `text (${limits})` : 'text';
  }
  if (schema.type === 'integer' || schema.type === 'number') return schema.type === 'integer' ? 'whole number' : 'number';
  return schema.type ?? 'value';
}

function fields(schema) {
  let object = schema;
  while (object && !object.shape) object = object.def?.innerType ?? object.def?.in ?? null;
  if (!object) return [];
  return Object.entries(object.shape).map(([name, field]) => {
    let type = 'value';
    try { type = typeOf(z.toJSONSchema(field, { io: 'input', unrepresentable: 'any' })); } catch { /* described by name only */ }
    return { name, type, required: !field.safeParse(undefined).success };
  });
}

function access(docs) {
  const level = docs.some((d) => d.access === 'staff') ? 'Staff' : docs.some((d) => d.access === 'signed-in') ? 'Signed in' : docs.some((d) => d.access === 'optional') ? 'Public (sign-in optional)' : 'Public';
  const needed = docs.filter((d) => d.permissions).map((d) => d.permissions.map((p) => `\`${p}\``).join(' or '));
  return needed.length ? `${level}: ${[...new Set(needed)].join('; and ')}` : level;
}

const routes = [];
for (const [name, router] of Object.entries(API_ROUTES)) collect(router, `/${name}`, [], routes);

const keys = new Set(routes.map((r) => `${r.method} ${r.path}`));
const undocumented = [...keys].filter((k) => !NOTES[k]);
const stale = Object.keys(NOTES).filter((k) => !keys.has(k));
if (undocumented.length || stale.length) {
  console.error([...undocumented.map((k) => `No description for ${k}`), ...stale.map((k) => `Description without a route: ${k}`)].join('\n'));
  process.exit(1);
}

const lines = [await readFile(new URL('./api-docs-intro.md', import.meta.url), 'utf8')];
for (const name of Object.keys(API_ROUTES)) {
  const [title, summary] = SECTIONS[name];
  const rows = routes.filter((r) => r.path === `/${name}` || r.path.startsWith(`/${name}/`));
  lines.push(`## ${title}`, '');
  if (summary) lines.push(summary, '');
  lines.push('| Method and path | Access | Purpose |', '|---|---|---|');
  for (const r of rows) {
    const key = `${r.method} ${r.path}`;
    const extra = [
      ...r.docs.filter((d) => d.rate).map((d) => `Limit: ${d.rate}.`),
      ...(r.docs.some((d) => d.csrf) ? ['Needs `X-Requested-With: XMLHttpRequest`.'] : []),
      ...r.docs.filter((d) => d.files).map((d) => `Multipart files: ${d.files}.`),
    ];
    // The volunteer guard is an inline check rather than a tagged middleware.
    const who = key === 'GET /volunteers/me' ? 'Signed-in volunteer' : r.path.startsWith('/volunteers/me') ? 'Approved volunteer' : access(r.docs);
    lines.push(`| \`${r.method} ${r.path}\` | ${cell(who)} | ${cell([NOTES[key], ...extra].join(' '))} |`);
  }
  lines.push('');
  const bodies = rows.map((r) => {
    const key = `${r.method} ${r.path}`;
    const schema = INLINE_BODIES[key] ?? r.crud ?? r.docs.find((d) => d.body)?.body;
    return { key, list: schema ? fields(schema) : [], partial: r.method === 'PATCH' };
  }).filter((b) => b.list.length);
  if (bodies.length) {
    lines.push('**Request bodies** (`*` = required; fields not listed are rejected)', '');
    for (const b of bodies) lines.push(`- \`${b.key}\`: ${b.list.map((f) => `\`${f.name}\`${f.required && !b.partial ? '\\*' : ''} ${f.type}`).join('; ')}`);
    lines.push('');
  }
}
lines.push(`_${routes.length} routes. Generated by \`backend/scripts/generate-api-docs.js\`; do not edit this file by hand._`, '');

const target = new URL('../../docs/api-documentation.md', import.meta.url);
const text = lines.join('\n');
if (process.argv.includes('--check')) {
  const current = await readFile(target, 'utf8').catch(() => '');
  if (current !== text) { console.error('docs/api-documentation.md is out of date. Run: npm run docs:api'); process.exit(1); }
  console.log(`API documentation matches the code (${routes.length} routes).`);
} else {
  await writeFile(target, text);
  console.log(`Wrote docs/api-documentation.md (${routes.length} routes).`);
}
process.exit(0);
