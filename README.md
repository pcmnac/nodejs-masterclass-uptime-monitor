# Node.js Masterclass: Uptime Monitor

Sample project from the Node.js Masterclass course (2020): an uptime-monitor API built the course way, with **no runtime dependencies** (only Node's built-in modules). So far it has the HTTP and HTTPS servers, a router, a `ping` endpoint and a small file-based storage helper. It is a learning project, kept up to date with current Node.js practices.

## Requirements

- [Node.js](https://nodejs.org/) 22 or newer

## Install and run

```sh
npm ci                       # only dev tools (ESLint, Prettier); nothing at runtime
cp .env.example .env         # optional; every value has a default
sh https/generate-cert-and-key.sh   # optional, local development certificate for HTTPS
npm start
```

The HTTP server listens on port 3000 and the HTTPS server on 3001 (`NODE_ENV=production`: 5000 and 5001). HTTPS only starts when the certificate and key exist (`HTTPS_CERT_PATH`, `HTTPS_KEY_PATH`, default `https/cert.pem` and `https/key.pem`); otherwise a warning is logged.

```sh
curl -i http://localhost:3000/ping    # 200 {}
```

## Endpoints

| Method     | Path    | Response                        |
| ---------- | ------- | ------------------------------- |
| GET / HEAD | `/ping` | `200 {}` (other methods: `405`) |
| any        | other   | `404 {}`                        |

Every request goes through a per-address rate limit (`429` with `Retry-After`), a request body size limit (`413`) and request-target validation (`400`). Logs are one JSON line per request (method, path, status, duration); headers, query strings and payloads are never logged.

## Configuration

See [.env.example](./.env.example): `NODE_ENV`, `HTTP_PORT`, `HTTPS_PORT`, `HTTPS_KEY_PATH`, `HTTPS_CERT_PATH`, `DATA_DIR`, `MAX_BODY_BYTES`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`.

## Scripts

| Script                            | What it does                                 |
| --------------------------------- | -------------------------------------------- |
| `npm start`                       | Starts the servers (loads `.env` if present) |
| `npm run lint`                    | ESLint 9                                     |
| `npm run format` / `format:check` | Prettier                                     |
| `npm test`                        | `node:test`, no dependencies                 |
| `npm run check`                   | lint + format check + tests                  |

## Layout

- `index.js`: entry point with graceful shutdown. `config.js`: environment configuration.
- `lib/server.js`: request listener (rate limit, size limit, routing, safe headers) and the HTTP/HTTPS servers.
- `lib/handlers.js`: handlers and the router (a `Map`, so names like `constructor` never match).
- `lib/data.js`: file storage, one JSON file per record under `.data/<collection>/<id>.json`. Names are validated (no path traversal) and writes are atomic (temporary file plus rename/link).
- `lib/rate-limit.js`, `lib/logger.js`: small helpers. `exercises/`: the course's first exercise, kept as is.
- `https/generate-cert-and-key.sh`: creates a **local, self-signed** certificate. Certificates and keys are git-ignored and never committed.

## Supply-chain protections

- **No runtime dependencies**, and no dependency install scripts: `ignore-scripts=true` in `.npmrc`.
- **Exact versions, no ranges.** `save-exact=true`; the lockfile is committed and CI installs with `npm ci`.
- **3-day quarantine.** `min-release-age=3` (days) in `.npmrc`.
- **Engines enforced.** `engine-strict=true`; `packageManager` pins the npm version.
- **GitHub Actions pinned by SHA**, `contents: read` permissions, CodeQL and dependency review on pull requests.
- **Dependabot** bumps everything weekly with a 3-day cooldown.
- `npm audit` runs in CI and fails on high or critical advisories.

## Documentation

[AGENTS.md](./AGENTS.md) (guide for coding agents), [docs/adr](./docs/adr/README.md) (decision records) and [CONTRIBUTING.md](./CONTRIBUTING.md).

## Security

See [SECURITY.md](./SECURITY.md).

## License

MIT, see [LICENSE](./LICENSE).
