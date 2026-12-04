import slugify from 'slugify';

export const toSlug = (text) =>
  slugify(String(text), { lower: true, strict: true, trim: true }).slice(0, 90) || 'item';

export async function uniqueSlug(model, text, ignoreId) {
  const base = toSlug(text);
  let slug = base;
  for (let n = 2; await model.exists({ slug, ...(ignoreId && { _id: { $ne: ignoreId } }) }); n += 1) {
    slug = `${base}-${n}`;
  }
  return slug;
}
