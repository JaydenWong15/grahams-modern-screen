# How to get the data and rebuild the analysis

*For the marker or a colleague. The .zip includes the code, the stored summary and every derived file we may share. It does not include the large raw files: the SEC files are too large (about 3 GB), and SimFin's licence does not allow its prices to be passed on. Download them as below; the rebuild takes about 10 minutes.*

**You need:** Node.js 20 or later (no other software, no packages to install), about 4 GB of free disk space, and a web browser.

## 1. SEC files (free, no account)

Download both in a web browser (the SEC blocks scripts that don't identify themselves, but a browser download works). Save them in the project's top folder with these exact names:

| File | Address | Size (2 Dec 2026) |
|---|---|---|
| `companyfacts.zip` | https://www.sec.gov/Archives/edgar/daily-index/xbrl/companyfacts.zip | about 1.43 GB |
| `submissions.zip` | https://www.sec.gov/Archives/edgar/daily-index/bulkdata/submissions.zip | about 1.58 GB |

The SEC rebuilds these files every night, so a later download will hold a few more filings than ours (downloaded 2 Dec 2026). Expect small differences in the newest year only.

## 2. SimFin prices (free, **account needed**)

SimFin's prices are free, but you must register, and its terms allow personal, non-commercial research use only. That is why the files are not in the .zip.

1. Create a free account at https://www.simfin.com (email and password).
2. Signed in, open SimFin's **bulk download** page (under its data menu).
3. Choose market **US** and download these two datasets in **CSV** format:
   - **Share Prices, daily** → save as `us-shareprices-daily.zip` (about 100 MB)
   - **Companies** → save as `us-companies.zip` (about 1.5 MB)
4. Put both in the project's top folder with exactly those names.

*Our copies were downloaded on 2 Dec 2026. The free tier covers about the last five years of prices (FY2020–FY2024 year-ends in our data), which is why only the valuation thresholds use FY2024 large firms (see the data work, amendment A9). A later download covers a later five-year window, so FY2020 coverage may shrink.*

## 3. Files already in the .zip (no download)

- `data/ref/cpi_annual.json`: US CPI (BLS series CUUR0000SA0), fetched from the BLS API on 2 Dec 2026; public domain.
- `data/ref/Siccodes12.txt`: Fama-French 12-industry definitions (Kenneth French's data library).

## 4. Rebuild

From the project folder, run the steps in this order (step 4 runs before step 3, because step 3 reads its exit reasons):

```
node pipeline/01_extract_sec.mjs      # about 4 min: 123.9m facts → panel.csv, 116,230 rows
node pipeline/02_universe_c4.mjs      # large-firm flags, dividends and buybacks
node pipeline/04_exit_reasons.mjs     # why firms stopped filing (needs submissions.zip)
node pipeline/03_criteria_235.mjs     # criteria 2, 3, 5, the 2020 shock year, survival by payout group
node pipeline/05_prices.mjs           # SimFin year-end prices (needs both SimFin files)
node pipeline/06_run_scores.mjs       # thresholds, FY2024 scores, back-tests
node pipeline/07_build_index.mjs      # the stored scores the page reads
node pipeline/08_insights.mjs         # the big-data summary the AI answers from
```

## 5. Check it worked

| Check | Expected (our run, 2–3 Dec 2026) |
|---|---|
| Step 1 prints | `rows: 116230`, `raw_facts: 123935018`, `parse_errors: 0` |
| `data/results/scoring_results.json` → `A9_threshold_rows.pooled_firm_years_non_price` | 101,269 |
| Same file → `P36_invest_pct`, `P37` | 0.8; Watch 48.3, Avoid 48.6 |
| `node test/engine_test.mjs` | 26 passed, 0 failed |

With a newer SEC or SimFin download the counts will differ slightly; the method and checks stay the same.
