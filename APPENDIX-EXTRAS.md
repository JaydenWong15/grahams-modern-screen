# Appendix: how it fits together, the brain, and the AI-use log

## 1. How it fits together

*(Picture: `diagram.png`, built from `diagram.html`.)*

1. **Who asks:** the Finance Business Manager (or the marker) opens the public page in any browser. No key is needed.
2. **The page** (`index.html` on GitHub Pages) does the work in code: it reads the Sheet, fetches prices and SEC filings, applies the Decision Policy and shows every number with its source and date. Clicking any of the seven criterion cards opens the working behind that score, in plain English with the company's own numbers.
3. **The Google Sheet** (published as CSV) supplies the watchlist rows, holdings, caps, minimum scores, notes and the two rehearsal columns, plus the quarter budget. It is read fresh at each Today's action.
4. **The stored summary** (`data/app/*.json`, built once by the pipeline from 116,230 SEC company-years, filtered to 101,269 FY2010–FY2024 company-years for the thresholds) supplies the thresholds, the stored scores and the big-data insights. No raw rows are sent to the AI.
5. **The Cloudflare Worker** (`graham-screen.jaydenwong15.workers.dev`) holds every key as a secret and relays the page's requests:
   - **Finnhub:** today's price (each price is cached for the day and shown with its "as of" time; 50 of the 300 daily calls are reserved for the watchlist).
   - **SEC EDGAR (data.sec.gov):** the company's latest filings, so a new 10-Q counts the same day.
   - **Twelve Data:** the price chart only.
   - **Anthropic:** the brain.
6. **The brain** (Claude Haiku 5.5) receives the computed results, the policy and the big-data summary. It explains them in plain words and cannot change a score, rating or amount.
7. **A person decides:** Today's action has Approve / Avoid buttons, and each choice is logged.

## 2. The brain

| Item | Record (checked 3 Dec 2026) |
|---|---|
| Provider | Anthropic (Claude API), pay-as-you-go, with a monthly spend limit set in the Console |
| Model | Claude Haiku 5.5 (`claude-haiku-5-5`), the cheapest current Claude model; the Worker refuses any other model |
| List price | $0.10 per million input tokens, $0.50 per million output tokens; web search about $0.01 each (Console, 3 Dec) |
| Price per answer | about $0.0015–$0.0023 measured in testing (118,570 tokens in, 6,245 out, 2 web searches, about 15–23 answers); tokens alone are about $0.001 |
| Per 1,000 questions | about $1.50–$2.30 |
| Settings | low "effort" for explaining computed results; structured answer card for Today's action (its approve amounts are drawn from the policy code, not the AI's text); web search only for news, at most 2 searches per answer |
| Where the key lives | Only as the Cloudflare Worker secret `ANTHROPIC_API_KEY`, never in the page, the repository or a chat. The other keys (`FINNHUB_KEY`, `TWELVE_DATA_KEY`, `ALPHA_VANTAGE_KEY`) and the SEC contact (`SEC_USER_AGENT`) are Worker secrets too. The page source and the repository were searched for key patterns before every push. |
| Limits | 60 AI questions per visitor per hour; the Worker accepts requests only from the GitHub Pages address |

## 3. AI-use log: the consequential steps

AI (Claude, through Claude Code) wrote the pipeline, the page, the Worker and most first drafts of the documents; Gemini (through the agy command-line tool) drafted the first memo, handover, cover and deck. JL set the goals, made the decisions and checked the results. The two catch logs (`CATCH-LOG-HUMAN.md`, 37 items found by JL; `CATCH-LOG-AI.md`, 34 found by Claude) hold the full record. The steps that mattered:

| # | Step | What AI did | How it was checked | Result |
|---|---|---|---|---|
| 1 | Reshape the SEC data | Wrote the extraction of 123.9m facts into 116,230 company-year rows, handling renamed labels and repeated figures | Row and revenue totals reconciled at each step; Nucor's figures worked by hand from its 10-Q | **Accepted** |
| 2 | Modernise Graham's rules | Proposed sector-relative valuation, inflation-adjusted size and buybacks counted in criterion 4 | Each change tested on the data first (I1, I4, I8); predictions logged before running | **Accepted, after JL's corrections**: JL found market-wide shocks (H1), too many perfect scores (H4), 107 Invest firms (H5) and zero scores for below-average results (H7); the rules were changed (A2, A5–A7) |
| 3 | Young companies | — | JL asked whether new listings like CoreWeave should look like failures (H14) | **Corrected**: a "Too new" rating added (A8), tested with a predicted change test |
| 4 | Headline figure | Computed the FY2024 split (0.8% Invest) | Recounted in PowerShell, outside the pipeline: exact match (11 / 642 / 646) | **Accepted** |
| 5 | Stored insight wording | Wrote "about 1 in 14" for the 0.8% Invest share | JL's test 6 showed the chat repeating it; 11 of 1,328 is about 1 in 120 | **Corrected** (AI24, H19): the wording is now computed from the counts |
| 6 | Thresholds | Built them from FY2024 large firms only | The lecturer's feedback: the 100,000-row rule applies after filtering | **Corrected** (A9): 101,269 company-years; an all-firm alternative tested and rejected (Invest 11 → 2) |
| 7 | "hold:" rule | Matched the word "hold" anywhere in a note | Caught by Claude when TXT's "already hold" withheld its budget (AI7) | **Corrected**: only notes starting with "hold:" |
| 8 | Chat facts | Gave the AI too little data: NVDA "has no rating" (H15), ANT unknown (H17–H18), Nucor's price searched on the web (H20) | JL's tests on the live page, with expected answers worked out first | **Corrected** in four rounds; every retest logged in `TEST-LOG.md` |
| 9 | Chat retractions | The AI took back correct answers when the data changed (H21, H25, H28, H31) | JL's retests; local replays showed the data was present | **Corrected**: the AI gets the live and what-if ratings side by side, and the rule that an answer right at the time is never "corrected" |
| 10 | Expected test answers | Worked out test 2's expected answer | The tool named a second weak criterion (P/E 76.2) that the expectation missed | **Qualified**: AI22 logged as Claude's error; the tool was right |
| 11 | Insight recounts | Wrote PowerShell recounts for I2 and I6 | The first I2 recount disagreed with the pipeline (304 vs 263 firms) | **Corrected**: a PowerShell quirk, not the pipeline (AI25); the recount then matched exactly |
| 12 | Case study | Found AIEQ's filings and drafted the case | JL opened the N-CSR and confirmed the table and page (page 2); the proposal's "30–70 stocks" corrected to the prospectus's "30 to 200" (AI21) | **Accepted, after correction** |
| 13 | Live sources | Chose Alpha Vantage first, then Finnhub | Alpha Vantage refused Worker requests (AI8); Finnhub's terms need written approval for derived results (F3, still unanswered) | **Qualified**: Finnhub in use, the open permission stated in the report |
| 14 | Patch scripts | Edited files through shell scripts | Control-character scans after every edit; three backspace bugs and one duplicated page caught (AI4, AI12, AI14, AI16, AI18) | **Corrected**; edits now checked by scan, syntax check and tests before each push |
| 15 | Gemini drafts | Drafted the memo, handover, cover, deck and diagram | Claude checked each against the source files; JL reviewed | **Corrected** (AI26): the deck was rebuilt; the diagram and memo no longer claim a working Alpha Vantage fallback or an unverified row count |
