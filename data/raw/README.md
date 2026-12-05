# Raw data

`insee_bdm_extract_2026-12-05.tsv` is the raw extract used by `scripts/build-data.mjs`.

- Source: INSEE time-series database (BDM), SDMX web service, dataflow `SERIES_BDM`.
- Request (retrieved on 2026-12-05, INSEE "Prepared" timestamp 2026-12-05T21:25:33):
  `https://bdm.insee.fr/series/sdmx/data/SERIES_BDM/<idbank1>+<idbank2>+...?startPeriod=2025-10&endPeriod=2026-10`
  with 36 identifiers: 18 index series and 18 weight series (the 16 mapped series, the all-items series, and the division 04 series used as a consistency check; see `../series-map.json`).
- The XML answer was read in a browser and flattened to this tab-separated file, one line per observation
  (idbank, frequency, period, value, status, quality, series last update). Values were not edited.
  The XML itself was not kept as a file; to rebuild the extract, open the URL above in a browser and
  copy the `IDBANK`, `FREQ`, `TIME_PERIOD`, `OBS_VALUE`, `OBS_STATUS`, `OBS_QUAL` and `LAST_UPDATE` fields.
- `OBS_QUAL = DEF` means final value. Weights are annual (2026), in parts per 10,000.
- Series pages: `https://www.insee.fr/fr/statistiques/serie/<idbank>`.

## Integrity check
- **SHA-256 fingerprint:** `5a62aeb380e6db4b12e54cbf05d17ffd384232ec16b26523a92a697b5fc71802`.
  It is computed on the sorted observation lines (the 7 fields joined by tabs, sorted, each line ending with a newline).
- **Live comparison:** on 2026-12-05 the same fingerprint was computed in a browser from the live INSEE answer to the URL above, and the two were identical. So the file contains exactly what INSEE served, with no transcription error.
- **Test:** `tests/data.test.js` checks the fingerprint.
- **Using the XML directly:** `scripts/build-data.mjs` can also read the SDMX XML answer saved as-is (any file ending in `.xml`).
