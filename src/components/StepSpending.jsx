import { useId } from 'react'
import { categories, CATEGORY_HELP } from '../lib/model.js'
import { formatEuro, formatPercent } from '../lib/calc.js'
import { PROFILES } from '../data/profiles.js'
import { Icon } from './Icons.jsx'

const SLIDER_MAX = 2000

function SpendingCard({ category, text, parsed, share, onChange }) {
  const id = useId()
  const sliderValue = parsed.ok ? Math.min(parsed.value, SLIDER_MAX) : 0
  return (
    <li className="card spend-card" style={{ '--cat': category.color }}>
      <div className="spend-card__head">
        <span className="spend-card__icon"><Icon name={category.id} /></span>
        <div className="spend-card__titles">
          <h3 className="spend-card__title">{category.name}</h3>
          <p id={`${id}-help`} className="muted">{CATEGORY_HELP[category.id]}</p>
        </div>
      </div>
      <label htmlFor={`${id}-amount`} className="field-label">Monthly amount in euros</label>
      {!parsed.ok && <p id={`${id}-err`} className="error error--above" role="alert">{parsed.error}</p>}
      <div className="amount">
        <span className="amount__unit" aria-hidden="true">€</span>
        <input
          id={`${id}-amount`} type="text" inputMode="decimal" autoComplete="off" value={text}
          placeholder="0" aria-describedby={`${id}-help${parsed.ok ? '' : ` ${id}-err`}`} aria-invalid={parsed.ok ? undefined : 'true'}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      <label htmlFor={`${id}-slider`} className="visually-hidden">{`${category.name}: slider from 0 to ${SLIDER_MAX} euros`}</label>
      <input
        id={`${id}-slider`} className="slider" type="range" min="0" max={SLIDER_MAX} step="5" value={sliderValue}
        aria-valuetext={`${sliderValue} euros`} onChange={(e) => onChange(String(e.target.value))}
      />
      <div className="slider__scale" aria-hidden="true"><span>€0</span><span>€{SLIDER_MAX}+</span></div>
      <p className="spend-card__share">{share === null ? '\u00a0' : <><strong>{formatPercent(share)}</strong> of your total</>}</p>
    </li>
  )
}

export default function StepSpending({ texts, parsed, total, exampleName, onChange, onExample, onNext, headingRef }) {
  const hasError = parsed.some((p) => !p.ok)
  const canContinue = !hasError && total > 0
  const hint = canContinue ? '' : hasError ? 'Correct the amounts that show an error message to continue.' : 'Enter at least one amount to continue.'
  const shareOf = (i) => (!hasError && total > 0 ? parsed[i].value / total : null)
  const totalText = hasError ? 'Check the amounts' : formatEuro(total)

  return (
    <section aria-labelledby="h-spend" className="step-spending">
      <h1 id="h-spend" tabIndex="-1" ref={headingRef}>My spending</h1>
      <p className="lead">Enter what you spend in a typical month in each category. Type an amount or use the slider: both stay in sync.</p>
      <p className="notice"><strong>Do not include</strong> savings, income tax, loan repayments or the purchase of a home. They are not part of the consumer price index.</p>

      <div className="examples">
        <p className="examples__title"><span className="badge">Fictional examples</span> Not sure where to start? Load a made-up budget and adjust it:</p>
        <div className="examples__buttons">
          {PROFILES.map((p) => (
            <button key={p.id} type="button" className="btn btn--ghost btn--small" onClick={() => onExample(p)}
              aria-pressed={exampleName === p.name}>{p.name}<span className="visually-hidden"> (fictional example)</span></button>
          ))}
        </div>
        <p className="muted examples__status" role="status">{exampleName ? `Fictional example “${exampleName}” loaded. Replace it with your own amounts.` : ''}</p>
      </div>

      <div className="spend-layout">
        <ul className="cards">
          {categories.map((c, i) => <SpendingCard key={c.id} category={c} text={texts[i]} parsed={parsed[i]} share={shareOf(i)} onChange={(v) => onChange(i, v)} />)}
        </ul>

        <aside className="card summary" aria-labelledby="h-split">
          <h2 id="h-split">Your monthly total</h2>
          <p className="summary__total">{totalText}</p>
          {!hasError && total > 0 ? (
            <ul className="split">
              {categories.map((c, i) => {
                const share = parsed[i].value / total
                return (
                  <li key={c.id} style={{ '--cat': c.color }}>
                    <span className="split__name"><span className="swatch" aria-hidden="true" />{c.name}</span>
                    <span className="split__pct">{formatPercent(share)}</span>
                    <span className="split__bar" aria-hidden="true"><span style={{ width: `${share * 100}%` }} /></span>
                  </li>
                )
              })}
            </ul>
          ) : (!hasError && <p className="muted">Enter at least one amount above zero to see how your spending is split.</p>)}
          <div className="summary__action">
            <button type="button" className="btn btn--primary btn--block" onClick={onNext} disabled={!canContinue} aria-describedby="next-hint">Calculate my inflation</button>
            <p id="next-hint" className="muted">{hint}</p>
          </div>
        </aside>
      </div>

      {/* Small screens: total and button stay visible at the bottom while scrolling through the cards. */}
      <div className="totalbar">
        <div className="wrap totalbar__inner">
          <p className="totalbar__total" aria-live="polite"><span className="totalbar__label">Total per month</span> <strong>{totalText}</strong></p>
          <button type="button" className="btn btn--primary" onClick={onNext} disabled={!canContinue} aria-describedby="next-hint-bar">Calculate</button>
          <span id="next-hint-bar" className="visually-hidden">{hint}</span>
        </div>
      </div>
    </section>
  )
}
