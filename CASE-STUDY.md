# Case study: an AI that picks stocks (AIEQ)

## The case

In October 2017 EquBot and ETF Managers Group launched the **AI Powered Equity ETF (AIEQ)**, now run by Amplify ETFs, as stock selection by artificial intelligence.

**Central claim.** The fund's summary prospectus (Form 497K, filed 31 January 2023, section "Principal Investment Strategies") says the EquBot model:

> "identifies approximately 30 to 200 companies with the greatest potential over the next twelve months for appreciation"

and that it "runs on the IBM Watson™ platform".
Source: sec.gov/Archives/edgar/data/1467831/000089418923000842/etfmgaipoweredaieqsummaryp.htm

**What happened.** The fund's annual shareholder report (Form N-CSR, Amplify ETF Trust, file 811-23108, reporting period ended 30 September 2025, filed 5 December 2025; table "Annual Average Total Return (%)" for the Amplify AI Powered Equity ETF) shows:

| | 1 Year | 5 Year | Since Inception (10/17/2017) |
|---|---|---|---|
| Amplify AI Powered Equity ETF (NAV) | 19.68% | 8.71% | **9.60%** |
| S&P 500 TR | 17.60% | 16.47% | **14.73%** |

Source: sec.gov/Archives/edgar/data/1633061/000113322825013241/, **page 2**, quoted as printed: "Amplify AI Powered Equity ETF NAV 19.68 8.71 9.60" and "S&P 500 TR 17.60 16.47 14.73" (checked by the analyst, 3 Dec 2026).

The claim is **undercut over the long run**: the AI's picks returned about 5 points a year less than holding the S&P 500, and a good recent year (19.68% vs 17.60%) did not make up for it. Its January 2026 prospectus describes it as tracking an index built from an "AI forecast", no longer picking stocks actively.

## The technology in plain language

A machine-learning model learns patterns from large amounts of past data: prices, financial statements, news articles. It then scores each company on how likely its shares are to rise over the next year, and the fund buys the highest scores. Nobody writes the rules; the model finds them. That is its appeal (it can weigh thousands of signals) and its weakness. It can learn patterns that held only by chance, and it cannot explain in plain words why it picked a stock.

## What it means for this decision and this tool

**What it suggests we should expect.** More data and more AI do not reliably beat the market. Our own back-test points the same way: firms rated Invest on FY2014 data had far fewer loss years (10.6% vs 70.0%) and failure exits (1.1% vs 37.4%) than Avoid firms, but *lower* median earnings growth. A screen can find safer businesses without promising higher returns.

**What is different in our context.** Graham's modern screen does not ask AI to pick stocks. Code applies seven published, testable rules to SEC filings, with thresholds taken from 15 years of data. The AI (Claude) only explains the result and cannot change a score. Every number traces to a filing and a date, and a person (the Finance Business Manager) makes the final call. Where AIEQ is a black box, the screen is a glass box.

**Implications.**
- *Strategy:* treat the screen as a disciplined filter for safety, not a return engine; benchmark it against simply holding the index.
- *Operations:* keep the rules in code and the AI in an explaining role, so results can be reproduced and audited.
- *Performance:* judge it over full cycles, not one good year, as AIEQ's 12-month figure shows.
- *Customers and stakeholders:* explainable reasons ("price is 17× earnings against a sector typical 23×") build more trust than "the model says so".

*Note:* the proposal said "30–70 stocks"; the prospectus says "approximately 30 to 200 companies", corrected here.
