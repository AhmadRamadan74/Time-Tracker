/** Escapes one CSV cell. Text starting with = + - @ would run as a formula in Excel, so it gets a leading quote. */
const cell = (value: string | number) => {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** The BOM makes Excel read Arabic names as UTF-8. */
export const toCsv = (rows: (string | number)[][]) => `﻿${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`
