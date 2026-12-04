/**
 * Builds every database index. Run it once after the first deployment and after upgrades,
 * because automatic index creation is switched off in production.
 *
 *   npm run db:indexes             create missing indexes
 *   npm run db:indexes -- --drop   also remove indexes the code no longer declares
 */
import mongoose from 'mongoose';
import '../src/models/index.js';
import { ensureDefaults } from '../src/services/bootstrap.js';
import { args, runScript } from './lib.js';

await runScript(async () => {
  const { flags } = args();
  for (const model of Object.values(mongoose.models)) {
    await model.createCollection().catch((e) => { if (e.codeName !== 'NamespaceExists') throw e; });
    if (flags.drop) await model.syncIndexes();
    else await model.createIndexes();
    console.log(`Indexes ready: ${model.collection.collectionName}`);
  }
  await ensureDefaults();
  console.log('System roles, required pages and homepage sections ready.');
});
