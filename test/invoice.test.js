'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

// Fixtures are in-memory representations of the requested historical cases.
// null gstRate reflects order lines created by routes/orders.js: they keep HSN
// but do not persist a resolved GST rate.
function item(name, price, hsn, qty = 1) {
  return { name, sku: name.toUpperCase(), price, qty, hsn, gstRate: null };
}

function order(id, items, coupon = '') {
  return { id, items, coupon };
}

test('Invoice #1001 uses the configured 5% and 12% HSN slabs', () => {
  const items = [item('Rice', 640, '1006'), item('Ghee', 450, '0405')];
  const currentOrder = order(1001, items);
  const invoiceFigures = invoice.computeInvoiceFigures(currentOrder);
  const checkoutFigures = pricing.computeTotals(items, currentOrder.coupon);

  assert.deepEqual(invoiceFigures.rows.map((row) => row.gstPercent), [5, 12]);
  assert.equal(invoiceFigures.subtotal, 1090);
  assert.equal(invoiceFigures.discount, 0);
  assert.equal(invoiceFigures.tax, 86);
  assert.equal(invoiceFigures.cgst, 43);
  assert.equal(invoiceFigures.sgst, 43);
  assert.equal(invoiceFigures.total, 1176);
  assert.deepEqual(
    { subtotal: checkoutFigures.subtotal, discount: checkoutFigures.discount, tax: checkoutFigures.tax, total: checkoutFigures.total },
    { subtotal: 1090, discount: 0, tax: 86, total: 1176 }
  );
});

test('Invoice #1002 applies SAVE10 to subtotal before GST', () => {
  const items = [item('Rice', 1000, '1006')];
  const currentOrder = order(1002, items, 'SAVE10');
  const invoiceFigures = invoice.computeInvoiceFigures(currentOrder);
  const checkoutFigures = pricing.computeTotals(items, currentOrder.coupon);

  assert.equal(invoiceFigures.subtotal, 1000);
  assert.equal(invoiceFigures.tax, 45);
  assert.equal(invoiceFigures.discount, 100);
  assert.equal(invoiceFigures.total, 945);
  assert.deepEqual(
    { discount: checkoutFigures.discount, tax: checkoutFigures.tax, total: checkoutFigures.total },
    { discount: 100, tax: 45, total: 945 }
  );
});

test('Invoice #1004 applies the SAVE10 ₹150 cap before GST', () => {
  const items = [item('Rice', 1000, '1006'), item('Ghee', 1240, '0405')];
  const currentOrder = order(1004, items, 'SAVE10');
  const invoiceFigures = invoice.computeInvoiceFigures(currentOrder);
  const checkoutFigures = pricing.computeTotals(items, currentOrder.coupon);

  assert.equal(invoiceFigures.subtotal, 2240);
  assert.equal(invoiceFigures.tax, 185.49);
  assert.equal(invoiceFigures.discount, 150);
  assert.equal(invoiceFigures.total, 2275.49);
  assert.deepEqual(
    { discount: checkoutFigures.discount, tax: checkoutFigures.tax, total: checkoutFigures.total },
    { discount: 150, tax: 185.49, total: 2275.49 }
  );
});

test('Invoice #1008 with all 18% items and no coupon matches checkout', () => {
  const items = [item('Tea', 500, '0902')];
  const currentOrder = order(1008, items);
  const invoiceFigures = invoice.computeInvoiceFigures(currentOrder);
  const checkoutFigures = pricing.computeTotals(items, currentOrder.coupon);

  assert.deepEqual(invoiceFigures.rows.map((row) => row.gstPercent), [18]);
  assert.equal(invoiceFigures.subtotal, 500);
  assert.equal(invoiceFigures.discount, 0);
  assert.equal(invoiceFigures.tax, 90);
  assert.equal(invoiceFigures.total, 590);
  assert.deepEqual(
    { subtotal: checkoutFigures.subtotal, discount: checkoutFigures.discount, tax: checkoutFigures.tax, total: checkoutFigures.total },
    { subtotal: 500, discount: 0, tax: 90, total: 590 }
  );
});

const correctBehaviorCases = [
  { label: '#1001 mixed 5% and 12% slabs', order: order(1001, [item('Rice', 640, '1006'), item('Ghee', 450, '0405')]) },
  { label: '#1002 SAVE10 coupon', order: order(1002, [item('Rice', 1000, '1006')], 'SAVE10') },
  { label: '#1004 SAVE10 with the ₹150 cap', order: order(1004, [item('Rice', 1000, '1006'), item('Ghee', 1240, '0405')], 'SAVE10') },
  { label: '#1008 all 18% and no coupon', order: order(1008, [item('Tea', 500, '0902')]) }
];

for (const scenario of correctBehaviorCases) {
  test(`INVOICE MATCHES CHECKOUT: ${scenario.label}`, () => {
    const invoiceFigures = invoice.computeInvoiceFigures(scenario.order);
    const checkoutFigures = pricing.computeTotals(scenario.order.items, scenario.order.coupon);

    assert.deepEqual(
      { subtotal: invoiceFigures.subtotal, discount: invoiceFigures.discount, tax: invoiceFigures.tax, cgst: invoiceFigures.cgst, sgst: invoiceFigures.sgst, total: invoiceFigures.total },
      { subtotal: checkoutFigures.subtotal, discount: checkoutFigures.discount, tax: checkoutFigures.tax, cgst: checkoutFigures.cgst, sgst: checkoutFigures.sgst, total: checkoutFigures.total }
    );
    assert.deepEqual(
      invoiceFigures.rows.map((row) => ({ gstPercent: row.gstPercent, line: row.line, lineTax: row.lineTax })),
      checkoutFigures.lines.map((line) => ({ gstPercent: line.gstPercent, line: line.gross, lineTax: line.tax }))
    );
  });
}
