import { connectDb, disconnectDb } from '../src/config/db.js';

/** Connects, runs the script body, always disconnects, and sets a failing exit code on error. */
export async function runScript(body) {
  try {
    await connectDb();
    await body();
  } catch (error) {
    console.error(`\nFailed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await disconnectDb().catch(() => {});
  }
}

/** Reads `--name=value` and bare `--name` flags; everything else is positional. */
export function args(argv = process.argv.slice(2)) {
  const flags = {};
  const positional = [];
  for (const item of argv) {
    const match = /^--([^=]+)(?:=(.*))?$/.exec(item);
    if (match) flags[match[1]] = match[2] ?? true;
    else positional.push(item);
  }
  return { flags, positional };
}
