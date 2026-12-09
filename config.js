/**
 * Environment configuration. Everything can be overridden with environment variables
 * (see .env.example); nothing secret lives in the repository.
 */
const path = require('node:path');

// container for all environments
const environments = {
  // staging (default) environment
  staging: { httpPort: 3000, httpsPort: 3001, envName: 'staging' },
  // production environment
  production: { httpPort: 5000, httpsPort: 5001, envName: 'production' },
};

function readInteger(env, name, fallback, { min, max }) {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}`);
  }
  return value;
}

function loadConfig(env = process.env) {
  const base = environments[env.NODE_ENV] || environments.staging;
  return {
    envName: base.envName,
    httpPort: readInteger(env, 'HTTP_PORT', base.httpPort, {
      min: 0,
      max: 65535,
    }),
    httpsPort: readInteger(env, 'HTTPS_PORT', base.httpsPort, {
      min: 0,
      max: 65535,
    }),
    // Paths only: certificate and key are never committed (see https/generate-cert-and-key.sh).
    httpsKeyPath: path.resolve(
      env.HTTPS_KEY_PATH || path.join(__dirname, 'https', 'key.pem'),
    ),
    httpsCertPath: path.resolve(
      env.HTTPS_CERT_PATH || path.join(__dirname, 'https', 'cert.pem'),
    ),
    dataDir: path.resolve(env.DATA_DIR || path.join(__dirname, '.data')),
    maxBodyBytes: readInteger(env, 'MAX_BODY_BYTES', 1024 * 1024, {
      min: 0,
      max: 100 * 1024 * 1024,
    }),
    rateLimitMax: readInteger(env, 'RATE_LIMIT_MAX', 100, {
      min: 1,
      max: 1000000,
    }),
    rateLimitWindowMs: readInteger(env, 'RATE_LIMIT_WINDOW_MS', 60000, {
      min: 1000,
      max: 3600000,
    }),
  };
}

module.exports = { loadConfig };
