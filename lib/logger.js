/** One JSON line per event. Callers pass only safe fields (never headers, payloads or query values). */
function createLogger({
  write = (line) => console.log(line),
  now = () => new Date(),
} = {}) {
  const log =
    (level) =>
    (message, fields = {}) =>
      write(
        JSON.stringify({
          time: now().toISOString(),
          level,
          message,
          ...fields,
        }),
      );
  return { info: log('info'), warn: log('warn'), error: log('error') };
}

module.exports = { createLogger };
