// Reading the raw INSEE extract. Two accepted formats:
//  - the SDMX XML answer of https://bdm.insee.fr/series/sdmx/data/SERIES_BDM/... saved as-is (.xml)
//  - the flattened tab-separated file kept in data/raw (.tsv), one observation per line
// Both give the same list of observations. No dependency: the XML is regular enough for a strict regex reader.

export const FIELDS = ['idbank', 'freq', 'period', 'value', 'obs_status', 'obs_qual', 'series_last_update']

/** @returns {{prepared: string|null, rows: string[][]}} rows in FIELDS order, values kept as text */
export function readExtract(text, kind) {
  return kind === 'xml' ? readXml(text) : readTsv(text)
}

function readTsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '')
  if (!lines[0]?.startsWith('#prepared\t')) throw new Error('First line must be "#prepared<TAB>timestamp".')
  if (lines[1] !== FIELDS.join('\t')) throw new Error(`Unexpected header: ${lines[1]}`)
  return { prepared: lines[0].split('\t')[1], rows: lines.slice(2).map((l) => l.split('\t')) }
}

const attr = (tag, name) => (new RegExp(`\\s${name}="([^"]*)"`).exec(tag) ?? [])[1] ?? null

function readXml(text) {
  if (!text.includes('StructureSpecificData')) throw new Error('Not an INSEE SDMX data answer.')
  const prepared = (/<message:Prepared>([^<]+)<\/message:Prepared>/.exec(text) ?? [])[1] ?? null
  const rows = []
  const seriesRe = /<Series\s[^>]*>[\s\S]*?<\/Series>/g
  for (const block of text.match(seriesRe) ?? []) {
    const head = /<Series\s[^>]*>/.exec(block)[0]
    for (const obs of block.match(/<Obs\s[^>]*\/>/g) ?? []) {
      rows.push([attr(head, 'IDBANK'), attr(head, 'FREQ'), attr(obs, 'TIME_PERIOD'), attr(obs, 'OBS_VALUE'),
        attr(obs, 'OBS_STATUS'), attr(obs, 'OBS_QUAL'), attr(head, 'LAST_UPDATE')])
    }
  }
  return { prepared, rows }
}

/** Canonical text of the observations (sorted lines + final newline), used for the SHA-256 fingerprint. */
export function canonicalText(rows) {
  return rows.map((r) => r.join('\t')).sort().join('\n') + '\n'
}
