const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createRateLimiter } = require('../lib/rate-limit');

test('allows up to max per window per key, then resets', () => {
  let time = 1000;
  const limiter = createRateLimiter({
    max: 2,
    windowMs: 1000,
    now: () => time,
  });
  assert.equal(limiter.check('a').allowed, true);
  assert.equal(limiter.check('a').allowed, true);
  const blocked = limiter.check('a');
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSeconds, 1);
  assert.equal(limiter.check('b').allowed, true);
  time += 1000;
  assert.equal(limiter.check('a').allowed, true);
});
