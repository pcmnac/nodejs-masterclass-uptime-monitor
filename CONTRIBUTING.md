# Contributing

## Setup

Node.js 22 or newer and npm 11 (`packageManager` pins the exact npm).

```bash
npm ci
npm run check   # lint, format check, tests: what CI runs
npm start       # optional manual check, see the README
```

## Flow

1. Branch from `main`; never push to `main`.
2. Make the change and run `npm run check`.
3. Open a pull request to `main`. CI (check, `npm audit`, dependency review on PRs) and CodeQL must pass.

## Commits

Short, imperative subject, optionally with a type prefix (`feat:`, `fix:`, `docs:`, `chore:`, `ci:`). Dependabot uses `⬆️`.

## Dependencies

- The project has no runtime dependencies; please do not add any.
- Dev tools are exact versions only. `.npmrc` sets `save-exact`, so `npm install -D <pkg>` writes an exact version; do not add `^` or `~`.
- Dependency install scripts are disabled (`ignore-scripts=true`). Do not enable them.
- Keep npm and commit the updated `package-lock.json`.
- Pin new GitHub Actions by commit SHA with a `# vX.Y.Z` comment.

## Decisions

Design decisions are recorded in [docs/adr](./docs/adr/README.md). Add an ADR when you change one.

## Security

Do not open public issues for vulnerabilities. See [SECURITY.md](./SECURITY.md). Never commit certificates, keys or secrets.
