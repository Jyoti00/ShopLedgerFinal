# ShopLedger

ShopLedger is a Node.js and Express point-of-sale demo for product checkout, inventory, customer Khata balances and settlements, GST reporting, and printable invoices.

## Run locally

Requirements: Node.js 18 or newer.

```sh
npm install
npm start
```

Open `http://localhost:3000`. Set `PORT` to use a different local port.

## Tests

```sh
npm test
```

The suite uses Node's built-in `node:test` runner and needs no test framework dependency.

## Project map

- `routes/` — Express API handlers
- `lib/` — pricing, GST, inventory, ledger, order, invoice, report, and storage logic
- `public/` — browser interface
- `data/db.json` — local JSON data store
- `docs/` — architecture diagrams and the Codex evidence pack
- `test/` — focused in-memory regression tests

## Data and deployment

The public sample database contains product fixtures only; customer, order, settlement, and audit data are empty. Do not add real customer records to a public repository. Shop identity values are placeholders. The admin export is disabled until you set `ADMIN_KEY` in the environment. This project is a runnable local demo, not a hosted production service.
