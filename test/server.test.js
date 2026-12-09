const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createRequestListener } = require('../lib/server');
const { createRateLimiter } = require('../lib/rate-limit');

const logs = [];
let server;
let port;

function request({ method = 'GET', path = '/', body, headers } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port, method, path, headers, agent: false },
      (res) => {
        let text = '';
        res.on('data', (chunk) => (text += chunk));
        res.on('end', () =>
          resolve({ status: res.statusCode, headers: res.headers, text }),
        );
      },
    );
    req.on('error', reject);
    req.end(body);
  });
}

before(async () => {
  const listener = createRequestListener({
    logger: {
      info: (m, f) => logs.push({ m, ...f }),
      warn() {},
      error: (m, f) => logs.push({ m, ...f }),
    },
    rateLimiter: createRateLimiter({ max: 20, windowMs: 60000 }),
    maxBodyBytes: 16,
  });
  server = http.createServer(listener);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
});

after(() => {
  server.closeAllConnections();
  return new Promise((resolve) => server.close(resolve));
});

test('GET /ping answers 200 with an empty JSON body and safe headers', async () => {
  const res = await request({ path: '/ping' });
  assert.equal(res.status, 200);
  assert.equal(res.text, '{}');
  assert.equal(res.headers['content-type'], 'application/json');
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
});

test('trailing slashes are ignored, as before', async () => {
  assert.equal((await request({ path: '/ping/' })).status, 200);
});

test('unknown paths are 404, including prototype property names', async () => {
  for (const path of [
    '/nope',
    '/constructor',
    '/__proto__',
    '/toString',
    '/hasOwnProperty',
  ]) {
    const res = await request({ path });
    assert.equal(res.status, 404, path);
    assert.equal(res.text, '{}');
  }
});

test('ping only accepts GET and HEAD', async () => {
  const res = await request({ method: 'POST', path: '/ping', body: 'x' });
  assert.equal(res.status, 405);
  assert.equal(res.headers.allow, 'GET, HEAD');
});

test('rejects bodies above the limit with 413', async () => {
  const res = await request({
    method: 'POST',
    path: '/ping',
    body: 'x'.repeat(64),
    headers: { 'Content-Length': '64' },
  });
  assert.equal(res.status, 413);
});

test('rejects a request target that is not an origin-form path', async () => {
  const res = await request({ path: '*' });
  assert.equal(res.status, 400);
});

test('logs method, path and status but never headers, queries or payloads', async () => {
  logs.length = 0;
  await request({
    path: '/ping?token=s3cret',
    headers: { Authorization: 'Bearer s3cret' },
  });
  assert.deepEqual(Object.keys(logs[0]).sort(), [
    'm',
    'method',
    'ms',
    'path',
    'statusCode',
  ]);
  assert.ok(!JSON.stringify(logs).includes('s3cret'));
});

test('answers 429 with Retry-After once the rate limit is exceeded', async () => {
  const limited = http.createServer(
    createRequestListener({
      rateLimiter: createRateLimiter({ max: 1, windowMs: 60000 }),
      logger: { info() {}, error() {} },
    }),
  );
  await new Promise((resolve) => limited.listen(0, '127.0.0.1', resolve));
  const { port: limitedPort } = limited.address();
  const get = () =>
    new Promise((resolve) =>
      http.get(
        { host: '127.0.0.1', port: limitedPort, path: '/ping', agent: false },
        (res) => {
          res.resume();
          res.on('end', () => resolve(res));
        },
      ),
    );
  assert.equal((await get()).statusCode, 200);
  const blocked = await get();
  assert.equal(blocked.statusCode, 429);
  assert.ok(Number(blocked.headers['retry-after']) >= 1);
  limited.closeAllConnections();
  await new Promise((resolve) => limited.close(resolve));
});
