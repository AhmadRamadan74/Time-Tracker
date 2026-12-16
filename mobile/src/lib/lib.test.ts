import assert from 'node:assert/strict'
import { test } from 'node:test'
import { missingBreak } from './break-rules.ts'
import { formatTimer, localDate, secondsBetween, weekStart } from './time.ts'

test('days are cut in the company timezone and weeks start on Monday', () => {
  assert.equal(localDate(Date.parse('2026-01-01T22:30:00Z')), '2026-01-02')
  assert.equal(weekStart('2026-12-20'), '2026-12-14') // Sunday belongs to the week before
  assert.equal(weekStart('2026-12-14'), '2026-12-14')
})

test('timers never run backwards', () => {
  assert.equal(secondsBetween('2026-01-01T10:00:05Z', Date.parse('2026-01-01T10:00:00Z')), 0)
  assert.equal(formatTimer(25_509), '07:05:09')
})

test('a break is owed only past the limit', () => {
  const rules = [{ id: '1', min_work_minutes: 360, required_break_minutes: 30 }]
  assert.equal(missingBreak(rules, 360, 0), 0)
  assert.equal(missingBreak(rules, 361, 10), 20)
  assert.equal(missingBreak(rules, 500, 45), 0)
})
