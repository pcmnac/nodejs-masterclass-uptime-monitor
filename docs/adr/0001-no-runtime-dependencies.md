# 0001. No runtime dependencies, Node built-ins only

- Status: Accepted
- Date: 2026-12-09

## Context

The project follows the Node.js Masterclass course (2020), which builds an API with only Node's built-in modules. Until the modernization it had no `package.json`.

## Decision

Keep the runtime dependency-free: HTTP and HTTPS servers, router, rate limiter, logger and storage all use built-in modules. Add a `package.json` with dev tools only (ESLint, Prettier) and test with Node's own runner (`node --test`). Environment is loaded with Node's `--env-file-if-exists` instead of a package. The package is `private: true` and requires Node >= 22.

## Consequences

- Nothing runs from `node_modules` at runtime, so the supply-chain surface is limited to dev tools.
- Features that would normally use a library (routing, validation, rate limiting) are small hand-written helpers under `lib/`.
- The course's first exercise stays in `exercises/` as it was.
