import type { BreakRule } from './types'

/** Break minutes still owed for the time worked so far. Same rule as missing_break_minutes in the API. */
export const missingBreak = (rules: BreakRule[], workedMinutes: number, breakMinutes: number) => {
  const required = Math.max(0, ...rules.filter((rule) => rule.min_work_minutes < workedMinutes).map((rule) => rule.required_break_minutes))
  return Math.max(0, Math.ceil(required - breakMinutes))
}
