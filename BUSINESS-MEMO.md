# Business Memo: Adopting Graham's Modern Screen

**To:** Finance Business Manager  
**From:** JL, Equity Analyst  
**Date:** 8 December 2026  
**Subject:** Recommendation to adopt Graham's modern screen for quarterly watchlist allocation

## What the tool changes

**Graham's modern screen** replaces manual watchlist checks with a repeatable daily one. Built on 116,230 company-years of SEC filings (101,269 after filtering to FY2010–FY2024, which set the thresholds), the page reads your Google Sheet, Finnhub prices and the latest SEC filings, then runs seven modernised rules in code. Every number shows its source and date.

## Decisions supported and boundaries

**The decision:** each quarter, you approve the ratings and the budget split. The tool rates each US stock **Invest** (all seven criteria 80+), **Watch** (average 60+), or **Avoid** (below 60), applies the 25% cap and `hold:` notes, and suggests amounts. Today it allocates **$850,000** across four Invest stocks (DHI, LEN, CTSH, TXT), leaves **$150,000** unallocated, and keeps Nucor on Watch at $258.73.

It must **never** decide alone. Foreign filers, OTC stocks, funds, crypto, options, market timing, tax and legal questions go to the investment committee or a licensed adviser.

## Recommendation, alternative tested, and reversing condition

**Adopt the screen as a safety filter**, judged against the S&P 500, not expected to grow faster. In our FY2014–FY2024 back-test, Invest-rated firms had far fewer loss years (10.6% vs 70.0% for Avoid) and failure exits (1.1% vs 37.4%), despite lower median real EPS growth (4.8% vs 8.1% a year).

We tested one alternative explanation: that Invest firms only *look* safer because failed firms drop out of the data (survivorship). They do not: the SEC history keeps every acquired or failed firm, and the back-test follows all FY2014 firms to FY2024 without prices. The price file under-covers firms that stopped filing (55% vs 76% priced in FY2020), so prices are used only for today's snapshot. We also tested setting P/E and price-to-book medians from all firms: Invest fell from 11 firms to 2, so we kept large-firm medians.

**Limit:** prices cover only FY2020–FY2024, so valuation medians use FY2024 large firms. With FY2023 medians, 40 of 1,328 large firms (3%) change rating; 2 of 11 Invest firms (UFP Industries, Cognizant), both at 80.1–80.2 on price-to-book, slip to Watch. **Take from this:** ratings are stable, but an Invest stock within a few points of 80 on price is borderline; check it before approving.

**What would reverse this recommendation:** suspend live allocation use if Invest failure exits exceed Watch (2.9%), if Invest stops being selective (currently 0.8%, or 11 of 1,328 large firms), or if Finnhub refuses permission for derived results.

## What the AIEQ case implies

Launched in October 2017, the Amplify AI Powered Equity ETF (AIEQ) claimed its IBM Watson model picks 30 to 200 stocks with the greatest appreciation potential (Form 497K, 31 January 2023). Yet its annual report (Form N-CSR, 30 September 2025, page 2) records 9.60% annualised NAV return since inception versus 14.73% for the S&P 500 TR AI stock-picking does not reliably beat the index, so we keep rules in auditable code, use AI only to explain, and benchmark against the S&P 500.

## Monthly running cost

At 1,000 questions a month, **Claude Haiku 5.5** (`claude-haiku-5-5`, $0.10 per million input tokens, $0.50 per million output tokens, $0.01 per web search) costs about **$1.50–$2.30** a month. Code computes every score and amount, so a different model changes only the wording, never a score.

## Risks and safeguards

- **Wrong number:** rules run in code, with 26 engine tests, a hand-worked Nucor 10-Q check and independent recounts.
- **Source going down:** each price is cached for the day and shown with its time; a stock with no price shows "Not rated", never a guessed rating; a failed nightly SEC refresh keeps the previous scores.
- **Leaked key:** keys live only in the Cloudflare Worker; pushes are scanned and a monthly spend cap limits damage.
- **Over-trust:** the AI cannot change a score; the page says AI can make mistakes, and every Approve/Avoid is a logged human choice.

## Public sources

1. ETFMG / Amplify AI Powered Equity ETF Form 497K (31 Jan 2023): https://www.sec.gov/Archives/edgar/data/1467831/000089418923000842/etfmgaipoweredaieqsummaryp.htm  
2. Amplify ETF Trust Form N-CSR (period ended 30 Sep 2025, p. 2): https://www.sec.gov/Archives/edgar/data/1633061/000113322825013241/
