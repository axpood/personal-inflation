import { official, meta, monthLabel } from '../lib/model.js'
import { formatPercent, formatPoints, gapInPoints } from '../lib/calc.js'
import { Icon } from './Icons.jsx'

/** Direction of the gap as displayed (after rounding to one decimal), so words and figures always agree. */
export function gapDirection(gapPts) {
  const r = Number(gapPts.toFixed(1))
  return r > 0 ? 'higher' : r < 0 ? 'lower' : 'same'
}

export function interpretation(gapPts) {
  const dir = gapDirection(gapPts)
  if (dir === 'same') return 'Your estimated inflation is about the same as the official rate.'
  return `Your estimated inflation is ${formatPoints(Math.abs(gapPts), { long: true }).replace('+', '')} ${dir} than the official rate. The difference comes from how your spending is split between the categories.`
}

function GuessLine({ guess, personal }) {
  const diff = (personal - guess) * 100
  const same = Number(diff.toFixed(1)) === 0
  return (
    <p className="result__guess" data-testid="guess-line">
      You guessed <strong>{formatPercent(guess)}</strong>.{' '}
      {same ? 'The estimate matches your guess (to one decimal).' : `The estimate is ${formatPoints(Math.abs(diff), { long: true }).replace('+', '')} ${diff > 0 ? 'above' : 'below'} your guess.`}
    </p>
  )
}

export default function StepResult({ result, guess, onBack, onNext, headingRef }) {
  const gap = gapInPoints(result.personal, official.rate)
  const dir = gapDirection(gap)
  return (
    <section aria-labelledby="h-result">
      <h1 id="h-result" tabIndex="-1" ref={headingRef}>My inflation</h1>
      <div className="card result">
        <p className="result__label">My estimated inflation over 12 months</p>
        <p className="result__big" data-testid="personal">{formatPercent(result.personal)}</p>
        <p className="result__period">{monthLabel(meta.referenceMonth)} compared with {monthLabel(meta.baseMonth)}</p>
        <dl className="result__facts">
          <div className="fact">
            <dt>Official inflation in France</dt>
            <dd data-testid="official">{formatPercent(official.rate)}</dd>
          </div>
          <div className={`fact fact--gap fact--${dir}`}>
            <dt>Gap (mine minus official)</dt>
            <dd><span className="fact__icon"><Icon name={dir === 'higher' ? 'up' : dir === 'lower' ? 'down' : 'equal'} size={22} /></span><span data-testid="gap">{formatPoints(gap)}</span></dd>
            <dd className="fact__words">{dir === 'same' ? 'about the same' : `${dir} than official`}</dd>
          </div>
        </dl>
        <p className="result__interp">{interpretation(gap)}</p>
        {guess !== null && <GuessLine guess={guess} personal={result.personal} />}
      </div>
      <p className="muted small-print"><Icon name="info" size={18} /> Final INSEE figures. Results are shown with one decimal: because of rounding, numbers shown together can differ by 0.1. “pp” means percentage points.</p>
      <div className="actions actions--row">
        <button type="button" className="btn btn--ghost" onClick={onBack}>Back</button>
        <button type="button" className="btn btn--primary" onClick={onNext}>See what drives it</button>
      </div>
    </section>
  )
}
