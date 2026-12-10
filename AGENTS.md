# AGENTS.md

Uptime-monitor API from the Node.js Masterclass course (2020): HTTP and HTTPS servers, a router, a `ping` endpoint and file-based storage, with no runtime dependencies (Node built-ins only). A learning project kept current. Details in [README.md](./README.md).

## Layout

- `index.js` entry with graceful shutdown; `config.js` environment configuration.
- `lib/server.js` request listener and servers; `lib/handlers.js` handlers and router; `lib/data.js` file storage; `lib/rate-limit.js`, `lib/logger.js`.
- `test/` tests on `node:test`; `exercises/ex-01.js` the course's first exercise, kept as is.
- `https/generate-cert-and-key.sh` local self-signed certificate generator (certs and keys are git-ignored).
- `.github/workflows/` CI (`ci.yml`) and CodeQL (`codeql.yml`); `.github/dependabot.yml`.
- `docs/adr/` decision records.

## Commands

- `npm ci` install (dev tools only).
- `npm run check` lint, format check and tests (CI also runs `npm audit`). Run it before every PR.
- `npm run lint`, `npm run format` (writes), `npm test` (`node --test`).
- `npm start` starts the servers (loads `.env` if present; HTTP on 3000); stop it yourself when done.

## Conventions

- No runtime `dependencies`: keep it that way; dev tools only. Every dependency is an exact version (no `^`, `~`, `*`). `.npmrc` has `save-exact`, `ignore-scripts=true`, `engine-strict`, `audit-level=high`, `min-release-age=3`.
- npm is the package manager (`packageManager` pins it). CommonJS (no `"type"` in `package.json`), Node >= 22.
- Every request goes through the rate limit, body size limit and request-target validation; logs never include headers, query strings or payloads.
- `lib/data.js` validates names (no path traversal) and writes atomically.
- GitHub Actions are pinned by full commit SHA with a `# vX.Y.Z` comment.
- Dependabot PRs use the `⬆️` commit prefix.

## Do not

- Do not loosen pins, add `^`/`~`, or switch to pnpm or yarn.
- Do not add runtime dependencies or enable dependency lifecycle scripts.
- Do not commit certificates, private keys, `.env*` or `.data/`.
- Do not log request headers, queries or payloads.
- Do not add deploy jobs or secrets to CI.
