import { createReadStream } from 'node:fs';
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import mongoose from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { Backup } from '../models/index.js';
import { logger } from '../utils/logger.js';
import { ApiError } from '../utils/ApiError.js';

const { EJSON } = mongoose.mongo.BSON;
const MAGIC = Buffer.from('NGOBAK1\n');
const SKIP = new Set(['sessions', 'authtokens', 'backups']);
const keyFor = (secret) => createHash('sha256').update(`backup:${secret}`).digest();
const dir = () => path.resolve(env.BACKUP_DIR);
export const backupPath = (fileName) => path.join(dir(), path.basename(fileName));

function seal(data, secret) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyFor(secret), iv);
  const body = Buffer.concat([cipher.update(gzipSync(data)), cipher.final()]);
  return Buffer.concat([MAGIC, iv, cipher.getAuthTag(), body]);
}

export function openArchive(file, secret = env.DATA_ENCRYPTION_KEY) {
  if (!file.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error('Not a platform backup file');
  const iv = file.subarray(8, 20);
  const decipher = createDecipheriv('aes-256-gcm', keyFor(secret), iv);
  decipher.setAuthTag(file.subarray(20, 36));
  let plain;
  try { plain = Buffer.concat([decipher.update(file.subarray(36)), decipher.final()]); } catch { throw new Error('The backup is damaged or the encryption key is different'); }
  return EJSON.parse(gunzipSync(plain).toString('utf8'), { relaxed: false });
}

async function dumpDatabase(db) {
  const collections = {};
  const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name).filter((n) => !n.startsWith('system.') && !SKIP.has(n));
  for (const name of names) {
    const c = db.collection(name);
    const indexes = (await c.indexes()).filter((i) => i.name !== '_id_');
    collections[name] = { documents: await c.find().toArray(), indexes };
  }
  return collections;
}

/** Writes documents and indexes into the given (empty or replaceable) database. */
export async function restoreInto(db, archive, { drop = false } = {}) {
  const counts = {};
  for (const [name, { documents, indexes }] of Object.entries(archive.collections)) {
    const c = db.collection(name);
    if (drop) await c.drop().catch(() => {});
    else if (await c.estimatedDocumentCount()) throw new Error(`Collection "${name}" is not empty. Use --drop to replace it.`);
    for (let i = 0; i < documents.length; i += 500) await c.insertMany(documents.slice(i, i + 500), { promoteValues: false });
    for (const { key, v: _v, ns: _ns, ...options } of indexes) {
      const plain = (o) => JSON.parse(JSON.stringify(o, (_k, val) => (val && typeof val === 'object' && 'value' in val && typeof val.value === 'number' ? val.value : val)));
      await c.createIndex(plain(key), plain(options));
    }
    counts[name] = await c.countDocuments();
  }
  return counts;
}

let running = false;
export async function runBackup({ trigger = 'manual', userId } = {}) {
  if (running) throw new ApiError(409, 'A backup is already running');
  running = true;
  const fileName = `backup-${new Date().toISOString().replace(/[:.]/g, '-')}.ngobak`;
  const record = await Backup.create({ fileName, trigger, createdBy: userId });
  try {
    const collections = await dumpDatabase(mongoose.connection.db);
    const counts = Object.fromEntries(Object.entries(collections).map(([k, v]) => [k, v.documents.length]));
    const payload = EJSON.stringify({ createdAt: new Date(), counts, collections }, { relaxed: false });
    const file = seal(Buffer.from(payload), env.DATA_ENCRYPTION_KEY);
    await mkdir(dir(), { recursive: true, mode: 0o700 });
    await writeFile(backupPath(fileName), file, { mode: 0o600 });
    record.set({ status: 'completed', size: file.length, checksum: createHash('sha256').update(file).digest('hex'), counts });
    if (env.storageDriver === 'cloudinary') {
      try {
        const result = await cloudinary.uploader.upload(backupPath(fileName), { resource_type: 'raw', type: 'authenticated', folder: `${env.CLOUDINARY_FOLDER}/backups`, public_id: fileName });
        record.remoteCopy = result.public_id;
      } catch (error) {
        record.error = `Saved locally, but the off-site copy failed: ${String(error.message).slice(0, 200)}`;
      }
    }
    await record.save();
    await applyRetention();
    return record;
  } catch (error) {
    record.set({ status: 'failed', error: error.message.slice(0, 400) });
    await record.save();
    logger.error('Backup failed', { error: error.message });
    return record;
  } finally {
    running = false;
  }
}

export async function removeBackup(record) {
  await rm(backupPath(record.fileName), { force: true });
  if (record.remoteCopy) await cloudinary.uploader.destroy(record.remoteCopy, { resource_type: 'raw', type: 'authenticated' }).catch(() => {});
  await record.deleteOne();
}

export async function applyRetention() {
  const limit = new Date(Date.now() - env.BACKUP_RETENTION_DAYS * 86400000);
  const old = await Backup.find({ createdAt: { $lt: limit } });
  const latest = await Backup.findOne({ status: 'completed' }).sort('-createdAt');
  for (const record of old) if (String(record._id) !== String(latest?._id)) await removeBackup(record);
  const files = await readdir(dir()).catch(() => []);
  for (const name of files.filter((f) => f.endsWith('.ngobak'))) {
    const info = await stat(backupPath(name));
    if (info.mtime < limit && name !== latest?.fileName) await rm(backupPath(name), { force: true });
  }
}

/** Restores into a throwaway database, compares record counts, then drops it. The live database is untouched. */
export async function testRestore(record) {
  const file = await readFile(backupPath(record.fileName)).catch(() => { throw new ApiError(404, 'The backup file is no longer on this server'); });
  const scratch = mongoose.connection.getClient().db(`restore_test_${record._id}`);
  let passed = false;
  let detail = '';
  try {
    if (createHash('sha256').update(file).digest('hex') !== record.checksum) throw new Error('Checksum mismatch');
    const archive = openArchive(file);
    const counts = await restoreInto(scratch, archive);
    const wrong = Object.entries(archive.collections).filter(([name, v]) => counts[name] !== v.documents.length).map(([n]) => n);
    passed = !wrong.length;
    detail = passed ? `${Object.keys(counts).length} collections restored and counted` : `Count mismatch: ${wrong.join(', ')}`;
  } catch (error) {
    detail = error.message;
  } finally {
    await scratch.dropDatabase().catch(() => { detail += ' (temporary database could not be dropped)'; });
  }
  record.set({ restoreTestedAt: new Date(), restoreTestPassed: passed });
  await record.save();
  return { passed, detail };
}
export const backupStream = (record) => createReadStream(backupPath(record.fileName));
