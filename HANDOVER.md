# Handover Note: Graham's Modern Screen

**Audience:** Colleague taking over operations  
**Live tool:** https://jaydenwong15.github.io/grahams-modern-screen/  
**Cloudflare Worker:** `graham-screen.jaydenwong15.workers.dev`  

## 1. Rerun the analysis on a new data release

Use **`DOWNLOAD-DATA.md`** for exact download links, file names, and commands (Node.js 20+, ~4 GB free space, ~10 minutes):

1. Download fresh SEC bulk files (`companyfacts.zip`, `submissions.zip`) and SimFin US CSV archives (`us-shareprices-daily.zip`, `us-companies.zip`, free account required) into the project root.
2. Run the analysis scripts in the order shown in `DOWNLOAD-DATA.md` (`01_extract_sec.mjs` through `06_run_scores.mjs`).

## 2. Refresh the stored summary

Run the final two pipeline steps from `DOWNLOAD-DATA.md`:

- `node pipeline/07_build_index.mjs` (refreshes `data/app/scores.json`, `tickers.json`, `ticker_fallback.json`)
- `node pipeline/08_insights.mjs` (refreshes `data/app/insights.json`)

Publish only the updated `data/app/*.json` files to GitHub. **Never** publish or zip raw SimFin price files (personal research licence only, flag F1).

## 3. Keep the tool running and replace a key

- **Google Sheet:** Keep it published as CSV with identical lower-case column names (`ticker`, `company`, `held_usd`, `max_weight_pct`, `min_score`, `added_on`, `analyst`, `notes`, `price_override`, `max_weight_override`; tab `budget`: `quarter`, `budget_usd`, `budget_override`). Clear rehearsal columns after every test.
- **Replace a key:** All keys (`ANTHROPIC_API_KEY`, `FINNHUB_KEY`, `TWELVE_DATA_KEY`, `ALPHA_VANTAGE_KEY` (unused backup), `SEC_USER_AGENT`) live exclusively as Cloudflare Worker secrets. To rotate one, run `npx wrangler secret put ANTHROPIC_API_KEY` inside `worker/` (or update it in the Cloudflare dashboard) and keep the Anthropic Console monthly spend cap enabled. Never put any key in `index.html`, the Sheet, or git.

## 4. Checks after every refresh

1. Step 1 reports `parse_errors: 0` (2–3 Dec 2026 baseline: 116,230 rows, 123,935,018 facts).
2. `node test/engine_test.mjs` prints **26 passed, 0 failed**.
3. `data/app/scores.json` covers ≥ 3000 companies (baseline 4,214); `scoring_results.json` remains coherent (baseline: `101,269` threshold rows; Invest 0.8%, Watch 48.3%, Avoid 48.6%).
4. Open the live page in a fresh browser, press **Today's action**, verify one live quote against Nasdaq.com, and confirm an AI chat reply arrives without asking for a key.

## 5. When to stop and escalate

Stop using the tool for decisions and escalate to the Finance Business Manager or investment committee if:

- `engine_test.mjs` fails, `scores.json` drops below 3000 firms, or Today's action disagrees with manual policy checks;
- Finnhub refuses derived-data approval (flag F3): there is no working second price feed (Alpha Vantage refuses requests from the Worker), so stop public use until a licensed feed replaces it;
- A key leaks (revoke it immediately with the provider, then rotate in Wrangler);
- Requests involve out-of-scope assets (20-F foreign firms, OTC, ETFs, crypto, options, market timing, tax/legal).
