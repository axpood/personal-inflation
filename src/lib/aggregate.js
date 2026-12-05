// Aggregation of INSEE series into app categories.
// Pure functions, shared by the data build script and the tests.

/** Year-on-year change of a price index, as a fraction (0.034 = +3.4 %). */
export function yoyRate(indexNow, indexPrev) {
  if (![indexNow, indexPrev].every((v) => typeof v === 'number' && Number.isFinite(v) && v > 0)) {
    throw new Error(`Invalid index values: now=${indexNow}, previous=${indexPrev}`)
  }
  return indexNow / indexPrev - 1
}

/**
 * Year-on-year change of a group of series.
 * Each item: { weight, indexNow, indexPrev } (official INSEE weight and the two index values).
 *
 * Formula: sum(weight * indexNow) / sum(weight * indexPrev) - 1
 * This is the exact change of the weighted average of the indices. It is equal to
 * sum(w_s * I_s(t-12) * r_s) / sum(w_s * I_s(t-12)): each series counts in proportion to
 * its official weight times its price level a year earlier.
 */
export function aggregateRate(items) {
  if (!Array.isArray(items) || items.length === 0) throw new Error('No series to aggregate')
  let now = 0
  let prev = 0
  for (const it of items) {
    if (![it.weight, it.indexNow, it.indexPrev].every((v) => typeof v === 'number' && Number.isFinite(v) && v > 0)) {
      throw new Error(`Missing or invalid data for series ${it.coicop ?? '?'}`)
    }
    now += it.weight * it.indexNow
    prev += it.weight * it.indexPrev
  }
  return now / prev - 1
}

/** Same aggregation with the official weights alone (no price-level update), for comparison only. */
export function aggregateRatePlainWeights(items) {
  const total = items.reduce((s, it) => s + it.weight, 0)
  return items.reduce((s, it) => s + (it.weight / total) * yoyRate(it.indexNow, it.indexPrev), 0)
}

/** Month string 'YYYY-MM' shifted by a number of months (negative = earlier). */
export function shiftMonth(month, delta) {
  const m = /^(\d{4})-(\d{2})$/.exec(month)
  if (!m) throw new Error(`Invalid month: ${month}`)
  const idx = Number(m[1]) * 12 + (Number(m[2]) - 1) + delta
  const y = Math.floor(idx / 12)
  const mo = (idx % 12) + 1
  return `${y}-${String(mo).padStart(2, '0')}`
}
