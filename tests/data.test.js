import { describe, it, expect } from 'vitest'
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import cpi from '../src/data/cpi.json'
import map from '../data/series-map.json'
import { computePersonalInflation } from '../src/lib/calc.js'

describe('generated CPI data', () => {
  it('uses the final month and the same month one year earlier', () => {
    expect(cpi.meta.referenceMonth).toBe('2026-10')
    expect(cpi.meta.baseMonth).toBe('2025-10')
    expect(cpi.meta.base).toMatch(/2025/)
  })
  it('has six categories with a finite rate and a distinct colour', () => {
    expect(cpi.categories).toHaveLength(6)
    for (const c of cpi.categories) expect(Number.isFinite(c.rate)).toBe(true)
    expect(new Set(cpi.categories.map((c) => c.color)).size).toBe(6)
  })
  it('assigns all consumption once: category weights add up to 100 %', () => {
    expect(cpi.categories.reduce((s, c) => s + c.officialWeight, 0)).toBeCloseTo(100, 9)
    const all = cpi.series.map((s) => s.coicop)
    expect(new Set(all).size).toBe(all.length)
  })
  it('official inflation equals index ratio of the overall series', () => {
    expect(cpi.official.rate).toBeCloseTo(cpi.official.indexNow / cpi.official.indexPrev - 1, 12)
  })
  it('INSEE published +3.4 % for October 2026 (final results, 13 Nov 2026)', () => {
    expect(Math.round(cpi.official.rate * 1000) / 10).toBe(3.4)
  })
  it('official weights give the published inflation: gap measured, not adjusted', () => {
    // Personal inflation with the official weights = rebuilt overall inflation.
    const amounts = cpi.categories.map((c) => c.officialWeight)
    const r = computePersonalInflation(amounts, cpi.categories.map((c) => c.rate))
    const gapPoints = (r.personal - cpi.official.rate) * 100
    console.log(`Official-weights check: rebuilt ${(r.personal * 100).toFixed(3)} % vs published index ${(cpi.official.rate * 100).toFixed(3)} % -> gap ${gapPoints.toFixed(3)} pp`)
    expect(r.personal).toBeCloseTo(cpi.consistency.rebuiltFromSeries, 12)
    expect(Math.abs(gapPoints)).toBeLessThan(0.1) // below the display precision (0.1 point)
  })
  it('metadata points to the kept raw file (never a temporary path)', () => {
    expect(cpi.meta.rawFile).toBe('data/raw/insee_bdm_extract_2026-12-05.tsv')
    expect(cpi.meta.downloadDate).toBe('2026-12-05')
  })
  it('every series of the mapping is present in the JSON', () => {
    expect(cpi.series.map((s) => s.coicop).sort()).toEqual(map.series.map((s) => s.coicop).sort())
  })
})

describe('build script fails clearly when data is missing', () => {
  const run = (content) => {
    const dir = mkdtempSync(join(tmpdir(), 'pic-'))
    const f = join(dir, 'extract-2026-12-05.tsv')
    writeFileSync(f, content)
    return spawnSync('node', ['scripts/build-data.mjs', f], { encoding: 'utf8', env: { ...process.env, PIC_OUT: join(dir, 'cpi.json') } })
  }
  const raw = readFileSync('data/raw/insee_bdm_extract_2026-12-05.tsv', 'utf8')
  it('missing observation -> non-zero exit and explicit message', () => {
    const broken = raw.split('\n').filter((l) => !l.startsWith('011817099\tM\t2025-10\t')).join('\n')
    const r = run(broken)
    expect(r.status).not.toBe(0)
    expect(r.stderr).toMatch(/DATA BUILD FAILED/)
  })
  it('missing weight -> failure', () => {
    const broken = raw.split('\n').filter((l) => !l.startsWith('011815804\tA\t')).join('\n')
    const r = run(broken)
    expect(r.status).not.toBe(0)
    expect(r.stderr).toMatch(/Missing observation/)
  })
  it('non-final month is not used as reference', () => {
    const edited = raw.split('\n').map((l) => (l.startsWith('011814630\tM\t2026-10\t') ? l.replace('\tDEF\t', '\tPROV\t') : l)).join('\n')
    const r = run(edited)
    // Falls back to 2026-09, whose year-earlier month (2025-09) is not in the extract: refuses to continue.
    expect(r.status).not.toBe(0)
    expect(r.stderr).toMatch(/2025-09.*missing or not final/)
  })
  it('the real file builds without error', () => {
    const r = run(raw)
    expect(r.status).toBe(0)
  })
})

import { readExtract, canonicalText } from '../src/lib/extract.js'
import { createHash } from 'node:crypto'

// SHA-256 of the sorted observations computed in a browser from the live INSEE answer on 2026-12-05.
const LIVE_INSEE_FINGERPRINT = '5a62aeb380e6db4b12e54cbf05d17ffd384232ec16b26523a92a697b5fc71802'

describe('raw extract integrity', () => {
  const raw = readFileSync('data/raw/insee_bdm_extract_2026-12-05.tsv', 'utf8')
  const { rows } = readExtract(raw, 'tsv')
  it('matches the fingerprint of the live INSEE answer (no transcription error)', () => {
    expect(rows).toHaveLength(252)
    expect(createHash('sha256').update(canonicalText(rows)).digest('hex')).toBe(LIVE_INSEE_FINGERPRINT)
    expect(cpi.meta.rawSha256).toBe(LIVE_INSEE_FINGERPRINT)
  })
  it('reads the SDMX XML format into exactly the same observations', () => {
    // Rebuild an XML answer in INSEE's structure from the TSV, then read it back.
    const bySeries = new Map()
    for (const r of rows) { if (!bySeries.has(r[0])) bySeries.set(r[0], []); bySeries.get(r[0]).push(r) }
    const xml = `<?xml version="1.0" encoding="UTF-8"?><message:StructureSpecificData><message:Header><message:Prepared>2026-12-05T21:25:33</message:Prepared></message:Header><message:DataSet>`
      + [...bySeries].map(([id, rs]) => `<Series IDBANK="${id}" FREQ="${rs[0][1]}" TITLE_FR="x" LAST_UPDATE="${rs[0][6]}" REF_AREA="FE">`
        + rs.map((r) => `<Obs TIME_PERIOD="${r[2]}" OBS_VALUE="${r[3]}" OBS_STATUS="${r[4]}" OBS_QUAL="${r[5]}" OBS_TYPE="A"/>`).join('') + '</Series>').join('')
      + '</message:DataSet></message:StructureSpecificData>'
    const fromXml = readExtract(xml, 'xml')
    expect(fromXml.prepared).toBe('2026-12-05T21:25:33')
    expect(canonicalText(fromXml.rows)).toBe(canonicalText(rows))
    const dir = mkdtempSync(join(tmpdir(), 'pic-xml-'))
    writeFileSync(join(dir, 'answer.xml'), xml)
    const r = spawnSync('node', ['scripts/build-data.mjs', join(dir, 'answer.xml')], { encoding: 'utf8', env: { ...process.env, PIC_OUT: join(dir, 'cpi.json') } })
    expect(r.status, r.stderr).toBe(0)
    expect(r.stdout).toContain(LIVE_INSEE_FINGERPRINT)
  })
})
