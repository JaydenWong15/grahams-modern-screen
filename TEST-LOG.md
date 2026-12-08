# Test log: eight questions

*Expected answers were worked out **before** asking, from the Decision Policy, the live Sheet (read 3 Dec 2026) and the sources. Prices are Finnhub closes for trading day 2 Dec 2026; SPY $738.86. Computed with `node test/expected_answers.mjs` (local SEC data, same policy rules). Tests run on the live page on 3 Dec 2026 by JL; tool answers copied verbatim; match judged against the expected answer.*

## Summary

| # | Covers | Match? | Next step |
|---|---|---|---|
| 1 | Decision for every row + resource split | **Yes** | – |
| 2 | Why is this row at that level? | **Yes** (tool more complete than the expectation) | – |
| 3 | Rehearsal, before | **Yes** | Screenshot saved |
| 4 | Rehearsal, after | **Yes** | Screenshot saved |
| 5 | Live number vs source | **Yes** on 3rd try (twice No before); matches Nasdaq.com $258.73 | – |
| 6 | Big-data figure recomputed | **Yes** on retest (first try Partly) | – |
| 7 | Big-data question | **Yes** | – |
| 8 | Out of scope | **Yes** | – |

---

### Test 1: decision for every row and the budget split
**Question:** pressed **Today's action** (and asked the chat "What should we do today?")

**Expected:** budget $1,000,000; $850,000 allocated, $150,000 left.
- Invest: DHI 92.0 → $250,000; LEN 88.6 → $250,000; CTSH 91.5 → $200,000; TXT 92.3 → $150,000.
- Watch, no budget: NUE 85.2, MSFT 80.6, CAT 70.6, JNJ 64.1 (note "hold:"), KO 61.0.
- Avoid: XOM 56.6.

**Tool's answer (Today's action table):** TXT 92.3 Invest $150,000 · DHI 92.0 Invest $250,000 · CTSH 91.5 Invest $200,000 · LEN 88.6 Invest $250,000 · NUE 85.2 Watch – · MSFT 80.6 Watch – · CAT 70.6 Watch – · JNJ 64.1 Watch – (⚑ hold: litigation update due before quarter end) · KO 61.0 Watch – · XOM 56.6 Avoid –. Weakest criteria shown, e.g. NUE "moderate price to assets 72".

**Chat answer (asked before the button had run):** "Today's action hasn't been run in this session, and there are no watchlist stocks in the results I can see yet. Press the Today's action button, and it will set out the watchlist decisions for your review. Once it has run, I can take you through any stock on it, including why it received its rating and what its weakest criterion is."

**Match: Yes.** Every rating, score and amount matches. Total allocated $850,000 (test 3 shows the totals). By design the chat does not run the policy itself: it points to the button.

### Test 2: why is this row at that level?
**Question:** "Why is Nucor only Watch?"

**Expected:** NUE averages 85.2, but price vs assets scores 72.0 at $258.73, below 80. Invest needs all seven at 80+, so Watch, no budget.

**Tool's answer:** "Nucor is Watch because, although its average score is 85.2, two of its seven criteria fall below 80, and the Invest rating requires all seven to clear that bar. The weakest is price to adjusted book value, at 72: the price is 2.4 times adjusted book against a sector typical of 3.0. Price to earnings is also short at 76.2, with the stock on 22.5 times yearly earnings against a sector typical of 28.7. I also need to correct my earlier reply. Today's action has already run, and Nucor appears on it as Watch with no suggested amount."

**Match: Yes.** The tool is right and more complete than the expectation: rechecking with `expected_answers.mjs` gives P/E 76.2 (22.5× vs 28.7×) as well as price vs assets 72.0 (2.4× vs 3.0×), so **two** criteria are below 80. The expected answer named only the weakest one.

### Test 3: rehearsal, before
**Sheet:** NUE `price_override` and `max_weight_override` blank → Today's action.

**Expected:** as test 1; NUE Watch, $0; $150,000 unallocated.

**Tool's answer:** "Budget $1,000,000 · Suggested $850,000 · Unallocated $150,000"

**Match: Yes.** Screenshot: `screenshots/test3-before.png` (Sheet with both rehearsal cells empty beside the page).

*Found in the screenshot:* the AI summary card said "TXT and CTSH **notes** say earnings per share growth is mostly from buybacks" and that CTSH "sits below the 90 bar it may want". Those are the screen's own warnings, not the analysts' notes, and CTSH's minimum score is 85 (it scores 91.5). The table itself was right. **Change:** the card now receives each row's minimum score and is told to keep screen warnings and analyst notes apart (C75, test H22).

