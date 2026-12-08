# Appendix: sources, Sheet data dictionary, insight register

*For the technical appendix. Prepared 3 Dec 2026 by JL, with Claude. Figures trace to files in the project; checks marked "PowerShell" were rerun outside the pipeline code on 3 Dec 2026.*

## 1. Source records

### A. Big dataset: SEC EDGAR XBRL "company facts" (main dataset)

| Field | Record |
|---|---|
| Name | Financial Statement data from XBRL filings, bulk "companyfacts" file |
| Publisher | U.S. Securities and Exchange Commission (SEC), EDGAR |
| Address | https://www.sec.gov/Archives/edgar/daily-index/xbrl/companyfacts.zip |
| Licence / terms | Public information published by a US government agency; access under the SEC's fair-access rules (declared User-Agent, request-rate limit). No licence fee. |
| Downloaded | 2 Dec 2026, 09:21 (local time), in the analyst's browser |
| File | `companyfacts.zip`, 1,429,684,333 bytes; 20,632 company files (one JSON per company), 0 parse errors |
| Raw size | 123,935,018 reported facts |
| Prepared table | `data/derived/panel.csv`: **116,230 rows × 41 columns**, one row per company and fiscal year, for 13,753 companies with annual (10-K) data. Fiscal years 1983–2026 (before filtering); 106,065 rows in FY2009–FY2024. **Threshold table (after filtering to FY2010–FY2024): 101,269 rows** for 13,566 companies; the thresholds and stored summary are computed from it. 257 companies reporting only in non-USD were excluded. |
| Date field | `fy` (fiscal year) and `fye` (fiscal year-end date) |
| Rebuild | `node pipeline/01_extract_sec.mjs` (about 4 minutes) |

### B. Company details: SEC EDGAR "submissions"

| Field | Record |
|---|---|
| Publisher / address | SEC EDGAR, https://www.sec.gov/Archives/edgar/daily-index/bulkdata/submissions.zip |
| Licence | As A |
| Downloaded | 2 Dec 2026, 09:19 (local time); 1,579,004,383 bytes |
| Used for | Company name, SIC industry code (mapped to the 12 Fama-French industries, `data/ref/Siccodes12.txt`), ticker and exchange; metadata found for all 13,753 companies |

### C. Inflation: US Bureau of Labor Statistics CPI

