const quiet = () => process.env.NODE_ENV === 'test' && !process.env.DEBUG_LOGS;
function write(level, message, meta) {
  if (quiet()) return;
  const line = JSON.stringify({ time: new Date().toISOString(), level, message, ...meta });
  (level === 'error' ? process.stderr : process.stdout).write(`${line}\n`);
}
export const logger = {
  info: (m, meta) => write('info', m, meta),
  warn: (m, meta) => write('warn', m, meta),
  error: (m, meta) => write('error', m, meta),
};
