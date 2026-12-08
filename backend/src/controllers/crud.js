import { Router } from 'express';
import { z } from 'zod';
import { audit } from '../services/audit.js';
import { assertPublicMedia } from '../services/media.js';
import { staff, permit } from '../middleware/auth.js';
import { parse, validate } from '../middleware/validate.js';
import { allOf, paginate, parsePaging, parseSort, searchFilter, pickFilters, dateRange } from '../utils/query.js';
import { uniqueSlug, toSlug } from '../utils/slug.js';
import { ok, created, paged } from '../utils/respond.js';
import { notFound } from '../utils/ApiError.js';
import { idList, idParam } from '../validators/common.js';

const valuesAt = (source, path) => path.split('.').reduce(
  (list, key) => list.flatMap((v) => v?.[key] ?? []),
  [source],
);

/**
 * Standard management endpoints (list, read, create, update, delete, reorder) for a content model.
 * Anything with business rules supplies hooks: prepare, check, beforeDelete, after.
 */
export function manageRouter({
  model, name, view, manage, schema, updateSchema = schema.partial(), searchFields = [], filters = {}, sortable = [],
  defaultSort = '-createdAt', populate, listPopulate = populate, slugFrom, media = {}, scope, prepare, check, after, beforeDelete,
  dateField, orderable = false, newestFirst = false, canCreate = true, canDelete = true, decorate,
}) {
  const router = Router();
  router.doc = { create: schema, update: updateSchema };
  router.use(...staff(...view));
  const scoped = async (req) => (scope ? scope(req) : {});
  const find = async (req) => {
    const doc = await model.findOne(allOf({ _id: req.params.id }, await scoped(req)));
    if (!doc) throw notFound(name);
    return doc;
  };
  const checkMedia = async (data) => {
    for (const [kinds, paths] of Object.entries(media)) {
      await assertPublicMedia(paths.flatMap((p) => valuesAt(data, p)), kinds.split('|'));
    }
  };
  const dress = async (docs, req) => (decorate ? decorate(docs, req) : docs);
  const present = async (id, req) => (await dress([await model.findById(id).populate(populate ?? [])], req))[0];

  router.get('/', async (req, res) => {
    const filter = allOf(
      await scoped(req), searchFilter(req.query.search, searchFields), pickFilters(req.query, filters),
      dateField ? dateRange(req.query, dateField) : {},
    );
    const result = await paginate(model, filter, parsePaging(req.query), {
      sort: parseSort(req.query.sort, sortable, defaultSort), populate: listPopulate,
    });
    return paged(res, { ...result, items: await dress(result.items, req) });
  });

  if (orderable) {
    router.put('/order', permit(...manage), validate({ body: z.strictObject({ ids: idList(500) }) }), async (req, res) => {
      await model.bulkWrite(req.body.ids.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { displayOrder: index } } })));
      await audit(req, 'reorder', name, null, { metadata: { count: req.body.ids.length } });
      return ok(res, {}, 'Order saved');
    });
  }

  router.get('/:id', validate({ params: idParam }), async (req, res) => {
    const doc = await find(req);
    return ok(res, (await dress([await doc.populate(populate ?? [])], req))[0]);
  });

  if (canCreate) {
    router.post('/', permit(...manage), async (req, res) => {
      let data = parse(schema, req.body);
      await checkMedia(data);
      if (slugFrom) data.slug = await uniqueSlug(model, data.slug || data[slugFrom]);
      if (model.schema.path('createdBy')) data.createdBy = req.user._id;
      if (model.schema.path('uploadedBy')) data.uploadedBy = req.user._id;
      if (model.schema.path('updatedBy')) data.updatedBy = req.user._id;
      if (prepare) data = (await prepare(data, { req })) ?? data;
      if (check) await check(req, data, null);
      // New entries join the end of a hand-ordered list unless the list shows the newest first.
      if (orderable && !newestFirst && data.displayOrder === undefined) {
        const last = await model.findOne().sort('-displayOrder').select('displayOrder').lean();
        data.displayOrder = last ? (last.displayOrder ?? 0) + 1 : 0;
      }
      const doc = await model.create(data);
      await audit(req, 'create', name, doc._id, { after: data });
      if (after) await after(doc, { req, action: 'create' });
      return created(res, await present(doc._id, req));
    });
  }

  router.patch('/:id', permit(...manage), validate({ params: idParam }), async (req, res) => {
    const doc = await find(req);
    let data = parse(updateSchema, req.body);
    await checkMedia(data);
    if (slugFrom && data.slug && toSlug(data.slug) !== doc.slug) data.slug = await uniqueSlug(model, data.slug, doc._id);
    else delete data.slug;
    if (model.schema.path('updatedBy')) data.updatedBy = req.user._id;
    if (prepare) data = (await prepare(data, { req, existing: doc })) ?? data;
    if (check) await check(req, data, doc);
    // Editing a demonstration record means the owner is making it their own, so its "sample" label goes.
    if (doc.isSample && model.schema.path('isSample')) data.isSample = false;
    const previous = doc.toObject();
    const before = Object.fromEntries(Object.keys(data).map((k) => [k, previous[k]]));
    doc.set(data);
    await doc.save();
    await audit(req, 'update', name, doc._id, { before, after: data });
    if (after) await after(doc, { req, action: 'update', previous });
    return ok(res, await present(doc._id, req), 'Changes saved');
  });

  if (canDelete) {
    router.delete('/:id', permit(...manage), validate({ params: idParam }), async (req, res) => {
      const doc = await find(req);
      if (beforeDelete) await beforeDelete(doc, req);
      await doc.deleteOne();
      await audit(req, 'delete', name, doc._id, { before: doc.toObject() });
      if (after) await after(doc, { req, action: 'delete' });
      return ok(res, {}, 'Deleted');
    });
  }
  return router;
}