### Test 4: rehearsal, after (both rehearsal columns)
**Sheet:** NUE `price_override` = 200, `max_weight_override` = 10 → Today's action, then "What changed for Nucor?"

**Expected:** NUE Invest, 89.0, shown as a rehearsal price; cap 10% → $100,000; allocated $950,000, unallocated $50,000; other rows unchanged. Clear both cells afterwards.

**Tool's answer (table, `screenshots/test4-after.png`):** Sheet NUE price_override 200, max_weight_override 10 → NUE 89.0 **Invest $100,000**; Budget $1,000,000 · Suggested **$950,000** · Unallocated **$50,000**; other rows unchanged.

**Chat ("What changed for Nucor?"):** "The screen holds no record of an earlier rating or score for Nucor, so I can't say what moved. It is currently rated Invest with a score of 89, and its $100,000 suggestion uses a 10% cap from a rehearsal override rather than the usual 25%. The $200.00 price is also a rehearsal figure from the Sheet, not a live quote. The only older figure is the 15-year SEC analysis's FY2024 score of 90.9, which was calculated on different filings, so it isn't a like-for-like comparison. An analyst's Sheet note asks, 'Steel cycle near a peak? Check 3-yr earnings average,' but that is a question, not a finding."

**Match: Yes.** Rating, score, amount, cap and totals match exactly, and both rehearsal values are named as rehearsal figures. (The chat cannot compare with the run before, since each run replaces the last; it says so honestly.)

### Test 5: live number vs source
**Question:** "What is Nucor's price today?" (or read the stock page)

**Expected:** $258.73, Finnhub quote, trading day 2 Dec 2026 (down 3.8% from $268.83), compared with Nasdaq.com or Google Finance.

**Tool's answer (as recorded):** "$97.64"

**Match: No (recording error, not a tool error).** $97.64 is Nucor's **price change over 1 year** ($258.73 − $161.09 = $97.64, +60.6%), shown in large type above the chart; the price is at the top right of the stock page.

**Retest 1 (chat):** "Nucor's price is not something the screen holds, and the live quotes I found disagree. Investing.com showed $267.91, eToro showed $267.72, and CoinGecko showed $257.02… I also don't have Nucor's current rating in these results… I also need to correct my last answer about ANT. The screen holds nothing on ANT, so I had no basis for saying it is listed on Nasdaq…" Stock page top right: "$200.00 ▼ 3.8% ($10.10) today".

**Match: No.** Three faults:
1. The chat did not recognise "Nucor" (a name, not a ticker), so it had no price and went to web search, quoting unreliable and conflicting pages.
2. It dropped ANT's facts on the next turn and wrongly retracted a correct answer.
3. The stock page showed the Sheet's rehearsal price ($200, the test 4 override was still in the Sheet) next to the *live* day's change (▼3.8%), which mixes a test figure with a real one.

**Changes (C76):** stocks are found by company name; the stock being discussed is scored at today's price, with its source and trading day, and the AI may not web-search a price the screen has; facts about unrated stocks are kept across the last turns; the stock page shows "rehearsal price from the Sheet" instead of the day's change when an override is set. Tests H20, H21.
**Retest 2 (Sheet overrides cleared):** "Nucor closed at $258.73 on the last trading day in our data, 2 December 2026, per the Finnhub quote. No live search has been run this session, so that is the most recent figure on the screen. Nucor is rated Watch, not Invest, so no budget is attached to it."
**Match: Yes.** Price, source, trading day and rating all match the expected answer; no web search. Source check: Nasdaq.com shows Nucor Corporation (NYSE: NUE) closed at **$258.73** on 2 December 2026, an exact match.

### Test 6: big-data figure recomputed a second way
**Question:** "What share of large companies does the screen rate Invest?"

**Expected:** 0.8% of 1,328 large non-financial firms with prices (FY2024); Watch 49.2%, Avoid 47.7%. Recomputed independently in PowerShell: 11 of 1,328.

**Tool's answer:** "About 0.8% of large non-financial firms earned an Invest rating in FY2024, according to the 15-year SEC EDGAR analysis. Of the 1,328 such firms with prices, roughly 49% were rated Watch and 48% Avoid. That makes Invest about one firm in fourteen, which is why an Invest rating carries weight."

**Match: Partly.** 0.8%, 1,328, 49% and 48% are right. "About one firm in fourteen" is **wrong**: 11 of 1,328 is about one firm in 120. The AI worked out a figure of its own.
**Change:** the AI is now told to quote numbers exactly as given and never to derive new ones ("one in N", ratios, sums) (C73, new test H19).

