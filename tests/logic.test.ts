// Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/scripts/logic.ts';
import type { Entry } from '../src/scripts/logic.ts';

const e = (type: Entry['type'], amount: number, category = 'snacks', date = '2026-12-29', extra: Partial<Entry> = {}): Entry => ({ id: String(Math.random()), type, amount, category, note: '', date, time: '10:00', ...extra });

test('amounts people type', () => {
  for (const [s, n] of [['20', 20], ['45.50', 45.5], ['1,200', 1200], ['₹ 20', 20], ['२०', 20], ['20.', 20], ['.5', 0.5]] as const) assert.equal(L.parseAmount(s), n, s);
  for (const s of ['', '0', '-5', 'abc', '1.234', '1e5', '999999999', '.']) assert.equal(L.parseAmount(s), null, s);
});
test('totals do not drift', () => {
  assert.deepEqual(L.totals([e('in', 0.1), e('in', 0.2), e('out', 0.3)]), { in: 0.3, out: 0.3, left: 0 });
});
test('weeks start on Monday and cross months and years', () => {
  assert.deepEqual(L.range('week', 0, new Date(2026, 11, 29)), { start: '2026-12-28', end: '2027-01-03' });
  assert.deepEqual(L.range('week', 0, new Date(2027, 0, 3)), { start: '2026-12-28', end: '2027-01-03' });
  assert.deepEqual(L.range('week', -1, new Date(2027, 0, 4)), { start: '2026-12-28', end: '2027-01-03' });
});
test('months, including from the 31st', () => {
  assert.deepEqual(L.range('month', -1, new Date(2027, 2, 31)), { start: '2027-02-01', end: '2027-02-28' });
  assert.deepEqual(L.range('month', -1, new Date(2027, 0, 15)), { start: '2026-12-01', end: '2026-12-31' });
});
test('categories: biggest first, money in ignored', () => {
  const c = L.byCategory([e('out', 20), e('out', 20), e('out', 30, 'travel'), e('in', 500, 'pocket')]);
  assert.deepEqual(c, [{ category: 'snacks', total: 40, count: 2 }, { category: 'travel', total: 30, count: 1 }]);
});
test('download is safe to open in a spreadsheet', () => {
  const s = L.csv([e('out', 20, 'snacks', '2026-12-29', { note: '=1+1 "x"' })], k => k);
  assert.ok(s.startsWith('\ufeff'));
  assert.ok(s.includes('"\'=1+1 ""x"""'));
});
