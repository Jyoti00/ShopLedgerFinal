# Codex Evidence Pack

**Project:** ShopLedger  
**Prepared:** 2026-12-11  
**Model:** Codex (GPT-6) was used for all three ticket stages. No subagents or additional models were used.

## Ticket 1 — Invoice totals and GST

1. Added in-memory characterization cases for orders #1001, #1002, #1004, and #1008. The initial four tests passed while pinning the invoice's current HSN/default-rate and coupon behavior.
2. Added checkout-equality assertions; before the fix, three cases failed (#1001, #1002, #1004) and the all-18% case passed.
3. Reproduced the discrepancy against a copied app: #1001 invoice ₹719.80 vs stored ₹676.90; #1004 invoice ₹2,378.88 vs stored ₹2,194.50.
4. Updated `lib/invoice.js` to use checkout's `pricing.computeTotals()` for invoice figures. The copied endpoints then matched stored totals for #1001, #1002, #1004, and #1008 without a reconciliation warning.
5. Final ticket run: 8 tests passed.

## Ticket 2 — Order dates and Khata settlements

1. Added in-memory cases for mixed DD/MM/YYYY dates, date-picker filters, and numeric, string, zero, negative, and non-numeric settlement amounts. Initial characterization suite passed.
2. Added correct-behavior tests; before the fix, five failed across chronological sorting, January filtering, sortable date keys, numeric string settlements, and invalid amount rejection.
3. Reproduced via the copied API: the January range returned all eight orders; a JSON string settlement amount corrupted the copied fixture customer's balance.
4. Updated `lib/orders.js`'s `list()` and `lib/dates.js` to compare validated ISO date keys; updated `lib/ledger.js` to coerce numeric strings and reject invalid/non-positive amounts. `routes/customers.js` needed no change.
5. Fixed API checks returned only the three January orders, sorted newest first, and produced the expected ₹732.01 balance from the in-memory settlement fixture. Final ticket run: 23 tests passed.

## Ticket 3 — Last sellable unit and cancellation stock

1. Added in-memory checks for quantities equal to, above, and zero against sellable stock; also recorded stock/reserved before reserve, after reserve, and after cancellation for route-shaped line items. Initial characterization suite passed.
2. Added correct-behavior tests; before the fix, both failed: exact last-unit purchase was rejected, and cancellation did not restore stock.
3. Reproduced via the copied API: product #6 with stock 1/reserved 0 returned HTTP 409 for a one-unit order; product #1 stock moved 18 → 16 on a pending two-unit order and stayed 16 after cancellation.
4. Updated `lib/inventory.js`: allow quantity equal to sellable stock; make release match line-item `id` and return quantity to `stock`. Existing `orders.cancel()` already prevents repeated cancellation.
5. Fixed API checks returned HTTP 201 for the last unit; cancellation restored stock 18 → 16 → 18 with reserved unchanged at 2. A repeat cancel returned HTTP 400 and made no further change. Final combined run: 30 tests passed.

## Data integrity and test evidence

- All behavior tests use in-memory objects; none calls `lib/store.js` or reads/writes `data/db.json`.
- Original database SHA-256 was recorded and verified unchanged after isolated runs.
- `package-lock.json` was absent at baseline and remained absent after workshop cleanup.
- API reproductions ran only against temporary project copies. The copy databases were restored before final test/checksum comparisons; original `data/db.json` remained unchanged. Temporary servers and copies were stopped/removed.
- The GitHub-ready copy has an empty customer ledger, sanitized shop placeholders, and no default admin key; the working database in the original workspace is unchanged.
- Run the full suite with `npm test`.
