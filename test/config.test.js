const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { loadConfig } = require('../config');

test('defaults to staging and has safe limits', () => {
  const config = loadConfig({});
  assert.equal(config.envName, 'staging');
  assert.equal(config.httpPort, 3000);
  assert.equal(config.httpsPort, 3001);
  assert.equal(config.maxBodyBytes, 1048576);
  assert.equal(config.rateLimitMax, 100);
});

test('production and env overrides', () => {
  assert.equal(loadConfig({ NODE_ENV: 'production' }).httpPort, 5000);
  const config = loadConfig({
    HTTP_PORT: '8080',
    HTTPS_KEY_PATH: '/run/secrets/key.pem',
    DATA_DIR: 'data',
  });
  assert.equal(config.httpPort, 8080);
  assert.equal(config.httpsKeyPath, '/run/secrets/key.pem');
  assert.equal(config.dataDir, path.resolve('data'));
});

test('rejects invalid numbers', () => {
  assert.throws(() => loadConfig({ HTTP_PORT: 'abc' }), /HTTP_PORT/);
  assert.throws(() => loadConfig({ RATE_LIMIT_MAX: '0' }), /RATE_LIMIT_MAX/);
});
