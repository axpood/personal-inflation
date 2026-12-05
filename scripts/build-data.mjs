// Builds src/data/cpi.json from the raw INSEE extract. Fails loudly if anything is missing.
// Usage: npm run build:data [-- path/to/extract.tsv]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { readExtract, canonicalText } from '../src/lib/extract.js'
import { aggregateRate, aggregateRatePlainWeights, shiftMonth, yoyRate } from '../src/lib/aggregate.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const rawPath = resolve(root, process.argv[2] ?? 'data/raw/insee_bdm_extract_2026-12-05.tsv')
const mapPath = resolve(root, 'data/series-map.json')
const outPath = process.env.PIC_OUT ? resolve(process.env.PIC_OUT) : resolve(root, 'src/data/cpi.json')

function fail(msg) {
  console.error(`\nDATA BUILD FAILED: ${msg}\n`)
  process.exit(1)
}

const map = JSON.parse(readFileSync(mapPath, 'utf8'))

// ---- Parse the raw file (TSV or SDMX XML) ----
let extract
try {
  extract = readExtract(readFileSync(rawPath, 'utf8'), rawPath.endsWith('.xml') ? 'xml' : 'tsv')
} catch (e) {
  fail(e.message)
}
const prepared = extract.prepared
if (!prepared) fail('The extract has no preparation timestamp.')
const fingerprint = createHash('sha256').update(canonicalText(extract.rows)).digest('hex')

/** @type {Map<string, Map<string, {value:number, qual:string, lastUpdate:string}>>} */
const data = new Map()
for (const row of extract.rows) {
  const [idbank, freq, period, value, status, qual, lastUpdate] = row
  const v = Number(value)
  if (!idbank || !period || value === null || value === '' || !Number.isFinite(v)) fail(`Bad observation: ${row.join(' ')}`)
  if (!data.has(idbank)) data.set(idbank, new Map())
  if (data.get(idbank).has(period)) fail(`Duplicate observation ${idbank} ${period}`)
  data.get(idbank).set(period, { value: v, freq, status, qual, lastUpdate })
}

const need = (id, period) => {
  const o = data.get(id)?.get(period)
  if (!o) fail(`Missing observation: series ${id}, period ${period}`)
  return o
}

// ---- Weights (annual, 2026) ----
const WEIGHT_YEAR = '2026'
const weightOf = (id) => need(id, WEIGHT_YEAR).value
if (weightOf(map.overallSeries.weightId) !== 10000) fail('Overall weight must be 10000')

// ---- Mapping checks: each series assigned exactly once, categories valid ----
const catIds = new Set(map.categories.map((c) => c.id))
const seenCoicop = new Set()
for (const s of map.series) {
  if (!catIds.has(s.category)) fail(`Unknown category ${s.category} for ${s.coicop}`)
  if (seenCoicop.has(s.coicop)) fail(`COICOP ${s.coicop} assigned twice`)
  seenCoicop.add(s.coicop)
}
for (const c of map.categories) {
  if (!map.series.some((s) => s.category === c.id)) fail(`Category ${c.id} has no series`)
}
const leafWeightSum = map.series.reduce((s, x) => s + weightOf(x.weightId), 0)
if (leafWeightSum !== 10000) fail(`Mapped weights add up to ${leafWeightSum}, expected 10000 (some consumption is missing or counted twice).`)
const d4 = map.checks.division04
const d4sum = d4.mustEqualSumOf.reduce((s, c) => s + weightOf(map.series.find((x) => x.coicop === c).weightId), 0)
if (weightOf(d4.weightId) !== d4sum) fail(`Division 04 weight ${weightOf(d4.weightId)} != sum of its sub-items ${d4sum} (a sub-item is missing).`)

// ---- Reference month: latest month with a final value (DEF) for every series ----
const indexIds = [map.overallSeries.indexId, ...map.series.map((s) => s.indexId)]
const monthSets = indexIds.map((id) => {
  const m = data.get(id)
  if (!m) fail(`Series ${id} missing from the extract`)
  return new Set([...m.entries()].filter(([, o]) => o.freq === 'M' && o.qual === 'DEF').map(([p]) => p))
})
const common = [...monthSets[0]].filter((p) => monthSets.every((s) => s.has(p))).sort()
if (common.length === 0) fail('No month is final (DEF) for every series.')
const month = common[common.length - 1]
const baseMonth = shiftMonth(month, -12)
if (!common.includes(baseMonth)) fail(`The same month one year earlier (${baseMonth}) is missing or not final.`)

// ---- Build ----
const seriesOut = map.series.map((s) => {
  const now = need(s.indexId, month).value
  const prev = need(s.indexId, baseMonth).value
  return {
    coicop: s.coicop, label: s.label, category: s.category, indexId: s.indexId, weightId: s.weightId,
    weight: weightOf(s.weightId), indexNow: now, indexPrev: prev, rate: yoyRate(now, prev),
  }
})

const categories = map.categories.map((c) => {
  const items = seriesOut.filter((s) => s.category === c.id)
  return {
    id: c.id, name: c.name, color: c.color,
    officialWeight: items.reduce((s, x) => s + x.weight, 0) / 100, // percent of the CPI basket
    rate: aggregateRatePlainWeights(items), // official weights, see docs/METHOD.md
    coicop: items.map((x) => x.coicop),
  }
})

const oNow = need(map.overallSeries.indexId, month).value
const oPrev = need(map.overallSeries.indexId, baseMonth).value
const official = { rate: yoyRate(oNow, oPrev), indexNow: oNow, indexPrev: oPrev, indexId: map.overallSeries.indexId }

// Consistency check (reported, never used to adjust numbers): our aggregation vs the published overall index
const rebuilt = aggregateRatePlainWeights(seriesOut) // formula used by the app
const rebuiltAlt = aggregateRate(seriesOut) // alternative (weights x previous price level), reported only

const out = {
  meta: {
    source: 'INSEE, Consumer price index (CPI), all households, France, not seasonally adjusted',
    base: '2025 = 100', nomenclature: 'eCOICOP v2 (divisions and groups)', weightsYear: Number(WEIGHT_YEAR),
    referenceMonth: month, baseMonth, quality: 'DEF (final)',
    inseePreparedAt: prepared, rawFile: rawPath.replace(root + '/', ''), rawSha256: fingerprint,
    downloadDate: (rawPath.match(/(\d{4}-\d{2}-\d{2})/) ?? [])[1] ?? null,
    generatedBy: 'scripts/build-data.mjs',
  },
  official,
  categories,
  series: seriesOut,
  consistency: {
    rebuiltFromSeries: rebuilt,
    gapPoints: (rebuilt - official.rate) * 100,
    alternativeRebuilt: rebuiltAlt,
    alternativeGapPoints: (rebuiltAlt - official.rate) * 100,
  },
}

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n')
console.log(`OK  reference month ${month} vs ${baseMonth}; official inflation ${(official.rate * 100).toFixed(3)} %`)
console.log(`    rebuilt from 16 series: ${(rebuilt * 100).toFixed(3)} % (gap ${out.consistency.gapPoints.toFixed(3)} pp); alternative ${(rebuiltAlt * 100).toFixed(3)} %`)
for (const c of categories) console.log(`    ${c.name.padEnd(36)} weight ${c.officialWeight.toFixed(2).padStart(6)} %  yoy ${(c.rate * 100).toFixed(2).padStart(6)} %`)
console.log(`    extract fingerprint (SHA-256 of sorted observations): ${fingerprint}`)
console.log(`    written: ${outPath.replace(root + '/', '')}`)
