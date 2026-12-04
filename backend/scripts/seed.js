/**
 * Optional demonstration content.
 *
 *   npm run seed                  website content only
 *   npm run seed -- --activity    also fictional donations, volunteers, registrations and inquiries
 *   npm run seed -- --remove      delete the demonstration content before going live
 *   --force                       skip the real-content and production safety checks
 *
 * No administrator account is created here: use `npm run create-admin`.
 */
import { env } from '../src/config/env.js';
import { seedSample, removeSample, sampleBlocker } from '../seed/run.js';
import { args, runScript } from './lib.js';

await runScript(async () => {
  const { flags } = args();
  const log = (message) => console.log(message);
  if (flags.remove) {
    const kept = await removeSample({ log });
    for (const item of kept) console.log(`Kept: ${item}`);
    return;
  }
  if (env.isProd && !flags.force) throw new Error('Refusing to add demonstration content in production without --force');
  const blocker = await sampleBlocker();
  if (blocker && !flags.force) throw new Error(blocker);
  await seedSample({ activity: Boolean(flags.activity), log });
  console.log('\nDone. Everything added is marked as sample content, and the payment details cannot receive money.');
});
