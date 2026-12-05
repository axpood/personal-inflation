import { useEffect, useMemo, useRef, useState } from 'react'
import { categories, rates, meta, official, monthLabel } from './lib/model.js'
import { parseAmount, computePersonalInflation, formatPercent } from './lib/calc.js'
import Progress from './components/Progress.jsx'
import StepSpending from './components/StepSpending.jsx'
import Quiz from './components/Quiz.jsx'
import StepResult from './components/StepResult.jsx'
import StepDrivers from './components/StepDrivers.jsx'
import { Method, Limitations, Sources } from './components/InfoPages.jsx'

const EMPTY = categories.map(() => '')
const STEP_OF = { spending: 1, quiz: 2, result: 2, drivers: 3 }
const TITLES = {
  home: '', spending: 'My spending', quiz: 'Guess your inflation', result: 'My inflation', drivers: 'What drives it',
  method: 'Method', limitations: 'Limitations', sources: 'Sources',
}
const INFO = ['method', 'limitations', 'sources']

function HomeMotif() {
  // Decorative: six bars in the category colours, echoing the chart used later. Hidden from assistive technology.
  const h = [46, 64, 92, 78, 56, 70]
  return (
    <svg className="home__motif" viewBox="0 0 240 140" aria-hidden="true" focusable="false">
      <line x1="8" y1="128" x2="232" y2="128" stroke="currentColor" strokeWidth="2" opacity="0.35" />
      {categories.map((c, i) => <rect key={c.id} x={14 + i * 37} y={128 - h[i]} width="26" height={h[i]} rx="4" fill={c.color} />)}
    </svg>
  )
}

export default function App() {
  const [view, setView] = useState('home')
  const [back, setBack] = useState('home') // where the info pages return to
  const [texts, setTexts] = useState(EMPTY)
  const [exampleName, setExampleName] = useState(null)
  const [guess, setGuess] = useState(null)
  const headingRef = useRef(null)

  const { parsed, amounts, total, result } = useMemo(() => {
    const parsed = texts.map(parseAmount)
    const amounts = parsed.map((p) => (p.ok ? p.value : 0))
    const total = amounts.reduce((a, b) => a + b, 0)
    const result = parsed.every((p) => p.ok) ? computePersonalInflation(amounts, rates) : null
    return { parsed, amounts, total, result }
  }, [texts])

  // On every screen change: page title, scroll to top, focus on the heading (keyboard and screen-reader users).
  useEffect(() => {
    document.title = TITLES[view] ? `${TITLES[view]} · Personal Inflation Calculator` : 'Personal Inflation Calculator'
    window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
  }, [view])

  const go = (v) => setView(v)
  const openInfo = (v) => { if (!INFO.includes(view)) setBack(view); setView(v) }
  const reset = () => { setTexts(EMPTY); setExampleName(null); setGuess(null); setBack('home'); setView('home') }
  const setAmount = (i, v) => { setTexts((t) => t.map((x, j) => (j === i ? v : x))); setExampleName(null) }
  const applyExample = (p) => { setTexts(p.amounts.map(String)); setExampleName(p.name) }
  const goStep = (n) => go(n === 1 ? 'spending' : n === 2 ? 'result' : 'drivers')

  let body
  if (view === 'home') {
    body = (
      <section className="home" aria-labelledby="h-home">
        <div className="home__text">
          <h1 id="h-home" tabIndex="-1" ref={headingRef}>Personal Inflation Calculator</h1>
          <p className="lead">Enter what you spend each month and see how your own price rise over 12 months compares with official inflation in France.</p>
          <button type="button" className="btn btn--primary btn--large" onClick={() => go('spending')}>Start</button>
          <ul className="home__facts">
            <li>Official inflation, {monthLabel(meta.referenceMonth)}: <strong>{formatPercent(official.rate)}</strong> (INSEE)</li>
            <li>No account, no cookies: nothing you type leaves your device.</li>
          </ul>
        </div>
        <HomeMotif />
      </section>
    )
  } else if (view === 'spending') {
    body = <StepSpending texts={texts} parsed={parsed} total={total} exampleName={exampleName} onChange={setAmount} onExample={applyExample} headingRef={headingRef}
      onNext={() => go('quiz')} />
  } else if (view === 'quiz' && result) {
    body = <Quiz initial={guess !== null ? String(Math.round(guess * 1000) / 10) : ''} headingRef={headingRef} onBack={() => go('spending')}
      onSkip={() => { setGuess(null); go('result') }} onSubmit={(g) => { setGuess(g); go('result') }} />
  } else if (view === 'result' && result) {
    body = <StepResult result={result} guess={guess} headingRef={headingRef} onBack={() => go('spending')} onNext={() => go('drivers')} />
  } else if (view === 'drivers' && result) {
    body = <StepDrivers amounts={amounts} result={result} headingRef={headingRef} onBack={() => go('result')} />
  } else if (view === 'method') body = <Method headingRef={headingRef} onBack={() => setView(back)} />
  else if (view === 'limitations') body = <Limitations headingRef={headingRef} onBack={() => setView(back)} />
  else if (view === 'sources') body = <Sources headingRef={headingRef} onBack={() => setView(back)} />
  else {
    body = (
      <section aria-labelledby="h-none">
        <h1 id="h-none" tabIndex="-1" ref={headingRef}>No result yet</h1>
        <p>Enter at least one monthly amount to see your inflation.</p>
        <button type="button" className="btn btn--primary" onClick={() => go('spending')}>Go to My spending</button>
      </section>
    )
  }

  const step = STEP_OF[view]
  const navButton = (v) => (
    <button type="button" className="nav-link" aria-current={view === v ? 'page' : undefined} onClick={() => openInfo(v)}>{TITLES[v]}</button>
  )
  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); headingRef.current?.focus() }}>Skip to main content</a>
      <header className="site-header">
        <div className="wrap site-header__inner">
          <button type="button" className="brand" onClick={() => go('home')}>
            <svg className="brand__mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="7" fill="#0F766E" /><path d="M7 22l6-7 4 4 8-10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span>Personal Inflation Calculator</span>
          </button>
          <nav aria-label="Pages" className="site-nav">
            {navButton('method')}{navButton('limitations')}{navButton('sources')}
          </nav>
          <button type="button" className="btn btn--accent btn--small site-header__reset" onClick={reset}>Reset</button>
        </div>
      </header>
      <main id="main" className={`wrap view-${view}`}>
        {step && <Progress current={step} onGo={goStep} />}
        {body}
      </main>
      <footer className="site-footer">
        <div className="wrap site-footer__inner">
          <p>Data: INSEE, consumer price index, all households, France, base 2025, {monthLabel(meta.referenceMonth)} (final).</p>
          <p>General information only, not financial advice. No cookies, no tracking.</p>
        </div>
      </footer>
    </>
  )
}
