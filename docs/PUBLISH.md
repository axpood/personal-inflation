# Run and publish: step-by-step guide for beginners

## 1. Run the site on your computer
1. Install **Node.js 20 or newer** from https://nodejs.org (click the "LTS" button).
2. Open a terminal in the project folder, the one that contains `package.json`.
   On Windows: open the folder in File Explorer, click the address bar, type `cmd` and press Enter.
3. Type `npm install` and press Enter. It downloads the tools and takes about a minute.
4. Type `npm run dev`, then open the address it shows (usually http://localhost:5173).
5. To stop the site, press Ctrl+C in the terminal.

## 2. Check everything
| Command | What it does |
|---|---|
| `npm test` | calculation and data tests |
| `npm run build` | builds the final site into the `dist` folder (must end without errors) |
| `npm run test:e2e` | browser test of the full journey (run `npm run build` first). It needs Google Chrome. If Chrome is installed somewhere unusual, set its path first: `CHROME="/path/to/chrome" npm run test:e2e` |
| `npm run check` | all of the above, in order |

## 3. Publish on GitHub Pages (automatic)
1. Create a free account on https://github.com, then a new **empty** repository (for example `personal-inflation`).
2. In the project folder, type:
   ```
   git init
   git add .
   git commit -m "First version"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/personal-inflation.git
   git push -u origin main
   ```
3. On GitHub, open the repository, then go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
4. Open the **Actions** tab. The "Test and deploy" workflow runs the tests, builds the site and publishes it. A green tick means it worked.
5. The site is then at `https://YOUR-NAME.github.io/personal-inflation/`.
   Asset paths are relative (`base: './'` in `vite.config.js`), so the repository name does not matter.

Every later `git push` updates the site automatically. If a test fails, nothing is published.

## 4. Update the data when INSEE publishes a new month
1. Open the URL given in `data/raw/README.md` in your browser, with `startPeriod` and `endPeriod` changed so the period covers the new month and the same month one year earlier.
2. Save the page as `data/raw/insee_bdm_extract_YYYY-MM-DD.xml` (the date of the day).
3. Run `npm run build:data -- data/raw/insee_bdm_extract_YYYY-MM-DD.xml`.
   The script picks the latest month that is final for every series. If anything is missing, it stops and says what.
4. If INSEE publishes new yearly weights, change `WEIGHT_YEAR` in `scripts/build-data.mjs`.
5. Run `npm run check`, then update the dates and figures in the README.
6. Some data tests check the October 2026 figures on purpose. Update them too.
