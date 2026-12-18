import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insightPeriod, median } from '../../src/modules/admin/insights';

const now = new Date('2026-03-15T18:30:00Z');

test('day ranges end with today and compare against the period just before', () => {
  const p = insightPeriod('7d', now);
  assert.equal(p.bucket, 'day');
  assert.deepEqual(p.keys, [
    '2026-03-09',
    '2026-03-10',
    '2026-03-11',
    '2026-03-12',
    '2026-03-13',
    '2026-03-14',
    '2026-03-15',
  ]);
  assert.equal(p.from.toISOString(), '2026-03-09T00:00:00.000Z');
  assert.equal(p.to.toISOString(), '2026-03-16T00:00:00.000Z');
  assert.equal(p.prevFrom.toISOString(), '2026-03-02T00:00:00.000Z');
  assert.equal(insightPeriod('90d', now).keys.length, 90);
});

test('12m is twelve calendar months ending with the current one, across a year boundary', () => {
  const p = insightPeriod('12m', now);
  assert.equal(p.bucket, 'month');
  assert.equal(p.keys.length, 12);
  assert.equal(p.keys[0], '2025-04');
  assert.equal(p.keys.at(-1), '2026-03');
  assert.equal(p.from.toISOString(), '2025-04-01T00:00:00.000Z');
  assert.equal(p.to.toISOString(), '2026-04-01T00:00:00.000Z');
  assert.equal(p.prevFrom.toISOString(), '2024-04-01T00:00:00.000Z');
});

test('median handles empty, odd and even inputs', () => {
  assert.equal(median([]), null);
  assert.equal(median([5, 1, 3]), 3);
  assert.equal(median([4, 1, 3, 2]), 2.5);
});