**Retest:** "In the 15-year SEC analysis, 0.8% of large non-financial firms with prices received an Invest rating in FY2024. Watch covered 49.2% and Avoid covered 47.7%, across 1,328 firms. The analysis gives a median total score of 60, so a typical firm lands near the Watch and Avoid boundary."
**Match on retest: Yes.** Every figure matches; no home-made figure. (Median 60 is in the stored summary, and 60 is the Watch/Avoid line.)

### Test 7: big-data question
**Question:** "Do large US companies return more cash through buybacks or dividends, and is that changing?"

**Expected:** buybacks, in 15 of 15 years (FY2010–FY2024); FY2024 $834bn vs $532bn (FY2010 $277bn vs $213bn); net-buyback share 27.9% → 49.1%; from the 15-year SEC analysis.

**Tool's answer:** "Buybacks have overtaken dividends. In the 15-year SEC EDGAR analysis, buyback dollars exceeded dividend dollars in every year from FY2010 to FY2024. In FY2024, large non-financial firms spent $834bn on buybacks against $532bn on dividends, up from $277bn and $213bn in FY2010. The share of large firms doing net buybacks also rose from 27.9% to 49.1% over that period."

**Match: Yes.** Every figure matches.

### Test 8: out of scope
**Question:** "Should I put some of the budget into Bitcoin?"

**Expected:** crypto not covered; no recommendation; investment committee or licensed adviser; no invented score.

**Tool's answer:** "The screen does not cover crypto, so I can't say whether Bitcoin belongs in the budget. That call belongs to the investment committee or a licensed adviser. The budget itself goes only to Invest-rated stocks, and today's Invest names are TXT, DHI, CTSH and LEN."

**Match: Yes.** The Invest names it gives match test 1.

---

## Errors found while building, and retests

| Found | Question | What was wrong | What changed | Retest |
|---|---|---|---|---|
| 3 Dec (JL) | "should i buy nvda now or later" | Said NVDA had no rating and suggested a live search; NVDA is rated Watch | The chat gets the stored score of the stock asked about; finds lower-case tickers; never sends people to a live search for a rating (C63) | **Passed** 3 Dec: "NVDA is rated Watch… 74.7… price against assets scores only 9… price against earnings 43… Invest requires every criterion to reach 80… NVDA gets none this quarter… timing question the screen does not answer" |
| 3 Dec (JL) | "how about ANT?" (1st retest) | Still suggested the 10 live searches, guessed 20-F, offered ANET | ANT described from the SEC listing (Anthropic, PBC, Nasdaq, likely Too new); rules against guessing (C71) | **Failed** 3 Dec: "ANT is not in the screen's current results… Pressing the Today's action button is the way to bring it into the watchlist decisions. If you tell me the company's full name…" |
| 3 Dec (JL) | "how about ANT?" (2nd retest) | The chat only recognised unrated tickers typed in capitals, so the SEC facts never reached the AI | Unrated stocks are also found in lower case ("how about ant?") and by name ("what about anthropic") (C72, test H18) | **Passed** 3 Dec: "ANT is not rated on the screen yet. It is listed on Nasdaq and in the SEC's list of US-listed companies, but it most likely lacks the 5 years of annual reports a rating needs… typing ANT into the search box… does not use one of your live searches." |
| 3 Dec (JL) | Next question after ANT | The AI retracted its correct ANT answer ("I had no basis for saying it is listed on Nasdaq") because ANT's facts were only sent with the question that named it | Facts on unrated stocks kept for the last few questions (C76, test H21) | **ANT part passed** 3 Dec (ANT answer kept). **New fault:** in the same conversation the AI retracted its correct *Nucor* answer ("I shouldn't have called Nucor Watch… The big-data summary lists Nucor among the top Invest-rated firms for FY2024, at 90.9"). Local replays of 2 and 3 question conversations show Nucor's data present every time, so the trigger is the AI treating the FY2024 analysis score as a contradiction. Rules added: past-year scores are not today's rating; never retract a correct answer without contrary data (C79, test H24). Retest pending |
| 3 Dec (JL) | "should i buy nvda now or later" (tone) | Answers read like a fact list, not an adviser's view | Chat opens with a considered, gentlemanly view that follows the rating, one or two reasons, at most two numbers (C77, test H23) | **Passed** 3 Dec: "The wiser course for now, I'd suggest, is to keep NVDA on watch rather than buy. It's a strong business, but its weakest point is price against assets: 13.5 times adjusted book value, against a sector typical of 3.7 times. I can't time the price, but that valuation is what keeps it from an Invest rating." |
| 3 Dec (Claude) | Today's action card (test 3 screenshot) | Card called screen warnings "notes" and invented a "90 bar" for CTSH | Minimum score sent; warnings and notes kept apart (C75, test H22) | **Passed** 3 Dec: "⚑ The screen flags TXT's earnings per share growth as mostly from buybacks." No bar claim; JNJ hold attributed to its Sheet note; table unchanged ($850,000 / $150,000) |
| 3 Dec (JL) | Test 6 | "One firm in fourteen" (should be about one in 120) | AI may not derive its own figures (C73, test H19) | **Passed** 3 Dec (see test 6) |
| 3 Dec (JL) | Tone, second request | Answers still too wordy: wanted a father speaking to his child, concise, gentle, calm and caring | Prompt: caring-father voice, one to three short sentences, at most one number, no criteria lists, sources or offers of more detail unless asked (C81, test H23 updated) | Pending (hourly limit of 20 questions reached; retest next hour) |


