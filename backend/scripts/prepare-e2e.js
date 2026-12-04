/**
 * Resets a throwaway database for the browser tests: drops it, adds demonstration content and
 * creates one Super Admin from ADMIN_EMAIL and ADMIN_PASSWORD. Refuses any database whose name
 * does not end in "_e2e", so it cannot erase real data.
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';

const database = new URL(env.MONGODB_URI).pathname.slice(1);
if (env.isProd || !database.endsWith('_e2e')) {
  console.error('Refusing to reset: the database name must end in "_e2e" and NODE_ENV must not be production.');
  process.exit(1);
}
if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD.');
  process.exit(1);
}

await mongoose.connect(env.MONGODB_URI);
await mongoose.connection.dropDatabase();
await mongoose.disconnect();

const run = (script, ...args) => execFileSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url)), ...args], { stdio: 'inherit' });
run('./seed.js', '--activity');
run('./create-super-admin.js', '--name=Test Administrator');
