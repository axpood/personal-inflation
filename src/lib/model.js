import cpi from '../data/cpi.json'

export const meta = cpi.meta
export const official = cpi.official
export const categories = cpi.categories
export const series = cpi.series
export const consistency = cpi.consistency
export const rates = categories.map((c) => c.rate)

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export function monthLabel(ym) {
  const [y, m] = ym.split('-')
  return `${MONTHS[Number(m) - 1]} ${y}`
}

export const CATEGORY_HELP = {
  food: 'Groceries, bread, fruit and vegetables, soft drinks. Not alcohol.',
  housing: 'Rent, water bill, repairs and upkeep of your home.',
  energy: 'Electricity, gas, heating oil or wood for your home. Not petrol or diesel.',
  transport: 'Petrol and diesel, car costs, public transport, train and plane tickets.',
  leisure: 'Restaurants, cafés, hotels, sport, culture, hobbies and holidays.',
  other: 'Clothes, health, phone and internet, insurance, furniture, alcohol, tobacco, education.',
}

/** "2026-12-05" -> "5 December 2026"; "2026-12-05T21:25:33" -> "5 December 2026 at 21:25" */
export function dateLabel(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso ?? '')
  if (!m) return iso ?? ''
  const d = `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`
  return m[4] ? `${d} at ${m[4]}:${m[5]}` : d
}