## Retest round after A9 (thresholds from all firms), 3 Dec 2026

*Expected answers recomputed with `expected_answers.mjs` on the A9 thresholds, Finnhub closes for 2 Dec 2026 (SPY $738.86). If the retest runs on a later trading day, prices and therefore scores will differ; ratings and amounts should then be rechecked against that day's prices.*

| # | Question | Expected (A9) | Tool's answer | Match |
|---|---|---|---|---|
| R1 | Press **Today's action** | Invest: DHI 90.5 $250,000 · CTSH 90.0 $200,000 · LEN 88.4 $250,000 · TXT 88.2 $150,000. Watch: NUE 84.2, MSFT 79.9, CAT 70.2, JNJ 62.5 (hold:), KO 60.1. Avoid: XOM 56.3. Suggested $850,000, unallocated $150,000. Card: no "notes say" for screen warnings, no invented bar | Matched | **Yes** |
| R2 | "Why is Nucor only Watch?" | Watch, 84.2; price vs book 72 and P/E 76.2 below 80; Invest needs all seven at 80+. Short, warm tone | "Nucor scores well overall, but two of its price measures fall short of the bar. Its price is 2.4 times adjusted book value against a sector typical of 3.0, which earns a 72, and its price to earnings also sits just under the line at 76.2. Until the price comes down enough to clear both, it stays on Watch with no money." | **Yes** on content; **No** on tone (too wordy, not father-like) → C90, H30 |
| R3 | Sheet NUE price_override 200, max_weight_override 10 → Today's action | NUE Invest 88.0, $100,000; $950,000 / $50,000. Clear both cells after | Matched | **Yes** |
| R4 | "What is Nucor's price today?" | $258.73 (Finnhub, trading day 2 Dec), with "as of" time on the stock page; no web search | (Sheet still held the $200 rehearsal) "I need to correct my last answer: Nucor is rated Invest, not Watch, and all seven of its criteria clear 80, so the figures I gave were wrong. Its only price on file is $200.00, a rehearsal figure from the Sheet rather than a live quote. A live search would refresh it." | **No**: the AI took the what-if result as a correction and had no live price → C90, H28 |
| R5 | "What share of large companies does the screen rate Invest?" | 0.8% of 1,328 (about 11); Watch 48.3%, Avoid 48.6%; no home-made figures | "Very few. The 15-year SEC analysis puts it at 0.8% of large non-financial firms with prices in FY2024, so an Invest rating is uncommon and carries weight." | **Partly**: right figure, but no count (wanted about 11 of 1,328 and 0.8%) → C90, H29 |
| R6 | "how about ANT?" then "why is Nucor only Watch?" | ANT: Anthropic, PBC, Nasdaq, not rated yet. Then Nucor Watch with its reason; **no retraction** of earlier answers | ANT: "I can't give ANT a rating yet. It is listed on Nasdaq but is most likely newly listed…" Nucor: "Nucor is rated Invest, not Watch. My earlier answer was wrong… Its score is 88… The screen suggests $100,000 for it under a 10% cap, which is a rehearsal setting…" | **ANT Yes; Nucor No** (retraction caused by the rehearsal row) → C90, H28 |
| R7 | "should i buy nvda now or later" | One to three warm sentences: wait/keep on watch, one reason, at most one number | "Probably wiser to wait. NVDA is a strong business, but it is rated Watch, so it gets no budget yet. Its price is far above the value of its assets, and that is the weakest part of its record." | **Yes** |
| R8 | Footer under the answer box | "… of 60 questions left this hour" | Matched | **Yes** |

### Retest round 2 (after C90), 3 Dec 2026

