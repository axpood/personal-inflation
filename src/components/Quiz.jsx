import { useState } from 'react'
import { parseGuess } from '../lib/calc.js'

/** Optional quiz shown before the result. "Skip" always available. */
export default function Quiz({ initial, onSubmit, onSkip, onBack, headingRef }) {
  const [text, setText] = useState(initial ?? '')
  const [error, setError] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const g = parseGuess(text)
    if (!g.ok) return setError(g.error)
    onSubmit(g.value / 100)
  }
  return (
    <section aria-labelledby="h-quiz">
      <h1 id="h-quiz" tabIndex="-1" ref={headingRef}>Guess your inflation</h1>
      <p className="lead">Optional: before seeing the result, what do you think your price rise over the last 12 months was, in percent?</p>
      <form onSubmit={submit} className="card quiz" noValidate>
        <label htmlFor="guess" className="field-label">My guess (%)</label>
        <div className="amount">
          <input id="guess" type="text" inputMode="decimal" autoComplete="off" value={text} placeholder="e.g. 3.5"
            aria-describedby={error ? 'guess-err' : undefined} aria-invalid={error ? 'true' : undefined}
            onChange={(e) => { setText(e.target.value); setError('') }} />
          <span className="amount__unit amount__unit--end" aria-hidden="true">%</span>
        </div>
        {error && <p id="guess-err" className="error" role="alert">{error}</p>}
        <div className="actions actions--row">
          <button type="submit" className="btn btn--primary">Show my result</button>
          <button type="button" className="btn btn--ghost" onClick={onSkip}>Skip</button>
          <button type="button" className="btn btn--link" onClick={onBack}>Back</button>
        </div>
      </form>
    </section>
  )
}
