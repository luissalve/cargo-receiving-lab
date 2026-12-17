'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createSession, formatKg } = require('../receiving.js');

const first = { id: 'PLT-004', pieces: '16', kg: '20.75' };

test('receipt does not require a bin and a replay cannot undo placement', () => {
  const dock = createSession();
  assert.equal(dock.scan(first).type, 'Received');
  assert.equal(dock.pallets[0].bin, '');
  assert.equal(dock.assign(first.id, 'A-01').type, 'Assigned');
  for (let i = 0; i < 12; i++) {
    const replay = dock.scan({ id: ' plt-004 ', pieces: '16', kg: '20.750' });
    assert.equal(replay.type, 'Duplicate');
  }
  assert.deepEqual(dock.pallets, [{ id: first.id, pieces: 16, grams: 20750, bin: 'A-01' }]);
  assert.deepEqual(dock.totals, { pieces: 16, grams: 20750, pending: 0 });
  assert.equal(dock.history.length, 14);
});

test('a conflict records both versions and leaves accepted cargo untouched', () => {
  const dock = createSession();
  dock.scan(first);
  for (const change of [{ pieces: '17' }, { kg: '20.751' }]) {
    const conflict = dock.scan({ ...first, ...change });
    assert.equal(conflict.type, 'Conflict');
    assert.deepEqual(conflict.accepted, dock.pallets[0]);
    assert.notDeepEqual(conflict.attempt, conflict.accepted);
  }
  dock.assign(first.id, 'A-01');
  dock.assign(first.id, 'B-02');
  assert.equal(dock.history[1].accepted.bin, '');
  assert.equal(dock.history[3].accepted.bin, 'A-01');
  assert.equal(dock.pallets[0].bin, 'B-02');
  assert.deepEqual(dock.totals, { pieces: 16, grams: 20750, pending: 0 });
});

test('sum grams exactly and retain leading zeroes on pallet labels', () => {
  const dock = createSession();
  dock.scan({ id: '004', pieces: '1', kg: '0.1' });
  dock.scan({ id: '4', pieces: '5', kg: '0.2' });
  assert.equal(formatKg(dock.totals.grams), '0.3');
  assert.deepEqual(dock.totals, { pieces: 6, grams: 300, pending: 2 });
});

test('the example load follows the same rules before and after a bin change', () => {
  const dock = createSession();
  dock.scan({ id: 'PLT-1041', pieces: '24', kg: '186.5' });
  dock.assign('PLT-1041', 'A-01');
  dock.scan({ id: 'PLT-1042', pieces: '16', kg: '124.75' });
  assert.deepEqual(dock.totals, { pieces: 40, grams: 311250, pending: 1 });
  const next = { id: 'PLT-1043', pieces: '20', kg: '145.5' };
  dock.scan(next);
  dock.scan(next);
  dock.scan({ ...next, pieces: '21' });
  dock.assign(next.id, 'B-01');
  assert.equal(dock.assign(next.id, 'B-01'), null);
  assert.equal(dock.scan(next).accepted.bin, 'B-01');
  assert.equal(dock.history.length, 8);
  assert.deepEqual(dock.totals, { pieces: 60, grams: 456750, pending: 1 });
});

test('an independent session has its own labels and snapshots are read-only', () => {
  const original = createSession();
  original.scan(first);
  assert.throws(() => { original.pallets[0].pieces = 9; }, TypeError);
  original.history.pop();
  assert.equal(original.history.length, 1);
  const next = createSession();
  assert.equal(next.scan({ ...first, kg: '1' }).type, 'Received');
  assert.equal(original.totals.grams, 20750);
  assert.equal(next.totals.grams, 1000);
});

test('invalid labels, counts and weights never change totals or history', () => {
  const dock = createSession();
  const invalid = {
    id: ['', 'X_0', 'a'.repeat(25), 'A B', 'à', null],
    pieces: ['', '-1', '0', '1.2', '1e4', '1000000'],
    kg: ['-10', '0.000', '1.23kg', '0.0009', '1,5', '1000000', 'NaN']
  };
  for (const [field, values] of Object.entries(invalid)) {
    for (const value of values) {
      assert.throws(() => dock.scan({ ...first, [field]: value }));
    }
  }
  assert.throws(() => dock.assign(first.id, 'A-01'));
  assert.equal(dock.history.length, 0);
  dock.scan(first);
  assert.throws(() => dock.assign(first.id, 'T-99'));
  assert.equal(dock.history.length, 1);
  assert.equal(dock.totals.pending, 1);
});
