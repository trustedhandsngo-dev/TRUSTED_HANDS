import { isValidObjectId } from 'mongoose';
import { badRequest } from './ApiError.js';

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function parsePaging(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function parseSort(sort, allowed, fallback = '-createdAt') {
  if (!sort) return fallback;
  const field = String(sort).replace(/^-/, '');
  return allowed.includes(field) ? String(sort) : fallback;
}

export function searchFilter(term, fields) {
  const text = String(term ?? '').trim().slice(0, 100);
  if (!text || !fields.length) return {};
  const regex = new RegExp(escapeRegex(text), 'i');
  return { $or: fields.map((f) => ({ [f]: regex })) };
}

export function dateRange(query, field = 'createdAt') {
  const range = {};
  for (const [param, op] of [['from', '$gte'], ['to', '$lte']]) {
    if (!query[param]) continue;
    const date = new Date(query[param]);
    if (Number.isNaN(date.getTime())) throw badRequest(`Invalid "${param}" date`);
    // A bare "to" date includes the whole day in India Standard Time.
    if (/^\d{4}-\d{2}-\d{2}$/.test(query[param])) {
      range[op] = new Date(`${query[param]}T${op === '$lte' ? '23:59:59.999' : '00:00:00.000'}+05:30`);
    } else range[op] = date;
  }
  return Object.keys(range).length ? { [field]: range } : {};
}

/** Copies whitelisted query parameters into a filter. kind: 'string' | 'id' | 'bool' */
export function pickFilters(query, spec = {}) {
  const filter = {};
  for (const [param, kind] of Object.entries(spec)) {
    const value = query[param];
    if (value === undefined || value === '' || typeof value !== 'string') continue;
    if (kind === 'id') {
      if (!isValidObjectId(value)) throw badRequest(`Invalid ${param}`);
      filter[param] = value;
    } else if (kind === 'bool') filter[param] = value === 'true';
    else filter[param] = value;
  }
  return filter;
}

/** Combines filter fragments safely so two $or clauses never overwrite each other. */
export function allOf(...filters) {
  const parts = filters.filter((f) => f && Object.keys(f).length);
  if (!parts.length) return {};
  return parts.length === 1 ? parts[0] : { $and: parts };
}

export async function paginate(model, filter, { page, limit, skip }, { sort = '-createdAt', populate, select, lean } = {}) {
  let q = model.find(filter).sort(sort).skip(skip).limit(limit);
  if (populate) q = q.populate(populate);
  if (select) q = q.select(select);
  if (lean) q = q.lean();
  const [items, total] = await Promise.all([q, model.countDocuments(filter)]);
  return { items, meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } };
}
