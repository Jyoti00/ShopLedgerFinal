'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function makeProduct(stock, reserved) {
  return {
    id: 7,
    sku: 'SKU-7',
    name: 'Test Product',
    hsn: '1006',
    price: 10,
    stock,
    reserved
  };
}

// Matches the line item fields created by routes/orders.js.
function makeLineItem(qty) {
  return {
    id: 7,
    sku: 'SKU-7',
    name: 'Test Product',
    hsn: '1006',
    price: 10,
    qty
  };
}

test('CURRENT BEHAVIOUR: inventory.check allows buying exactly one sellable unit', () => {
  const product = makeProduct(1, 0);
  const result = inventory.check([product], [makeLineItem(1)]);

  assert.deepEqual(result, { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects quantity above one sellable unit', () => {
  const product = makeProduct(1, 0);
  const result = inventory.check([product], [makeLineItem(2)]);

  assert.deepEqual(result, {
    ok: false,
    msg: 'Test Product is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: inventory.check accepts zero quantity with one sellable unit', () => {
  const product = makeProduct(1, 0);
  const result = inventory.check([product], [makeLineItem(0)]);

  assert.deepEqual(result, { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check counts reserved stock and allows its last sellable unit', () => {
  const product = makeProduct(4, 3);
  const result = inventory.check([product], [makeLineItem(1)]);

  assert.equal(inventory.getSellableStock(product), 1);
  assert.deepEqual(result, { ok: true });
});

test('CURRENT BEHAVIOUR: reserve deducts stock and cancel restores it for route-shaped lines', () => {
  const product = makeProduct(4, 1);
  const line = makeLineItem(2);
  const db = {
    products: [product],
    orders: [{
      id: 9001,
      status: 'pending',
      paymentMode: 'cash',
      total: 20,
      items: [line]
    }]
  };
  const before = { stock: product.stock, reserved: product.reserved };

  inventory.reserve(db.products, db.orders[0].items);
  const afterReserve = { stock: product.stock, reserved: product.reserved };
  const cancelResult = orders.cancel(db, 9001, 'test cancellation');
  const afterCancel = { stock: product.stock, reserved: product.reserved };

  assert.equal(cancelResult.ok, true);
  assert.equal(db.orders[0].status, 'cancelled');
  assert.deepEqual(before, { stock: 4, reserved: 1 });
  assert.deepEqual(afterReserve, { stock: 2, reserved: 1 });
  assert.deepEqual(afterCancel, { stock: 4, reserved: 1 });
});

test('INVENTORY: permits exactly the remaining sellable quantity and rejects more', () => {
  const product = makeProduct(1, 0);

  assert.deepEqual(inventory.check([product], [makeLineItem(1)]), { ok: true });
  assert.deepEqual(inventory.check([product], [makeLineItem(2)]), {
    ok: false,
    msg: 'Test Product is out of stock (1 sellable available)'
  });
});

test('ORDERS: cancelling a pending order restores stock exactly once', () => {
  const product = makeProduct(4, 1);
  const line = makeLineItem(2);
  const db = {
    products: [product],
    orders: [{
      id: 9002,
      status: 'pending',
      paymentMode: 'cash',
      total: 20,
      items: [line]
    }]
  };
  const before = { stock: product.stock, reserved: product.reserved };

  inventory.reserve(db.products, db.orders[0].items);
  const afterReserve = { stock: product.stock, reserved: product.reserved };
  const firstCancel = orders.cancel(db, 9002, 'test cancellation');
  const afterFirstCancel = { stock: product.stock, reserved: product.reserved };
  const secondCancel = orders.cancel(db, 9002, 'duplicate cancellation');
  const afterSecondCancel = { stock: product.stock, reserved: product.reserved };

  assert.deepEqual(before, { stock: 4, reserved: 1 });
  assert.deepEqual(afterReserve, { stock: 2, reserved: 1 });
  assert.equal(firstCancel.ok, true);
  assert.deepEqual(afterFirstCancel, { stock: 4, reserved: 1 });
  assert.equal(secondCancel.ok, false);
  assert.deepEqual(afterSecondCancel, { stock: 4, reserved: 1 });
});
