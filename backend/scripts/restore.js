/**
 * Restores an encrypted backup.
 *
 *   npm run restore -- backups/backup-....ngobak --verify              read and check the file only
 *   npm run restore -- backups/backup-....ngobak --confirm=<database>  restore into empty collections
 *   ... --drop                                                         replace existing collections
 *
 * The target is MONGODB_URI. DATA_ENCRYPTION_KEY must match the key used to write the backup.
 */
import { readFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import { openArchive, restoreInto } from '../src/services/backup.js';
import { args, runScript } from './lib.js';

const { flags, positional } = args();

if (!positional[0]) {
  console.error('Usage: npm run restore -- <file> [--verify] [--confirm=<database>] [--drop]');
  process.exitCode = 1;
} else if (flags.verify) {
  try {
    const archive = openArchive(await readFile(positional[0]));
    console.log(`The backup is readable. Created ${new Date(archive.createdAt).toISOString()}`);
    for (const [name, { documents }] of Object.entries(archive.collections)) console.log(`  ${name}: ${documents.length}`);
  } catch (error) {
    console.error(`Failed: ${error.message}`);
    process.exitCode = 1;
  }
} else {
  await runScript(async () => {
    const db = mongoose.connection.db;
    if (flags.confirm !== db.databaseName) {
      throw new Error(`This writes to the database "${db.databaseName}". Re-run with --confirm=${db.databaseName} if that is intended.`);
    }
    const archive = openArchive(await readFile(positional[0]));
    // Sign-in sessions are never carried across a restore.
    if (flags.drop) await Promise.all(['sessions', 'authtokens'].map((c) => db.collection(c).deleteMany({})));
    const counts = await restoreInto(db, archive, { drop: Boolean(flags.drop) });
    for (const [name, count] of Object.entries(counts)) console.log(`  ${name}: ${count}`);
    console.log('Restore complete. Media files live in Cloudinary or the upload folder and are not part of this backup.');
  });
}
