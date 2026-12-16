import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fromLocalInput, periodsBetween, toLocalInput } from './time.ts'

test('company time converts both ways, in winter (+2) and summer (+3)', () => {
  assert.equal(fromLocalInput('2026-12-16T09:15'), '2026-12-16T07:15:00.000Z')
  assert.equal(fromLocalInput('2026-07-01T09:15'), '2026-07-01T06:15:00.000Z')
  assert.equal(toLocalInput('2026-12-16T22:30:00Z'), '2026-12-17T00:30')
  // Clocks go forward in the night to 24 April 2026 and back in the night to 30 October 2026.
  for (const value of ['2026-04-23T23:30', '2026-04-24T01:30', '2026-10-29T20:00', '2026-10-30T01:30']) {
    assert.equal(toLocalInput(fromLocalInput(value)), value)
  }
})

test('reports list every period, also the empty ones', () => {
  assert.deepEqual(periodsBetween('2026-12-13', '2026-12-15', 'day'), ['2026-12-13', '2026-12-14', '2026-12-15'])
  assert.deepEqual(periodsBetween('2026-12-13', '2026-12-15', 'week'), ['2026-12-07', '2026-12-14'])
  assert.deepEqual(periodsBetween('2026-11-30', '2026-12-15', 'month'), ['2026-11-01', '2026-12-01'])
})
