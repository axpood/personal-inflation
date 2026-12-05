// Consistent 24x24 line icons (stroke only), decorative: always aria-hidden.
const base = { width: 28, height: 28, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' }

const paths = {
  food: <><path d="M5 11h14l-1.2 8.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3L5 11z" /><path d="M8 11l3-6M16 11l-3-6" /></>,
  housing: <><path d="M4 11l8-7 8 7" /><path d="M6 10v10h12V10" /><path d="M10 20v-6h4v6" /></>,
  energy: <path d="M13 3L5 13.5h6L10 21l8-10.5h-6L13 3z" />,
  transport: <><path d="M5 16V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8" /><path d="M4 16h16v2.5H4z" /><path d="M5 11h14" /><circle cx="8" cy="14" r="0.6" /><circle cx="16" cy="14" r="0.6" /></>,
  leisure: <><path d="M8 3v7a2 2 0 0 0 2 2v9M6 3v5M10 3v5" /><path d="M17 3c-2 1.5-3 4-3 7h3v11" /></>,
  other: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  up: <><path d="M12 19V5" /><path d="M6 11l6-6 6 6" /></>,
  down: <><path d="M12 5v14" /><path d="M6 13l6 6 6-6" /></>,
  equal: <path d="M6 9h12M6 15h12" />,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5" /><path d="M12 16.5v.01" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5" /><path d="M12 7.5v.01" /></>,
}

export function Icon({ name, size = 28 }) {
  return <svg {...base} width={size} height={size}>{paths[name]}</svg>
}
