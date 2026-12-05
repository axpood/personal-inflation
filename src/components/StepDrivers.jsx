import { useState, useId } from 'react'
import { categories, rates } from '../lib/model.js'
import { computePersonalInflation, formatPercent, formatPoints, formatEuro, gapInPoints, mainDriverIndex, parseAmount } from '../lib/calc.js'
import { official } from '../lib/model.js'

function BarChart({ contributions }) {
  const pts = contributions.map((c) => c * 100)
  const min = Math.min(0, ...pts)
  const max = Math.max(0, ...pts)
  const span = max - min || 1
  const zero = (-min / span) * 100
  return (
    <div className="chart" role="img" aria-label="Bar chart of each category's contribution to your inflation, in percentage points. The table below gives the same figures.">
      {categories.map((c, i) => {
        const v = pts[i]
        const w = (Math.abs(v) / span) * 100
        const left = v >= 0 ? zero : zero - w
        return (
          <div className="chart__row" key={c.id} style={{ '--cat': c.color }}>
            <span className="chart__name">{c.name}</span>
            <span className="chart__track">
              <span className="chart__zero" style={{ left: `${zero}%` }} />
              <span className="chart__bar" style={{ left: `${left}%`, width: `${w}%` }} />
            </span>
            <span className="chart__value">{formatPoints(v)}</span>
          </div>
        )
      })}
    </div>
  )
}

function WhatIf({ amounts, result }) {
  const id = useId()
  const [idx, setIdx] = useState(0)
  const [text, setText] = useState(null) // null = unchanged
  const current = amounts[idx]
  const shown = text ?? String(current)
  const parsed = parseAmount(shown)
  let after = null
  if (parsed.ok) {
    const next = amounts.map((a, i) => (i === idx ? parsed.value : a))
    after = computePersonalInflation(next, rates)
  }
  return (
    <section className="card whatif" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>What if?</h2>
      <p className="muted">Change one monthly amount and compare before and after. This only changes the amount: it does not simulate changes in your behaviour or in prices.</p>
      <div className="whatif__controls">
        <div>
          <label htmlFor={`${id}-cat`} className="field-label">Category</label>
          <select id={`${id}-cat`} value={idx} onChange={(e) => { setIdx(Number(e.target.value)); setText(null) }}>
            {categories.map((c, i) => <option key={c.id} value={i}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-amt`} className="field-label">New monthly amount in euros</label>
          <div className="amount"><span className="amount__unit" aria-hidden="true">€</span>
            <input id={`${id}-amt`} type="text" inputMode="decimal" autoComplete="off" value={shown} onChange={(e) => setText(e.target.value)}
              aria-invalid={parsed.ok ? undefined : 'true'} aria-describedby={parsed.ok ? undefined : `${id}-err`} />
          </div>
        </div>
      </div>
      {!parsed.ok && <p id={`${id}-err`} className="error" role="alert">{parsed.error}</p>}
      {parsed.ok && !after && <p className="muted">With a total of zero there is no result.</p>}
      {after && (
        <table className="table">
          <caption className="visually-hidden">Before and after the change</caption>
          <thead><tr><th scope="col">&nbsp;</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
          <tbody>
            <tr><th scope="row">{categories[idx].name} (per month)</th><td>{formatEuro(current)}</td><td>{formatEuro(parsed.value)}</td></tr>
            <tr><th scope="row">My inflation</th><td>{formatPercent(result.personal)}</td><td data-testid="whatif-after">{formatPercent(after.personal)}</td></tr>
            <tr><th scope="row">Gap with official</th><td>{formatPoints(gapInPoints(result.personal, official.rate))}</td><td>{formatPoints(gapInPoints(after.personal, official.rate))}</td></tr>
          </tbody>
        </table>
      )}
    </section>
  )
}

export default function StepDrivers({ amounts, result, onBack, headingRef }) {
  const top = mainDriverIndex(result.contributions)
  const c = categories[top]
  const contrib = result.contributions[top] * 100
  const sentence = `${c.name} is the main driver of your inflation. It makes up ${formatPercent(result.shares[top])} of your spending and its prices changed by ${formatPercent(rates[top], { sign: true })} over 12 months, so it ${contrib >= 0 ? 'adds' : 'takes away'} ${Math.abs(contrib).toFixed(1)} percentage points ${contrib >= 0 ? 'to' : 'from'} your inflation.`
  return (
    <section aria-labelledby="h-drivers">
      <h1 id="h-drivers" tabIndex="-1" ref={headingRef}>What drives it</h1>
      <p className="lead" data-testid="driver-sentence">{sentence}</p>
      <div className="card">
        <h2>Contribution of each category</h2>
        <p className="muted">Contribution = share of your spending × price change. The six contributions add up to your inflation. A bar to the left (negative) means falling prices pulled your inflation down.</p>
        <BarChart contributions={result.contributions} />
        <p className="chart__legend muted"><span className="chart__legend-zero" aria-hidden="true" /> The vertical line marks zero. Values in percentage points (pp).</p>
      </div>
      <div className="card">
        <table className="table">
          <caption>The same figures as a table (share of my spending, price change over 12 months, contribution in percentage points)</caption>
          <thead><tr>
            <th scope="col">Category</th><th scope="col">My share</th><th scope="col">Price change</th><th scope="col">Contribution</th>
          </tr></thead>
          <tbody>
            {categories.map((cat, i) => (
              <tr key={cat.id}>
                <th scope="row"><span className="swatch" style={{ '--cat': cat.color }} aria-hidden="true" />{cat.name}</th>
                <td>{formatPercent(result.shares[i])}</td>
                <td>{formatPercent(rates[i], { sign: true })}</td>
                <td>{formatPoints(result.contributions[i] * 100)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><th scope="row">Total</th><td>100.0%</td><td></td><td>{formatPoints(result.personal * 100)}</td></tr></tfoot>
        </table>
        <p className="muted">Rounded to one decimal, so the displayed rows can differ from the total by 0.1.</p>
      </div>
      <WhatIf amounts={amounts} result={result} />
      <div className="actions actions--row"><button type="button" className="btn btn--ghost" onClick={onBack}>Back</button></div>
    </section>
  )
}
