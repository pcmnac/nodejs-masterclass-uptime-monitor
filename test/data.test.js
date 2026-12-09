const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createStore, DataError } = require('../lib/data');

let dir;
let store;

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'uptime-data-'));
  store = createStore(dir);
});

afterEach(async () => {
  await fs.rm(dir, { recursive: true, force: true });
});

test('create, read, update and delete a record', async () => {
  await store.create('users', 'alice', { name: 'Alice' });
  assert.deepEqual(JSON.parse(await store.read('users', 'alice')), {
    name: 'Alice',
  });

  await store.update('users', 'alice', { name: 'Alice B' });
  assert.deepEqual(JSON.parse(await store.read('users', 'alice')), {
    name: 'Alice B',
  });

  await store.delete('users', 'alice');
  await assert.rejects(store.read('users', 'alice'), { code: 'ENOENT' });
});

test('create refuses to overwrite and update refuses a missing record', async () => {
  await store.create('users', 'alice', { n: 1 });
  await assert.rejects(store.create('users', 'alice', { n: 2 }), {
    code: 'EEXIST',
  });
  assert.deepEqual(JSON.parse(await store.read('users', 'alice')), { n: 1 });
  await assert.rejects(store.update('users', 'bob', {}), DataError);
  await assert.rejects(store.delete('users', 'bob'), DataError);
});

test('leaves no temporary files behind', async () => {
  await store.create('users', 'alice', { n: 1 });
  await store.update('users', 'alice', { n: 2 });
  assert.deepEqual(await fs.readdir(path.join(dir, 'users')), ['alice.json']);
});

test('rejects path traversal and odd names', async () => {
  for (const bad of [
    '../x',
    '..',
    'a/b',
    '/etc/passwd',
    'a\\b',
    '',
    '.hidden',
    'a\0b',
    'x'.repeat(200),
    42,
    null,
  ]) {
    await assert.rejects(store.read('users', bad), { code: 'EINVALIDNAME' });
    await assert.rejects(store.create(bad, 'alice', {}), {
      code: 'EINVALIDNAME',
    });
  }
  await assert.deepEqual(await fs.readdir(dir), []);
});
