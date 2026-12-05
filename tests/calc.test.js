import { describe, it, expect } from 'vitest'
import {
  parseAmount, computeShares, computePersonalInflation, gapInPoints, mainDriverIndex,
  formatPercent, formatPoints, MAX_AMOUNT,
} from '../src/lib/calc.js'
import { aggregateRate, aggregateRatePlainWeights, yoyRate, shiftMonth } from '../src/lib/aggregate.js'

// Fictional values below are for tests only.
describe('personal inflation formula', () => {
  it('shares 40/60 with +3 % and +1 % gives 1.8 %', () => {
    const r = computePersonalInflation([40, 60], [0.03, 0.01])
    expect(r.personal).toBeCloseTo(0.018, 12)
  })
  it('shares 50/50 with -2 % and +2 % gives 0 %', () => {
    const r = computePersonalInflation([50, 50], [-0.02, 0.02])
    expect(r.personal).toBeCloseTo(0, 12)
    expect(formatPercent(r.personal)).toBe('0.0%') // never "-0.0"
  })
  it('a single category gives exactly its own change', () => {
    const r = computePersonalInflation([0, 0, 120, 0, 0, 0], [0.01, 0.02, 0.0345, 0.04, 0.05, 0.06])
    expect(r.personal).toBeCloseTo(0.0345, 12)
  })
  it('shares add up to 100 % and contributions add up to the result', () => {
    const amounts = [310.5, 720, 95.2, 140, 230.75, 410]
    const rates = [0.013, 0.019, 0.135, 0.108, 0.023, 0.012]
    const r = computePersonalInflation(amounts, rates)
    expect(r.shares.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
    expect(r.contributions.reduce((a, b) => a + b, 0)).toBeCloseTo(r.personal, 12)
    expect(r.contributions.map((c, i) => c / r.shares[i])).toEqual(rates.map((x) => expect.closeTo(x, 12)))
  })
  it('handles negative price changes and negative contributions', () => {
    const r = computePersonalInflation([100, 100], [-0.05, 0.01])
    expect(r.contributions[0]).toBeLessThan(0)
    expect(r.personal).toBeCloseTo(-0.02, 12)
    expect(mainDriverIndex(r.contributions)).toBe(0) // largest absolute contribution
  })
  it('empty budget gives no result', () => {
    expect(computeShares([0, 0, 0])).toBeNull()
    expect(computePersonalInflation([0, 0, 0, 0, 0, 0], [0.01, 0.01, 0.01, 0.01, 0.01, 0.01])).toBeNull()
  })
  it('refuses invalid inputs and missing rates', () => {
    expect(() => computePersonalInflation([-1, 5], [0.01, 0.01])).toThrow()
    expect(() => computePersonalInflation([1, 5], [0.01, undefined])).toThrow()
    expect(() => computePersonalInflation([1, 5], [0.01, NaN])).toThrow()
    expect(() => computePersonalInflation([1], [0.01, 0.02])).toThrow()
  })
  it('gap is expressed in percentage points', () => {
    expect(gapInPoints(0.05, 0.034)).toBeCloseTo(1.6, 12)
    expect(gapInPoints(0.02, 0.034)).toBeCloseTo(-1.4, 12)
  })
})

describe('amount parsing', () => {
  it('accepts point and comma decimals', () => {
    expect(parseAmount('250.5')).toEqual({ ok: true, value: 250.5 })
    expect(parseAmount('250,5')).toEqual({ ok: true, value: 250.5 })
    expect(parseAmount(' 12 ')).toEqual({ ok: true, value: 12 })
    expect(parseAmount(',5')).toEqual({ ok: true, value: 0.5 })
  })
  it('treats an empty field as zero', () => {
    expect(parseAmount('')).toEqual({ ok: true, value: 0 })
    expect(parseAmount(undefined)).toEqual({ ok: true, value: 0 })
  })
  it('refuses negative values, text and odd formats', () => {
    for (const bad of ['-5', '-0,1', 'abc', '12abc', '1e3', '1,2,3', '1.2.3', 'NaN', 'Infinity', '--', '.', ',']) {
      expect(parseAmount(bad).ok, bad).toBe(false)
    }
  })
  it('refuses a very large amount', () => {
    expect(parseAmount(String(MAX_AMOUNT)).ok).toBe(true)
    expect(parseAmount(String(MAX_AMOUNT + 1)).ok).toBe(false)
    expect(parseAmount('99999999999999999999999').ok).toBe(false)
  })
})

describe('aggregation helpers', () => {
  it('year-on-year change', () => {
    expect(yoyRate(103, 100)).toBeCloseTo(0.03, 12)
    expect(yoyRate(95, 100)).toBeCloseTo(-0.05, 12)
    expect(() => yoyRate(100, 0)).toThrow()
    expect(() => yoyRate(undefined, 100)).toThrow()
  })
  it('plain official weights', () => {
    const items = [{ weight: 40, indexNow: 103, indexPrev: 100 }, { weight: 60, indexNow: 101, indexPrev: 100 }]
    expect(aggregateRatePlainWeights(items)).toBeCloseTo(0.018, 12)
    expect(aggregateRate(items)).toBeCloseTo(0.018, 12) // equal when previous indices are equal
  })
  it('refuses missing data', () => {
    expect(() => aggregateRate([{ weight: 1, indexNow: 100 }])).toThrow(/Missing/)
    expect(() => aggregateRate([])).toThrow()
  })
  it('shifts months', () => {
    expect(shiftMonth('2026-10', -12)).toBe('2025-10')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
  })
})

import { formatEuro } from '../src/lib/calc.js'
describe('euro display', () => {
  it('drops .00 for whole amounts, keeps cents otherwise', () => {
    expect(formatEuro(700)).toBe('€700')
    expect(formatEuro(2250)).toBe('€2,250')
    expect(formatEuro(800.5)).toBe('€800.50')
  })
})

describe('display rounding', () => {
  it('one decimal, with sign options', () => {
    expect(formatPercent(0.03398)).toBe('3.4%')
    expect(formatPercent(0.0345, { sign: true })).toBe('+3.5%')
    expect(formatPoints(-1.449)).toBe('-1.4 pp')
    expect(formatPoints(0)).toBe('0.0 pp')
    expect(formatPoints(0.52, { long: true })).toBe('+0.5 percentage points')
    expect(formatPoints(-1, { long: true })).toBe('-1.0 percentage point')
  })
})

import { parseGuess } from '../src/lib/calc.js'
describe('quiz guess parsing', () => {
  it('accepts signed numbers with comma or point', () => {
    expect(parseGuess('3')).toEqual({ ok: true, value: 3 })
    expect(parseGuess('-0,5 %')).toEqual({ ok: true, value: -0.5 })
    expect(parseGuess('+2.5')).toEqual({ ok: true, value: 2.5 })
  })
  it('refuses text and absurd values', () => {
    for (const bad of ['', 'abc', '1e2', '500', '--1']) expect(parseGuess(bad).ok, bad).toBe(false)
  })
})
