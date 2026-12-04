/** Writes one encrypted database backup:  npm run backup */
import { runBackup, backupPath } from '../src/services/backup.js';
import { runScript } from './lib.js';

await runScript(async () => {
  const record = await runBackup({ trigger: 'cli' });
  if (record.status !== 'completed') throw new Error(record.error || 'The backup did not complete');
  console.log(`Backup written: ${backupPath(record.fileName)} (${record.size} bytes)`);
  console.log(record.remoteCopy ? 'An off-site copy was uploaded to Cloudinary.' : 'No off-site copy was made. Move this file to separate storage.');
  if (record.error) console.log(record.error);
  console.log('Keep DATA_ENCRYPTION_KEY safe: the file cannot be opened without it.');
});