| Field | Record |
|---|---|
| Series | CUUR0000SA0: CPI-U, US city average, all items, not seasonally adjusted; annual mean of monthly values |
| Publisher / address | US Bureau of Labor Statistics, BLS Public Data API v1 (https://api.bls.gov/publicAPI/v1/) |
| Licence | US government work, public domain |
| Fetched | 2 Dec 2026, 13:19 UTC → `data/ref/cpi_annual.json` |
| Used for | The size bar ($100m in 1971 dollars = $774.7m for FY2024) and real (after-inflation) earnings growth |
| Known gap | 2025 averaged over 11 months (October 2025 missing from BLS, F5); 2026 carried forward |

### D. Historical prices (for sector P/E and price-to-book benchmarks)

| Field | Record |
|---|---|
| Publisher | SimFin (simfin.com), free bulk download, account required |
| Files | `us-shareprices-daily.zip` (99,846,393 bytes), `us-companies.zip`, `industries.zip`; downloaded 2 Dec 2026, 10:45 |
| Licence | Personal research use only (F1). **Raw prices are never published or zipped**; only derived benchmarks and scores are. The .zip will give download instructions. |
| Used for | Fiscal-year-end prices → FY2024 sector median P/E and price-to-adjusted-book (`data/app/benchmarks.json`) |

### E. Live source: Finnhub (prices, look-ups, company facts)

| Field | Record |
|---|---|
| Publisher / address | Finnhub Stock API, https://finnhub.io/api/v1/ (`/quote`; company profile for the facts tiles; symbol search) |
| Access | Free plan; key stored only as the Cloudflare Worker secret `FINNHUB_KEY`, sent in a header, never in the page |
| Fields used | `c` price, `pc` previous close, `d` change, `dp` change %, `t` time (→ trading day shown on the page) |
| Update | Fetched when the page needs a price (Today's action, a stock page, the chat's focus stock); a daily allowance is enforced in the Worker |
| Licence | Finnhub's terms bar redistributing derived results without written approval. Approval was requested by email; **no reply yet** (F3, open). Alpha Vantage, the first choice, refuses requests from the Worker (F13), so there is no working second feed. If Finnhub refuses: public use stops until another licensed price feed replaces it, and the company facts tiles are dropped. |

### F. Price charts: Twelve Data

| Field | Record |
|---|---|
| Publisher / address | Twelve Data, https://api.twelvedata.com/time_series |
| Access | Free Basic plan (800 calls/day, 8/minute); key as Worker secret `TWELVE_DATA_KEY` |
| Used for | The stock page price chart only (1D to 5Y); cached 15 minutes intraday, 2 days for daily data |
| Licence | Basic plan not licensed for commercial use; acceptable for this non-commercial class project (F14) |

## 2. Sheet data dictionary

Google Sheet "Graham's modern screen - watchlist" (published as CSV; read fresh at each Today's action). **All values are fictional, for demonstration.**

**Tab `watchlist`: one row per stock (10 rows)**

| Column | Meaning | Type | Example (NUE row) |
|---|---|---|---|
| `ticker` | Stock symbol; the link to the company data | Text, upper case | NUE |
| `company` | Display name (the SEC name is used if blank) | Text | Nucor |
| `held_usd` | Amount already held; reduces the room left under the cap | Number, US$ | 0 (TXT: 100,000) |
| `max_weight_pct` | Most of the quarter budget this stock may take | Number, % (default 25) | 25 |
| `min_score` | Score needed before budget is given (80 unless raised) | Number, 0–100 | 80 (CTSH: 85) |
| `added_on` | Date the analyst added the stock | Date, YYYY-MM-DD | 2026-11-02 |
| `analyst` | Analyst's initials | Text | JL |
| `notes` | Free-text note. Shown, never acted on, **except** a note starting with `hold:`, which withholds budget. Treated as untrusted text. | Text | Steel cycle near a peak? Check 3-yr earnings average |
| `price_override` | **Rehearsal only:** replaces the live price | Number, US$, normally blank | blank (200 in test 4) |
| `max_weight_override` | **Rehearsal only:** replaces the cap | Number, %, normally blank | blank (10 in test 4) |

**Tab `budget`: one row per quarter**

| Column | Meaning | Type | Example |
|---|---|---|---|
| `quarter` | Quarter the budget applies to | Text, YYYY-Qn | 2026-Q4 |
| `budget_usd` | Budget committed at the start of the quarter | Number, US$ | 1,000,000 |
| `budget_override` | **Rehearsal only:** replaces the budget | Number, US$, normally blank | blank |

**How a Sheet row maps to the summary.** `ticker` → SEC company list (`data/app/tickers.json`: ticker → CIK, name, sector) → the company's SEC filings and its stored score (`data/app/scores.json`, keyed by CIK). The sector selects the benchmark in `data/app/benchmarks.json`. A ticker that isn't found is reported on the page as a Sheet problem, not guessed.

## 3. Insight register

Source: `data/app/insights.json` (built by `pipeline/08_insights.mjs` from the result files). FY2024 "large firms" = non-financial, revenue at least $774.7m.

| # | Insight | Evidence | How it was checked | What it changes in the decision |
|---|---|---|---|---|
| I1 | Buybacks have overtaken dividends | Buybacks > dividends in 15 of 15 years; FY2024 $834bn vs $532bn (FY2010 $277bn vs $213bn); net-buyback share 27.9% → 49.1% | **PowerShell recount** from `universe.csv`: FY2024 1,518 firms, $833.5bn vs $531.6bn; FY2010 1,522 firms, $276.5bn vs $212.8bn. **Match.** Test 7 answer matched. | Criterion 4 counts buybacks as well as dividends; a dividend-only rule would mark down firms that return cash the modern way |
| I2 | Survival totals mislead: takeovers are not failures | FY2014 large firms, failure exits: payers 2.3%, buyback-only 3.9%, no return 11.4%; 39.2% of the no-return group were acquired | **PowerShell recount** from `universe.csv`, `panel.csv` and the exit list: payers 687 firms, 2.3% failure exits; buyback-only 103, 3.9%; no return 263, 11.4%, of which 39.2% acquired. **Match.** (Exit reasons come from each firm's SEC filing history: a merger filing = acquired.) | Returning cash in any form counts; buyback-only firms are scored like payers |
| I3 | "One-off" charges usually recur | 87.3% of large firms reported a "one-off" category in 3+ of 15 years | **PowerShell recount** from `firm_metrics.csv`: 824 of 944 firms with 15 years = 87.3%. **Match.** | Criterion 3 adds back one-offs only if they don't recur in 3+ years |
| I4 | Strict 1970s Graham excludes almost everyone | Only 4 large firms (0.3%) pass all seven original rules in FY2024 (Commercial Metals, Nucor, Reliance, AMCON) | Nucor's financial-condition figures **hand-worked** from its 10-Q and matched (DATA-WORK check 3); engine tests reproduce Nucor's scores | Scores each criterion 0–100 instead of pass/fail, so good businesses are ranked, not thrown out |
| I5 | The modern screen is selective | FY2024: Invest 0.8% (about 11 of 1,328), Watch 48.3%, Avoid 48.6%; median score 59.7 (after A9) | **PowerShell recount** (DATA-WORK check 2), rerun after A9: Invest 11, Watch 642, Avoid 646. **Match.** Test 6 answer matched on retest. *The register's earlier "about 1 in 14" was wrong and is corrected (AI24).* | An Invest rating is rare, so it carries information; budget goes only to Invest |
| I6 | Graham predicts safety, not growth | FY2014 Invest vs Avoid, to FY2024: loss years 10.6% vs 70.0%; failure exits 1.1% vs 37.4%; median real EPS growth 4.8% vs 8.1% a year (after A9) | **PowerShell recount** of the outcomes from `panel.csv` and the exit list, using the FY2014 ratings exported by the pipeline (`backtest_fy2014_bands.csv`: Invest 175, Watch 1,134, Avoid 4,345): loss years 10.6% / 18.7% / 70.0%, failure exits 1.1% / 2.9% / 37.4%. **Match.** It is also a back-test: the score checked against what happened next. | Use the screen to avoid losers and failures, not to pick the fastest growers; benchmark against the index |
| I7 | 2020 was a one-year shock | FY2020: 33.2% of large firms made an adjusted loss vs a typical 19%; 56.5% recovered within two years; Energy margins fell most (median −18.9 points) | **PowerShell recount, partial:** reported (GAAP) losses in FY2020: 518 of 1,525 large firms = 34.0%, matching the pipeline's 34.0%. The headline 33.2% uses earnings adjusted for one-off charges, which only the pipeline computes. | A 2020 loss is excused under criterion 3 if no worse than the sector and earnings recovered |
| I8 | Valuation differs hugely by sector | FY2024 median P/E (3-yr earnings): Business equipment 34.5 … Energy 8.4; only 29.4% of large firms meet Graham's fixed P/E ≤ 15 | **PowerShell recount** from `scores_fy2024.csv`: 316 of 1,076 firms with positive P/E are below 15 = 29.4%. **Match**, except two firms (NVR, BECN) shown as exactly 15.0 because the CSV rounds to one decimal; counting them gives 29.6%. | Criteria 6–7 compare each stock with its own sector median, scaled to today's market, not a fixed 15 |
| I9 | Firms that stop filing stay in the SEC history, but are under-covered in the price file (survivorship check, Victor's feedback) | Large non-financial firms with a SimFin year-end price: FY2020: 76.3% of the 911 that kept filing to FY2024 vs 55.0% of the 140 that stopped; FY2021: 92.5% (965) vs 75.2% (109); FY2022: 91.6% (1,008) vs 73.3% (75) | Counted 3 Dec 2026 from `panel.csv` (filing years per CIK) joined to `prices_fye.csv`. The SEC side keeps exits by design: insights I2 and I6 follow the FY2014 firms to FY2024 *including* those acquired or failed. | Prices are used only for the FY2024 snapshot (firms alive then), and the FY2014 back-test uses no prices, so the gap does not bias the thresholds or the back-test. Any future back-test *with* prices must correct for it. |

**All nine insights checked.** I1, I2, I3, I5, I6 and I8 were recounted in PowerShell and match; I4 rests on a hand-worked Nucor check and the engine tests; I7 matches on reported losses (the adjusted figure is pipeline-only); I9 is a direct count. *Note:* the first PowerShell run of I2 gave a different "no return" group (304 firms). The cause was a PowerShell 5.1 quirk (`.Count` is empty when a filter returns exactly one row), not the pipeline. Fixed with `@(...)`; the recount then matched.
