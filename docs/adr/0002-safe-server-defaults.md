# 0002. Safe defaults in the server and file storage

- Status: Accepted
- Date: 2026-12-09

## Context

The course code is a teaching sample. Public on GitHub, it should still not show unsafe patterns such as path traversal, unbounded bodies or logging of request data.

## Decision

- `lib/server.js` applies a per-address rate limit (`429` with `Retry-After`), a request body size limit (`413`), request-target validation (`400`) and safe headers before routing.
- The router is a `Map`, so names like `constructor` never match a handler.
- `lib/data.js` stores one JSON file per record under `.data/<collection>/<id>.json`, validates names (no path traversal) and writes atomically (temporary file plus rename/link).
- Logs are one JSON line per request (method, path, status, duration); headers, query strings and payloads are never logged.
- HTTPS starts only when a certificate and key exist; `https/generate-cert-and-key.sh` makes a local self-signed pair, and certificates and keys are git-ignored.
- All settings come from environment variables with defaults (`.env.example`).

## Consequences

- Behavior has limits that a bare course implementation does not have; tests in `test/` cover config, storage, rate limiting and the server.
- New endpoints must go through the same listener so the limits apply.
