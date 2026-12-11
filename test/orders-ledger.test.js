'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function makeOrders() {
  return [
    { id: 1, date: '15/03/2022', customer: 'March' },
    { id: 2, date: '30/01/2022', customer: 'January' },
    { id: 3, date: '28/12/2021', customer: 'December' }
  ];
}

function makeMeeraDb() {
  return {
    customers: [{
      id: 7,
      name: 'Meera',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('CURRENT BEHAVIOUR: orders.list sorts DD/MM/YYYY dates newest first chronologically', () => {
  const result = orders.list({ orders: makeOrders() });

  assert.deepEqual(result.map((entry) => entry.date), [
    '15/03/2022',
    '30/01/2022',
    '28/12/2021'
  ]);
});

test('CURRENT BEHAVIOUR: YYYY-MM-DD from/to range filters by chronological date', () => {
  const result = orders.list({ orders: makeOrders() }, {
    from: '2022-01-01',
    to: '2022-01-31'
  });

  assert.deepEqual(result.map((entry) => entry.date), [
    '30/01/2022'
  ]);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey returns validated sortable ISO keys', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '2022-03-15');
  assert.equal(dates.normalizeDateKey('not-a-date'), '');
  assert.equal(dates.normalizeDateKey('31/02/2022'), '');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: dates.getFiscalYear reads normalized dates in either input format', () => {
  assert.equal(dates.getFiscalYear('15/03/2022'), 'FY21-22');
  assert.equal(dates.getFiscalYear('2022-04-01'), 'FY22-23');
});

test('CURRENT BEHAVIOUR: numeric settlement reduces Meera balance to ₹732.01', () => {
  const db = makeMeeraDb();
  const result = ledger.recordSettlement(db, 7, 500, 'upi', 'payment');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
  assert.equal(db.settlements[0].id, 501);
  assert.equal(db.nextSettlementId, 502);
});

test('CURRENT BEHAVIOUR: string settlement amount is treated as a number', () => {
  const db = makeMeeraDb();
  const result = ledger.recordSettlement(db, 7, '500', 'upi', 'JSON body amount');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('CURRENT BEHAVIOUR: zero settlement is rejected without changing the ledger', () => {
  const db = makeMeeraDb();
  const result = ledger.recordSettlement(db, 7, 0, 'upi', 'zero');

  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: negative settlement is rejected without changing the ledger', () => {
  const db = makeMeeraDb();
  const result = ledger.recordSettlement(db, 7, -500, 'upi', 'negative');

  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: non-numeric settlement is rejected without changing the ledger', () => {
  const db = makeMeeraDb();
  const result = ledger.recordSettlement(db, 7, 'not-a-number', 'upi', 'invalid');

  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('ORDERS: list sorts mixed DD/MM/YYYY dates newest first chronologically', () => {
  const result = orders.list({ orders: makeOrders() });

  assert.deepEqual(result.map((entry) => entry.date), [
    '15/03/2022',
    '30/01/2022',
    '28/12/2021'
  ]);
});

test('ORDERS: date-picker from/to range includes only dates in the real date range', () => {
  const result = orders.list({ orders: makeOrders() }, {
    from: '2022-01-01',
    to: '2022-01-31'
  });

  assert.deepEqual(result.map((entry) => entry.date), ['30/01/2022']);
});

test('DATES: normalizeDateKey returns a chronological key for either supported format', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
});

test('DATES: getFiscalYear remains correct after normalizing to ISO keys', () => {
  assert.equal(dates.getFiscalYear('15/03/2022'), 'FY21-22');
  assert.equal(dates.getFiscalYear('2022-04-01'), 'FY22-23');
});

test('LEDGER: string settlement amount is numeric and yields Meera balance ₹732.01', () => {
  const db = makeMeeraDb();
  const result = ledger.recordSettlement(db, 7, '500', 'upi', 'JSON body amount');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('LEDGER: invalid settlement amounts are rejected without changing the customer', () => {
  for (const amount of [0, -500, 'not-a-number', '', null]) {
    const db = makeMeeraDb();
    const result = ledger.recordSettlement(db, 7, amount, 'upi', 'invalid input');

    assert.equal(result.ok, false, `expected ${String(amount)} to be rejected`);
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
  }
});
