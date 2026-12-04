import { CampaignCategory, HomeSection, Page, Setting } from '../models/index.js';
import { ensureRoles } from './auth.js';
import { DEFAULT_HOME_SECTIONS, DEFAULT_PAGES, DEFAULT_CATEGORIES } from './defaults.js';
import { toSlug } from '../utils/slug.js';

/** Safe to run on every start: it only adds what has never existed. */
export async function ensureDefaults() {
  await ensureRoles();
  for (const page of DEFAULT_PAGES) {
    await Page.updateOne({ slug: page.slug }, { $setOnInsert: { ...page, published: true, needsReview: true } }, { upsert: true });
  }
  // Recorded once, so sections an administrator deletes do not come back after a restart.
  const done = await Setting.findOne({ key: 'bootstrap' });
  if (!done) {
    if (!(await HomeSection.exists({}))) {
      await HomeSection.insertMany(DEFAULT_HOME_SECTIONS.map((section, index) => ({ ...section, displayOrder: index })));
    }
    await Setting.updateOne({ key: 'bootstrap' }, { value: { at: new Date() } }, { upsert: true });
  }
  // Also recorded once: a category an administrator deletes must not return.
  if (!(await Setting.findOne({ key: 'bootstrap-categories' }))) {
    for (const [index, name] of DEFAULT_CATEGORIES.entries()) {
      await CampaignCategory.updateOne({ name }, { $setOnInsert: { name, slug: toSlug(name), displayOrder: index } }, { upsert: true });
    }
    await Setting.updateOne({ key: 'bootstrap-categories' }, { value: { at: new Date() } }, { upsert: true });
  }
}
