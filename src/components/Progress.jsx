import { Icon } from './Icons.jsx'

const STEPS = ['My spending', 'My inflation', 'What drives it']

/** 3-step progress bar. Completed steps can be clicked to go back (inputs are kept in App state). */
export default function Progress({ current, onGo }) {
  return (
    <nav aria-label="Progress" className="progress">
      <ol>
        {STEPS.map((label, i) => {
          const n = i + 1
          const state = n < current ? 'done' : n === current ? 'current' : 'todo'
          const content = (
            <>
              <span className="progress__dot" aria-hidden="true">{state === 'done' ? <Icon name="check" size={16} /> : n}</span>
              <span className="progress__label">{label}</span>
              <span className="visually-hidden">{state === 'done' ? ' (completed)' : state === 'current' ? ' (current step)' : ' (not reached yet)'}</span>
            </>
          )
          return (
            <li key={label} className={`progress__item progress__item--${state}`} aria-current={state === 'current' ? 'step' : undefined}>
              {state === 'done' ? <button type="button" className="progress__link" onClick={() => onGo(n)}><span className="visually-hidden">{`Step ${n}: `}</span>{content}</button> : <span className="progress__static"><span className="visually-hidden">{`Step ${n}: `}</span>{content}</span>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