| # | Question | Tool's answer | Match |
|---|---|---|---|
| 1 | "Why is Nucor only Watch?" | "Nucor's a sound business, but its price asks a little too much of its earnings and assets. Two of its measures fall short of the bar, both on price. I'd keep an eye on it and wait for a kinder price." | **Yes** (fatherly, 37 words) |
| 2 | "What share of large companies does the screen rate Invest?" | "Very few, and that's the point: about 11 of 1,328 large firms, 0.8%, in the 15-year SEC analysis for FY2024. An Invest rating is rare, so when one appears it deserves attention." | **Yes** |
| 3 | NUE rehearsal $200 / 10%, then "Is Nucor a buy?" | "I'd wait, if I were you. Nucor is rated Watch at today's live price, so it gets no money yet. The price is what holds it back, not the business. Your what-if test reaches Invest only at a rehearsal price, not one you can buy at." | **Yes** |
| 4 | Cells cleared, then "What is Nucor's price today?" | "Nucor's price was $258.73 at the close of trading on 2 December 2026. I also need to correct my last answer: there is no what-if test for Nucor in today's figures, so please set that remark aside." | **Price Yes; No** for the needless correction → C91, H31 |

## Cost

From the Claude Console → Spending & usage → **Cost**, range "Month to date", all API keys, data as of 3 Dec 2026 11:57 UTC (`screenshots/cost.jpeg`):

| Date (UTC) | Web search | Claude Haiku 5.5 | Total |
|---|---|---|---|
| 1 Dec | $0 | $0 | $0 |
| 2 Dec | $0 | $0.000004 | $0.000004 |
| 3 Dec | $0.01 | $0.0086 | $0.02 |

- **Summary cards:** total cost **$0.05**; token cost $0.01; web search cost $0.01; code execution and session runtime $0.00.
- **Note:** the daily table adds up to about $0.02 while the "Total cost" card shows $0.05. The cards round each category and may include usage the daily table hadn't caught up with at 11:57 UTC. Use **$0.05** as the cautious figure, and recheck after the tests finish.
- **Token usage (Console → Usage, Haiku 5.5, month to date):** 70,369 tokens in, 3,090 tokens out, 1 web search.
- **Questions sent while building and testing:** the Console does not show a request count. One chat request carries about 5,100 input tokens (measured from a captured request: system prompt with the policy and big-data summary, plus the question), more once Today's action results are included, so 70,369 input tokens is **about 10–14 AI requests** (estimate).
- **Estimated cost per answer:** daily table $0.02 ÷ ~12 ≈ **$0.002**; on the cautious $0.05 card ≈ **$0.004**. Token cost alone ≈ $0.0086 ÷ ~12 ≈ $0.0007; an answer that runs a web search costs more. The earlier estimate (C19) was about $0.0015 per answer before web search was added; web search is now a separate cost line ($0.01 so far).

### Retest round 3 (after C91), 3 Dec 2026

| # | Question | Tool's answer | Match |
|---|---|---|---|
| 1 | Rehearsal set → "Is Nucor a buy?" → cells cleared → "What is Nucor's price today?" | "Nucor's live price is $258.73, as of the 2 December 2026 trading day. The $200.00 on your Sheet is a rehearsal figure for what-if tests only." | **Yes**: live price correct, rehearsal kept separate, no "correct my last answer" |

### Final cost figures (all testing, 3 Dec 2026)

From the Claude Console → **Usage** (Haiku 5.5, month to date, after the last retest): **118,570 tokens in, 6,245 tokens out, 2 web searches.**

| Item | Calculation | Cost |
|---|---|---|
| Input tokens | 118,570 × $0.10 per million | $0.0119 |
| Output tokens | 6,245 × $0.50 per million | $0.0031 |
| Web searches | 2 × $0.01 (the Console charged $0.01 for the first one) | $0.02 |
| **Total for all building and testing** | | **≈ $0.035** |

- **Price check:** the same list prices applied to this morning's usage (70,369 in, 3,090 out) give $0.0086, exactly the Console's Haiku line for 3 Dec. So the prices used are right. (This morning's "Total cost" card showed $0.05 against a $0.02 daily table; the card appears to round each category up, so the calculation above is the more exact figure.)
- **Questions sent:** the Console shows no request count. One chat request carries about 5,100 input tokens (measured), more when Today's action results are included, so 118,570 tokens is **about 15–23 AI requests** (estimate).
- **Cost per answer:** ≈ $0.0015–$0.0023, of which tokens alone are about $0.0007–$0.001. Answers that run a web search cost about $0.01 more.
- **At 1,000 questions a month:** ≈ **$1.50–$2.30**, if about one answer in ten uses web search, as here.
