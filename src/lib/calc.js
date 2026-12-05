// Personal inflation calculations. Pure functions, no rounding (rounding only in format helpers).

export const MAX_AMOUNT = 1_000_000 // euros per category per month; above this the entry is refused

/**
 * Parse a user-typed amount. Accepts a comma or a point as decimal separator.
 * An empty field counts as 0. Negative numbers, text and huge values are refused.
 * @returns {{ok: true, value: number} | {ok: false, error: string}}
 */
export function parseAmount(input) {
  const text = String(input ?? '').trim()
  if (text === '') return { ok: true, value: 0 }
  if (text.startsWith('-')) return { ok: false, error: 'Enter a positive amount (negative values are not accepted).' }
  if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(text)) return { ok: false, error: 'Enter a number, for example 250 or 250.50.' }
  const value = Number(text.replace(',', '.'))
  if (!Number.isFinite(value)) return { ok: false, error: 'Enter a valid number.' }
  if (value > MAX_AMOUNT) return { ok: false, error: `Enter an amount of at most ${MAX_AMOUNT.toLocaleString('en-GB')} euros.` }
  return { ok: true, value }
}

/** Shares w_i = spending_i / total. Returns null when the total is zero. */
export function computeShares(amounts) {
  const total = amounts.reduce((s, a) => s + a, 0)
  if (!(total > 0)) return null
  return amounts.map((a) => a / total)
}

/**
 * Personal inflation = sum(w_i * r_i).
 * @param {number[]} amounts monthly spending per category (euros, >= 0)
 * @param {number[]} rates year-on-year change per category (fractions)
 * @returns {null | {total:number, shares:number[], contributions:number[], personal:number}}
 */
export function computePersonalInflation(amounts, rates) {
  if (amounts.length !== rates.length) throw new Error('Amounts and rates must have the same length')
  if (rates.some((r) => typeof r !== 'number' || !Number.isFinite(r))) throw new Error('A rate is missing or invalid')
  if (amounts.some((a) => typeof a !== 'number' || !Number.isFinite(a) || a < 0)) throw new Error('Invalid amount')
  const shares = computeShares(amounts)
  if (!shares) return null
  const contributions = shares.map((w, i) => w * rates[i])
  return {
    total: amounts.reduce((s, a) => s + a, 0),
    shares,
    contributions,
    personal: contributions.reduce((s, c) => s + c, 0),
  }
}

/** Gap in percentage points between personal and official inflation (fractions in, points out). */
export function gapInPoints(personal, official) {
  return (personal - official) * 100
}

/** Index of the category with the largest absolute contribution (ties: first). */
export function mainDriverIndex(contributions) {
  let best = 0
  contributions.forEach((c, i) => {
    if (Math.abs(c) > Math.abs(contributions[best])) best = i
  })
  return best
}

// ---- Display helpers (the only place where rounding happens) ----

function oneDecimal(value) {
  const s = value.toFixed(1)
  return s === '-0.0' ? '0.0' : s
}

/** 0.034 -> "3.4 %" ; with sign option "+3.4 %" */
export function formatPercent(fraction, { sign = false } = {}) {
  const s = oneDecimal(fraction * 100)
  return `${sign && !s.startsWith('-') && s !== '0.0' ? '+' : ''}${s}%`
}

/** Points: 0.4 -> "+0.4 pp" ; long form "+0.4 percentage points" */
export function formatPoints(points, { long = false } = {}) {
  const s = oneDecimal(points)
  const unit = long ? (s === '1.0' || s === '-1.0' ? ' percentage point' : ' percentage points') : '\u00a0pp'
  return `${!s.startsWith('-') && s !== '0.0' ? '+' : ''}${s}${unit}`
}

export function formatEuro(value) {
  const decimals = Number.isInteger(value) ? 0 : 2 // €700, but €800.50
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value)
}

/**
 * Parse a guess such as "3", "-0,5" or "+2.5" (percent). Used by the optional quiz.
 * @returns {{ok: true, value: number} | {ok: false, error: string}}
 */
export function parseGuess(input) {
  const text = String(input ?? '').trim().replace('%', '').trim()
  if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/.test(text)) return { ok: false, error: 'Enter a number, for example 3 or 2.5.' }
  const value = Number(text.replace(',', '.'))
  if (!Number.isFinite(value) || Math.abs(value) > 100) return { ok: false, error: 'Enter a value between -100 and 100.' }
  return { ok: true, value }
}
