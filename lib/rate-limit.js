/** Fixed-window, in-memory rate limiter keyed by client address. */
function createRateLimiter({ max, windowMs, now = Date.now }) {
  const windows = new Map();

  return {
    check(key) {
      const time = now();
      if (windows.size > 10000) {
        for (const [k, w] of windows) if (w.resetAt <= time) windows.delete(k);
      }
      let current = windows.get(key);
      if (!current || current.resetAt <= time) {
        current = { count: 0, resetAt: time + windowMs };
        windows.set(key, current);
      }
      current.count += 1;
      return {
        allowed: current.count <= max,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((current.resetAt - time) / 1000),
        ),
      };
    },
  };
}

module.exports = { createRateLimiter };
