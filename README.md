# Personal Inflation Calculator

Estimate your own 12-month inflation from your monthly spending and compare it with official inflation in France.
A static website in British English, built with React and Vite. It has no account, no server, no cookies and no tracking.

| Step 1 — My spending | Step 2 — My inflation | Step 3 — What drives it |
|---|---|---|
| ![My spending](docs/screenshots/step1-desktop.png) | ![My inflation](docs/screenshots/step2-desktop.png) | ![What drives it](docs/screenshots/step3-desktop.png) |

<p align="center"><img src="docs/screenshots/step1-mobile.png" width="240" alt="My spending on a phone"> <img src="docs/screenshots/step2-mobile.png" width="240" alt="My inflation on a phone"></p>

*The screenshots use the fictional "Commuter" example.*

## The question
Official inflation describes the average household. If a larger share of your budget goes on energy or transport, your own price rise can be higher or lower. How large is the difference, and what drives it?

## Data
- **Source:** INSEE consumer price index (CPI), all households, France, not seasonally adjusted. This is not the harmonised index (HICP).
- **Base and classification:** base 2025 = 100, eCOICOP v2. Both have been in force since the January 2026 index.
- **Reference period:** **October 2026** (the last final month on 5 December 2026) compared with **October 2025**.
- **Official inflation:** 103.46 / 100.06 − 1 = **3.4%**, the same as INSEE's published figure.
- **Weights:** official INSEE 2026 weights, in parts per 10,000.
- **Raw extract:** `data/raw/insee_bdm_extract_2026-12-05.tsv`. Its retrieval URL, method and date are in `data/raw/README.md`.
- **Integrity check:** the extract's SHA-256 fingerprint was checked against the live INSEE answer, and a test protects it.
- **Series mapping:** `data/series-map.json`, also shown on the site's Method page.
- **Reproducible build:** `npm run build:data` generates `src/data/cpi.json`. It reads the TSV extract or the original SDMX XML and stops with an explicit error if any value is missing or not final.

| COICOP (eCOICOP v2) | App category |
|---|---|
| 01 | Food and non-alcoholic drinks |
| 04.1, 04.3, 04.4 | Rent, water and home maintenance |
| 04.5 | Home energy (electricity, gas, other fuels; no motor fuel) |
| 07 | Transport (motor fuel included) |
| 09, 11 | Restaurants and leisure |
| 02, 03, 05, 06, 08, 10, 12, 13 | Everything else |

Each series belongs to exactly one category, and the 16 weights add up to 10,000/10,000.

## Method
- r<sub>i</sub> = index<sub>i</sub>(month) / index<sub>i</sub>(same month a year earlier) − 1
- w<sub>i</sub> = spending<sub>i</sub> / total spending
- Personal inflation = Σ w<sub>i</sub> × r<sub>i</sub>
- Contribution<sub>i</sub> = w<sub>i</sub> × r<sub>i</sub>
- Gap = personal − official, in percentage points

When a category groups several INSEE series, its change is their average weighted by the official weights: r<sub>cat</sub> = Σ (weight<sub>s</sub> / Σ weight) × r<sub>s</sub>.

Nothing is rounded during the calculation. Results are displayed with one decimal, so numbers shown together can differ by 0.1. An empty budget gives no result. Negative or non-numeric amounts are refused, and a comma or a point is accepted as the decimal separator.

**Check with the official weights:** they rebuild 3.395% against 3.398% published, a gap of −0.003 points. Nothing was adjusted; the Method page discusses the gap.

## Limitations
- The estimate uses six broad categories and national average prices.
- It compares one month with the same month a year earlier; it is not a forecast or an annual average.
- It does not model changes in behaviour or in product quality.
- The data is a snapshot and does not update automatically.
- It is not financial advice.

The Limitations page gives the details.

## Tests (run on 5 December 2026)
| Command | What it checks | Result |
|---|---|---|
| `npm test` | 34 Vitest tests: the required cases (40/60 → 1.8%, 50/50 → 0%, single category, shares = 100%, contributions = result), empty / negative / text / comma / very large / missing data, falling prices, build-script failures, XML reading, raw-file fingerprint, comparison with the published inflation | 34/34 pass |
| `npm run test:e2e` | 79 checks in headless Chrome: full keyboard-only journey on a 360 px screen, focus never hidden by the bottom bar, no horizontal scroll, axe-core WCAG 2.2 A/AA scan of every screen at 360, 768 and 1280 px, no console errors | 79/79 pass |
| `npm run build` | production build | succeeds |

The tests were not run on a physical phone or with a screen reader.

## Project layout
```
data/raw/            raw INSEE extract + how it was retrieved
data/series-map.json INSEE series → app categories
scripts/             build-data.mjs (raw extract → src/data/cpi.json)
src/lib/             calculations (calc.js), aggregation, extract reader — pure functions
src/components/      interface
tests/               unit and data tests (Vitest)
tests-e2e/           browser journey and accessibility test
docs/                publishing guide, screenshots
.github/workflows/   automatic test and deployment to GitHub Pages
```

## Run and publish
See [docs/PUBLISH.md](docs/PUBLISH.md) for a step-by-step guide aimed at beginners. In short:

```
npm install
npm run dev     # local site
npm run check   # data, unit tests, build, browser test
```

## AI assistance
This project was built with Claude, an AI model by Anthropic. Claude wrote the code, tests and documentation, and retrieved the INSEE series through a web browser. Every figure comes from INSEE. Every test listed above was actually run. The accessibility checks combine automated testing (axe-core) with keyboard testing; they do not replace testing with real assistive technology. The Student, Commuter and Family profiles are fictional examples.
