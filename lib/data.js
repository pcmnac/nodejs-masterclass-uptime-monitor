/**
 * File-based storage: one JSON file per record in `<baseDir>/<collection>/<id>.json`.
 * - collection and id are validated, so `../` or absolute paths can never escape `baseDir`;
 * - writes go to a temporary file in the same folder and are moved into place (atomic on POSIX),
 *   so a crash never leaves a half-written record.
 */
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;

class DataError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'DataError';
    this.code = code;
  }
}

function assertName(kind, value) {
  if (typeof value !== 'string' || !NAME_PATTERN.test(value)) {
    throw new DataError(`Invalid ${kind} name`, 'EINVALIDNAME');
  }
  return value;
}

function createStore(baseDir) {
  const root = path.resolve(baseDir);

  function fileFor(collection, id) {
    const file = path.join(
      root,
      assertName('collection', collection),
      `${assertName('record', id)}.json`,
    );
    // Defense in depth: the validated names already make this impossible.
    if (path.dirname(path.dirname(file)) !== root)
      throw new DataError('Invalid path', 'EINVALIDNAME');
    return file;
  }

  async function writeTemp(file, data) {
    const tmp = `${file}.${crypto.randomUUID()}.tmp`;
    try {
      await fs.writeFile(tmp, JSON.stringify(data), {
        flag: 'wx',
        mode: 0o600,
      });
    } catch (error) {
      await fs.rm(tmp, { force: true });
      throw error;
    }
    return tmp;
  }

  return {
    baseDir: root,

    /** Creates a record; fails if it already exists. */
    async create(collection, id, data) {
      const file = fileFor(collection, id);
      await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
      const tmp = await writeTemp(file, data);
      try {
        // link() fails with EEXIST instead of overwriting, which keeps the "create" semantics atomic.
        await fs.link(tmp, file);
      } catch (error) {
        throw new DataError(
          `Could not create the file: ${error.code}`,
          error.code,
        );
      } finally {
        await fs.rm(tmp, { force: true });
      }
    },

    /** Returns the raw JSON text of a record. */
    async read(collection, id) {
      return fs.readFile(fileFor(collection, id), 'utf8');
    },

    /** Replaces an existing record; fails if it does not exist. */
    async update(collection, id, data) {
      const file = fileFor(collection, id);
      await fs.access(file).catch((error) => {
        throw new DataError(
          `Could not open the file for update: ${error.code}`,
          error.code,
        );
      });
      const tmp = await writeTemp(file, data);
      try {
        await fs.rename(tmp, file);
      } catch (error) {
        await fs.rm(tmp, { force: true });
        throw new DataError(
          `Error writing the file: ${error.code}`,
          error.code,
        );
      }
    },

    async delete(collection, id) {
      try {
        await fs.unlink(fileFor(collection, id));
      } catch (error) {
        if (error instanceof DataError) throw error;
        throw new DataError(
          `Error deleting the file: ${error.code}`,
          error.code,
        );
      }
    },
  };
}

module.exports = { createStore, DataError };
