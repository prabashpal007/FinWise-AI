/**
 * Deterministic integer-paise formatting and parsing utilities.
 * Avoids floating-point rounding drift in currency inputs and summaries.
 */

export function formatMoney(minor: number): string {
  const safe = Number.isFinite(minor) ? Math.trunc(minor) : 0
  const sign = safe < 0 ? '-' : ''
  const abs = Math.abs(safe)
  const rupees = Math.floor(abs / 100)
  const paise = abs % 100
  return `${sign}₹${rupees.toLocaleString('en-IN')}.${paise.toString().padStart(2, '0')}`
}

export function formatCompactMoney(minor: number): string {
  const safe = Number.isFinite(minor) ? Math.trunc(minor) : 0
  const sign = safe < 0 ? '-' : ''
  const abs = Math.abs(safe)
  const rupees = Math.floor(abs / 100)
  const paise = abs % 100
  if (paise === 0) {
    return `${sign}₹${rupees.toLocaleString('en-IN')}`
  }
  return `${sign}₹${rupees.toLocaleString('en-IN')}.${paise.toString().padStart(2, '0')}`
}

export function parseRupeesToPaise(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '')
  if (!cleaned) return null
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned)
  if (!match) return null
  const rupees = Number.parseInt(match[1], 10)
  const paiseStr = (match[2] ?? '').padEnd(2, '0')
  const paise = Number.parseInt(paiseStr, 10)
  const total = rupees * 100 + paise
  if (!Number.isSafeInteger(total) || total > 100_000_000_000) return null
  return total
}

export function paiseToInput(minor: number): string {
  const safe = Math.max(0, Math.trunc(minor))
  const rupees = Math.floor(safe / 100)
  const paise = safe % 100
  return paise === 0 ? String(rupees) : `${rupees}.${paise.toString().padStart(2, '0')}`
}

export function todayISO(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function offsetDateISO(daysDelta: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysDelta)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
