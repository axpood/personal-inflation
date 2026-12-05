import { meta, official, categories, series, consistency, monthLabel, dateLabel } from '../lib/model.js'
import { formatPercent } from '../lib/calc.js'

const catName = (id) => categories.find((c) => c.id === id).name
const SERIES_URL = (id) => `https://www.insee.fr/fr/statistiques/serie/${id}`

export function Method({ headingRef, onBack }) {
  return (
    <article aria-labelledby="h-method" className="prose">
      <h1 id="h-method" tabIndex="-1" ref={headingRef}>Method</h1>
      <p>Prices do not rise at the same speed for everything. Your own inflation is the average of the price changes in six categories, weighted by <em>your</em> spending instead of the average French household’s.</p>
      <h2>Formulas</h2>
      <ul>
        <li><strong>Price change of a category</strong> r<sub>i</sub> = index<sub>i</sub>(month) ÷ index<sub>i</sub>(same month one year earlier) − 1</li>
        <li><strong>Your share</strong> w<sub>i</sub> = your spending on category i ÷ your total spending</li>
        <li><strong>Contribution</strong> = w<sub>i</sub> × r<sub>i</sub></li>
        <li><strong>Your inflation</strong> = sum of the six contributions</li>
        <li><strong>Gap</strong> = your inflation − official inflation, in percentage points</li>
      </ul>
      <p>Nothing is rounded during the calculation. Results are shown with one decimal, so displayed numbers can differ by 0.1.</p>
      <h2>Data</h2>
      <p>Consumer price index (CPI), all households, France, not seasonally adjusted, base 2025 = 100, eCOICOP v2 nomenclature. This is not the harmonised index (HICP). Reference month: <strong>{monthLabel(meta.referenceMonth)}</strong> compared with <strong>{monthLabel(meta.baseMonth)}</strong>, both final values. Official inflation is the change of the all-items index: {official.indexNow} ÷ {official.indexPrev} − 1 = {formatPercent(official.rate)}.</p>
      <h2>From INSEE series to your six categories</h2>
      <p>Each series below is used once, so all consumption covered by the index is counted exactly once (the weights add up to 10,000 out of 10,000). When a category groups several series, its price change is the average of their changes weighted by the official {meta.weightsYear} INSEE weights: r<sub>category</sub> = Σ (weight<sub>s</sub> ÷ Σ weights) × r<sub>s</sub>.</p>
      <div className="table-wrap" tabIndex="0" role="region" aria-label="Table linking INSEE series to categories (scrollable)">
        <table className="table table--compact">
          <caption className="visually-hidden">Link between INSEE series and categories</caption>
          <thead><tr><th scope="col">COICOP</th><th scope="col">INSEE series</th><th scope="col">Official weight ({meta.weightsYear})</th><th scope="col">App category</th></tr></thead>
          <tbody>
            {series.map((s) => (
              <tr key={s.coicop}><th scope="row">{s.coicop}</th><td>{s.label}</td><td>{(s.weight / 100).toFixed(2)}%</td><td>{catName(s.category)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>Check against the published figure</h2>
      <p>Using the official weights for all six categories, the method rebuilds an overall inflation of {(consistency.rebuiltFromSeries * 100).toFixed(2)}% against {(official.rate * 100).toFixed(2)}% for the published all-items index: a gap of {consistency.gapPoints.toFixed(3)} percentage points. The gap is very small. Likely causes are that INSEE chain-links its indices with weights updated every year, and that published indices and weights are rounded (two decimals; whole units out of 10,000); this explanation was not checked in detail. The numbers were not adjusted. A variant that weights each series by its official weight times its price level a year earlier gives {(consistency.alternativeRebuilt * 100).toFixed(2)}% (gap {consistency.alternativeGapPoints.toFixed(3)} points). The simpler official-weights version is used because it matches the stated method and is easier to follow.</p>
      <button type="button" className="btn btn--ghost" onClick={onBack}>Back</button>
    </article>
  )
}

export function Limitations({ headingRef, onBack }) {
  return (
    <article aria-labelledby="h-lim" className="prose">
      <h1 id="h-lim" tabIndex="-1" ref={headingRef}>Limitations</h1>
      <ul>
        <li>This is an <strong>estimate</strong>. It uses the average price change of six broad categories. Inside a category your own purchases may differ (for example fuel and train tickets are both in Transport).</li>
        <li>Prices are national averages. Regional and individual differences, brand choices and discounts are not captured.</li>
        <li>It compares one month with the same month a year earlier. It is neither a forecast nor an average over the year. Comparing the same month removes most seasonal effects, but not those caused by a shift in timing, such as sales.</li>
        <li>Changes in what you buy, and quality changes, are not modelled.</li>
        <li>Savings, income tax, loan repayments and buying a home are outside the consumer price index. Do not enter them.</li>
        <li>The data is a snapshot downloaded on {dateLabel(meta.downloadDate)} and does not update by itself. Reference month: {monthLabel(meta.referenceMonth)}.</li>
        <li>Rounding to one decimal can create a 0.1 difference between numbers shown together.</li>
        <li>This tool gives general information. It is not financial advice.</li>
      </ul>
      <button type="button" className="btn btn--ghost" onClick={onBack}>Back</button>
    </article>
  )
}

export function Sources({ headingRef, onBack }) {
  return (
    <article aria-labelledby="h-src" className="prose">
      <h1 id="h-src" tabIndex="-1" ref={headingRef}>Sources</h1>
      <p>All data comes from INSEE (the French national statistics institute), via its time-series database (BDM). Values were retrieved on {dateLabel(meta.downloadDate)} (INSEE timestamp: {dateLabel(meta.inseePreparedAt)}). The raw extract is kept in the project (<code>{meta.rawFile}</code>); its SHA-256 fingerprint was checked against the live INSEE answer on the same day.</p>
      <h2>Series used</h2>
      <p>Price index series, “Indice des prix à la consommation - Base 2025 - Ensemble des ménages - France - Nomenclature Coicop”:</p>
      <ul className="src-list">
        <li><a href={SERIES_URL(official.indexId)} target="_blank" rel="noreferrer">All items (00), series {official.indexId}</a></li>
        {series.map((s) => <li key={s.coicop}><a href={SERIES_URL(s.indexId)} target="_blank" rel="noreferrer">{s.coicop} {s.label}, series {s.indexId}</a> (weight series <a href={SERIES_URL(s.weightId)} target="_blank" rel="noreferrer">{s.weightId}</a>)</li>)}
      </ul>
      <h2>Documentation</h2>
      <ul>
        <li><a href="https://www.insee.fr/fr/statistiques/documentation/IPC_Note_methodologique_en_bref_2026.pdf" target="_blank" rel="noreferrer">INSEE, CPI methodology in brief, 2026 (PDF, French)</a></li>
        <li><a href="https://www.insee.fr/fr/statistiques/9131332" target="_blank" rel="noreferrer">INSEE, Informations Rapides, CPI final results for October 2026 (French)</a></li>
      </ul>
      <button type="button" className="btn btn--ghost" onClick={onBack}>Back</button>
    </article>
  )
}
