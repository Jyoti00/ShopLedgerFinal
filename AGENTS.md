# Repository Guidelines

## Project Structure & Module Organization

`server.js` starts the Express application and mounts the routers. `routes/` contains the product, order, customer, and reporting endpoints; `lib/` contains pricing, tax, inventory, ledger, order, invoice, date, coupon, report, and JSON-store logic. `public/` holds the browser UI (`index.html`, `js/app.js`, `css/style.css`). `test/` contains tests using Node's built-in runner. Runtime data lives in `data/db.json`; architecture diagrams and the Codex evidence pack are in `docs/`.

## Build, Test, and Development Commands

- `npm install` installs the Express and body-parser dependencies.
- `npm start` runs `node server.js`; by default the app listens on port 3000. Set `PORT` to choose another port.
- No build command is defined. `npm test` runs the test suite with Node's built-in test runner.

## Coding Style & Naming Conventions

Match the existing JavaScript style: two-space indentation, semicolons, single-quoted strings, and CommonJS `require`/`module.exports`. Use lower camel case for functions and variables, and descriptive lowercase filenames such as `pricing.js`. Keep route handlers thin: put reusable domain logic in `lib/`, and preserve existing JSON field names when changing persisted records. No formatter or linter is configured.

## Testing Guidelines

Tests use Node's built-in `node:test` and `node:assert/strict` modules; no test dependency is needed. Add focused `*.test.js` files under `test/` and run `npm test` (or `node --test`). Keep business logic tests in memory; avoid depending on or mutating `data/db.json`.

## Commits and Pull Requests

No Git history is available in this checkout, so existing commit conventions could not be verified. Suggested format: short imperative subject, optionally scoped (for example, `inventory: fix cancellation stock release`). Pull requests should explain the behavior change, list manual or automated checks, link related issues, and include UI screenshots for visible browser changes.

## Security and Configuration

`config.js` contains shop settings and an admin key; replace local/demo credentials for any deployed environment and keep secrets out of commits. The app persists business data directly to `data/db.json`; take care when editing or migrating records, and never commit temporary or customer data.
