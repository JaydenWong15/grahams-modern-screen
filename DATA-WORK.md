# Data work: metric card, preparation, checks and change test

*For the technical appendix. All figures produced on 3 Dec 2026 (section 5 on 8 Dec 2026) from the code in `pipeline/` (rerun: `node pipeline/01_extract_sec.mjs`, then `06_run_scores.mjs`, `07_build_index.mjs`, `08_insights.mjs`).*

## 1. Metric card: the Graham score and its Invest gate

| | |
|---|---|
| **Name** | Graham score (modernised), with the Invest gate |
| **Unit** | One listed US company, on one day |
| **Formula** | Seven criterion scores, each 0–100 (80 = meets the modernised Graham bar): 1 size, 2 financial condition, 3 earnings stability, 4 shareholder returns, 5 earnings growth, 6 price vs earnings, 7 price vs assets. **Total = simple average of the seven.** **Invest** only if every criterion is 80 or more; **Watch** if the average is 60 or more; otherwise **Avoid**. |
| **Thresholds from the big data** | Size bar = $100m in 1971 dollars, inflated by CPI ($774.7m for FY2024). **Amendment A9 (3 Dec 2026, after the lecturer's feedback):** the financial-condition, earnings-stability, shareholder-return and growth scales are computed from **all firms in every year FY2010–FY2024 (101,269 company-years)**, with firm size treated as a segment. Criteria 6–7 compare the stock to its sector median P/E and price-to-adjusted-book from **FY2024 large firms** (e.g. Business equipment 34.5×, Energy 8.4×), because the free price data (SimFin) covers FY2020–FY2024 only, so no 100,000-row price table exists. The all-firm price medians are kept as a comparison: they are lower (e.g. Health price-to-book 1.1× vs 2.1× for large firms), and using them would cut Invest from 11 firms to 2. |
| **Period** | Criteria 1–5: the last 15 fiscal years of SEC annual reports, with the latest quarterly balance sheet for criterion 2. Criteria 6–7: today's price (Finnhub) against 3-year average earnings and the latest book value. |
| **Included** | Companies filing US annual reports (10-K) with the SEC, listed on NYSE, Nasdaq, Cboe or the Texas Stock Exchange. |
| **Excluded** | Funds, foreign filers (20-F), OTC stocks. **Too new**: fewer than 5 years of annual reports (A8). **Not rated**: no price. Financial companies are scored but excluded from the headline percentages. |
| **Who settles a dispute** | The Finance Business Manager, who owns the Decision Policy. Changes to a definition go to the investment committee and are logged as dated amendments (A1–A9) in `prediction-log.md`. |

## 2. Preparation steps, with counts and totals

**Step 1: Reshape (SEC XBRL facts → company-year table).** `pipeline/01_extract_sec.mjs`, rules R1–R7: annual forms only; 350–380-day periods; first-reported value kept; tag fallbacks; USD only.

| | Before | After |
|---|---|---|
| Rows | 123,935,018 raw XBRL facts | **116,230** company-year rows |
| Companies | 20,632 files (0 parse errors) | 13,753 with annual USD data (257 non-USD only; the rest have no annual 10-K data) |
| Revenue, all years | n/a | $322,835.5bn |

**Step 2: Filter to the threshold table (FY2010–FY2024).** `pipeline/06_run_scores.mjs` (`poolTo`). Keeps fiscal years 2010–2024, the 15-year window the rules look back over; drops 14,961 rows from FY1983–FY2009 and FY2025–FY2026.

| | Before | After |
|---|---|---|
| Rows | 116,230 company-years | **101,269** company-years (≥ 100,000) |
| Companies | 13,753 | 13,566 |
| Revenue | $322,835.5bn | $265,769.4bn |

The thresholds and the stored summary (`data/app/benchmarks.json`, `pool_rows: 101269`) are computed from this 101,269-row table. Recount: rows of `panel.csv` with `fy` from 2010 to 2024 = 101,269.

**Step 3: Filter to the FY2024 headline universe.** `pipeline/06_run_scores.mjs`.

| Filter | Rows | FY2024 revenue |
|---|---|---|
| FY2024 company-years scored | 5,683 | $23,735.5bn |
| Large (sales ≥ $774.7m) | 1,816 | $23,346.0bn |
| ...and non-financial | 1,518 | $19,109.7bn |
| ...and with a price (headline base) | 1,328 | $17,868.8bn |

## 3. Checks

1. **Reconciliation (panel vs scored file).** The panel's FY2024 rows (5,683, revenue $23,735.5bn) equal the scored file's rows and revenue exactly, so no firm was dropped or duplicated in scoring.
2. **Independent recomputation (different tool).** The headline split was recomputed from `data/results/scores_fy2024.csv` in PowerShell (`Import-Csv`), outside the pipeline code. Filters: revenue ≥ $774,693,767, sector not `Fin-*`, price present (criterion 6 not blank). Result: 1,518 large non-financial, 1,328 priced; **Invest 11 (0.8%), Watch 642 (48.3%), Avoid 646 (48.6%)**, Too new 29 (rerun after A9, 3 Dec 2026). Matches the pipeline's 0.8% / 48.3% / 48.6% exactly. (Before A9: Watch 654, Avoid 634, also an exact match.) (A first attempt with a rounded $795m bar gave 1,505 and did not match; the bar was corrected to the exact CPI figure.)
3. **Hand-worked slice (Nucor, criterion 2) against the SEC filing.** Nucor 10-Q for the quarter ended 3 Oct 2026 (accession 0001193125-26-454565):
   - Current assets $14,354m; current liabilities $5,830m, of which customer deposits $361m.
   - Adjusted current ratio = 14,354 ÷ (5,830 − 361) = **2.62×**. The page shows "2.6× (aim 2×)" ✓.
   - Long-term debt $6,384m → page "$6.4bn" ✓. Spare short-term assets 14,354 − 5,469 = $8,885m → page "$8.9bn" ✓.
   - (The plain ratio 14,354 ÷ 5,830 = 2.46× differs because the screen does not count deposits already received as bills; this is documented in the method.)
4. **Engine regression tests.** `node test/engine_test.mjs` (25 tests) reproduces earlier verified scores (e.g. Nucor 88.9 at $159.45) after every change.

## 4. Controlled change test: "Too new" threshold 5 → 4 years

**Change:** one definition, the minimum years of annual reports before a company is rated (A8), from 5 to 4. Run on a copy; the live index was restored afterwards.

**Prediction (written 2026-12-03T12:28:07Z, before the run):**
- Too new: 548 → between 400 and 480.
- Released firms land mostly in Avoid (criterion 3 counts profitable years; criterion 5 needs 5 years, so it stays 0). Avoid +60 to +140.
- Watch +0 to +20. Invest unchanged at 13.
- Unpriced unchanged.

**Result (index of 4,214 stocks):**

| | Before | Predicted | After | Prediction |
|---|---|---|---|---|
| Too new | 548 | 400–480 | **381** | Wrong (more released) |
| Avoid | 2,194 | +60 to +140 | 2,263 (+69) | Right |
| Watch | 1,132 | +0 to +20 | 1,132 (+0) | Right |
| Invest | 13 | 13 | 13 | Right |
| Unpriced | 327 | unchanged | **425 (+98)** | Wrong |

**Explanation.**
- 167 firms were released, all with exactly 4 years of reports. Their median earnings-stability score is 5.3 and none scores above 0 on growth, so none could reach Watch or Invest, as predicted.
- The miss: **98 of the 167 (59%) have no year-end reference price.** Most are recent listings whose shares were not trading at the FY2024 year-end, so they fall to Unpriced, not Avoid. I underestimated how many young firms lack a reference price (A8 itself moved 396 firms out of Unpriced).
- **Lesson:** the threshold changes labels, not the ranking. It decides whether young firms appear as "Too new" or as unpriced/Avoid. That supports keeping 5 years, since the extra year adds no rateable firms.

## 5. Controlled change test 2 (lecturer request, 8 Dec 2026): FY2023 valuation medians

**Change:** one input, the year of the sector P/E and price-to-adjusted-book medians, from FY2024 large firms to FY2023 large firms. Everything else (non-price thresholds, each firm's FY2024 figures and price) is held fixed. Code: `pipeline/06_run_scores.mjs`, result in `data/results/scoring_results.json` → `A10_fy2023_medians`. No prediction was written before this run.

**Medians moved:** FY2023 P/E medians were lower in most sectors (Business equipment 34.5× → 29.2×, Chemicals 23.2× → 18.5×, Utilities 21.8× → 17.7×), so the same FY2024 price looks dearer against them.

**Result (FY2024 large non-financial firms with a price, n = 1,328):**

| | FY2024 medians (used) | FY2023 medians |
|---|---|---|
| Invest | 11 | 9 |
| Watch | 642 | 620 |
| Avoid | 646 | 670 |
| Rating changed | | **40 (3.0%)**: Watch → Avoid 31, Avoid → Watch 7, Invest → Watch 2 |

All non-financial priced firms (n = 2,960): 53 change (1.8%). 221 large firms change level (High/Medium/Low) on P/E or price-to-book, but most stay in the same rating, because the other five criteria decide it.

**Invest firms that moved:** UFP Industries (P/B score 80.2 → 74.7) and Cognizant (80.1 → 78.0). Both sat just over the 80 bar.

**What a reader should take from it:** using one year of medians is a real limit but a small one. 97% of ratings hold. The ratings that move are the ones already near a boundary, so an Invest stock within a few points of 80 on price is borderline and deserves a look before approval.

