const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const { handlers, router: defaultRouter } = require('./handlers');
const { createLogger } = require('./logger');
const { createRateLimiter } = require('./rate-limit');

class BodyTooLargeError extends Error {}

function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers['content-length']);
    if (declared > maxBytes) return reject(new BodyTooLargeError());
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new BodyTooLargeError());
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
    req.on('close', () => {
      if (!req.complete) reject(new Error('Request aborted'));
    });
  });
}

/** Builds the (http and https) request listener. */
function createRequestListener({
  router = defaultRouter,
  logger = createLogger(),
  rateLimiter,
  maxBodyBytes = 1024 * 1024,
} = {}) {
  return async function requestListener(req, res) {
    const started = Date.now();
    let path = '-';

    const send = (statusCode, payload = {}, headers = {}) => {
      res.writeHead(statusCode, {
        'Content-Type': 'application/json',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
        ...headers,
      });
      res.end(JSON.stringify(payload));
      logger.info('request', {
        method: req.method,
        path,
        statusCode,
        ms: Date.now() - started,
      });
    };

    try {
      if (rateLimiter) {
        const { allowed, retryAfterSeconds } = rateLimiter.check(
          req.socket.remoteAddress,
        );
        if (!allowed) {
          return send(
            429,
            { error: 'Too many requests' },
            { 'Retry-After': String(retryAfterSeconds) },
          );
        }
      }

      // get the URL and parse it (only origin-form paths are accepted)
      if (typeof req.url !== 'string' || !req.url.startsWith('/')) {
        return send(400, { error: 'Bad request' });
      }
      let parsedUrl;
      try {
        parsedUrl = new URL(req.url, 'http://localhost');
      } catch {
        return send(400, { error: 'Bad request' });
      }
      const trimmedPath = parsedUrl.pathname.replace(/^\/+|\/+$/g, '');
      path = trimmedPath.slice(0, 100);

      let payload;
      try {
        payload = await readBody(req, maxBodyBytes);
      } catch (error) {
        if (error instanceof BodyTooLargeError) {
          res.once('finish', () => req.destroy());
          return send(
            413,
            { error: 'Payload too large' },
            { Connection: 'close' },
          );
        }
        return send(400, { error: 'Bad request' });
      }

      const data = {
        trimmedPath,
        query: Object.fromEntries(parsedUrl.searchParams),
        method: req.method.toLowerCase(),
        headers: req.headers,
        payload,
      };

      // choose the handler this request should go to, and route the request
      const chosenHandler = router.get(trimmedPath) || handlers.notFound;
      const {
        statusCode = 200,
        payload: body = {},
        headers,
      } = await chosenHandler(data);
      return send(statusCode, body, headers);
    } catch (error) {
      logger.error('unhandled error', { path, error: error.name });
      if (!res.headersSent) send(500, { error: 'Internal server error' });
      else res.end();
    }
  };
}

function hardenTimeouts(server) {
  server.headersTimeout = 10000;
  server.requestTimeout = 30000;
  server.keepAliveTimeout = 5000;
  return server;
}

function listen(server, port) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, () => {
      server.off('error', reject);
      resolve(server.address().port);
    });
  });
}

/** Starts the HTTP server and, when the certificate and key exist, the HTTPS server. */
async function startServers(config, logger = createLogger()) {
  const listener = createRequestListener({
    logger,
    rateLimiter: createRateLimiter({
      max: config.rateLimitMax,
      windowMs: config.rateLimitWindowMs,
    }),
    maxBodyBytes: config.maxBodyBytes,
  });

  const servers = [];
  const httpServer = hardenTimeouts(http.createServer(listener));
  const httpPort = await listen(httpServer, config.httpPort);
  servers.push(httpServer);
  logger.info('HTTP server listening', { port: httpPort, env: config.envName });

  let httpsServer = null;
  if (
    fs.existsSync(config.httpsKeyPath) &&
    fs.existsSync(config.httpsCertPath)
  ) {
    httpsServer = hardenTimeouts(
      https.createServer(
        {
          key: fs.readFileSync(config.httpsKeyPath),
          cert: fs.readFileSync(config.httpsCertPath),
        },
        listener,
      ),
    );
    const httpsPort = await listen(httpsServer, config.httpsPort);
    servers.push(httpsServer);
    logger.info('HTTPS server listening', {
      port: httpsPort,
      env: config.envName,
    });
  } else {
    logger.warn(
      'HTTPS disabled: certificate or key not found (set HTTPS_CERT_PATH and HTTPS_KEY_PATH)',
    );
  }

  const stop = () =>
    Promise.all(
      servers.map(
        (server) =>
          new Promise((resolve) => {
            server.close(() => resolve());
            server.closeAllConnections();
          }),
      ),
    );

  return { httpServer, httpsServer, stop };
}

module.exports = { createRequestListener, startServers };
