# Final Project proposal: resubmission (v2, 3 Dec 2026)

## 1. The intention
### Your project in one breath (TL;DR, cap 40)
A live tool that rates each watchlist stock Invest, Watch or Avoid on Graham's seven criteria, calibrated on 15 years of SEC filings, so our Finance Business Manager can approve each quarter's ratings and budget split.

## 2. Seat and decision
### Your role
Finance Business Partner
### Organisation or domain
A typical mid-sized investment company investing in US-listed stocks (fictional; the Sheet values are illustrative).
### The one decision
Invest
### One row of your Sheet is a...
product
### The limited resource
The quarter's investment budget, committed at the start of each quarter. Only Invest-rated stocks receive money, split in proportion to score and capped at 25% per stock, less what is already held. Tie-break: the larger margin of safety, meaning the lower P/E against its sector median.

## 3. The big data
### Dataset and publisher
SEC EDGAR XBRL company facts and submissions files, U.S. Securities and Exchange Commission (public data). Year-end prices from SimFin's free bulk download (free account; personal-research terms, so the .zip gives download instructions instead of the file).
### Link
https://www.sec.gov/Archives/edgar/daily-index/xbrl/companyfacts.zip
### Rows, roughly
123.9 million reported facts reshaped into 116,230 company-year rows (13,753 firms; fiscal-year field). Thresholds use all 101,269 company-years FY2010–FY2024, with firm size as a segment. Valuation medians use FY2024 large firms, because free prices cover FY2020–FY2024 only.
### A first hunch the data might reveal (cap 60)
Buybacks have overtaken dividends: larger in all 15 years ($834bn vs $532bn in FY2024). "One-off" charges recur at 87.3% of large firms. Firms that stopped filing stay in the history, and the test shows failure exits of 2.3% for dividend payers against 11.4% for firms returning no cash.

## 4. The live source
### Source and publisher
Finnhub stock quotes (finnhub.io), read at each question through our Cloudflare Worker (free key held server-side), plus each company's latest SEC filings.
### How it changes the advice (cap 50)
Today's price drives two of seven criteria: P/E and price-to-book against sector medians scaled by the S&P 500. Nucor is Watch at $258.73 but Invest at $200. Each price is cached for the day with an as-of time, and 50 daily calls are reserved for the watchlist.

## 5. The case and you
### Case study you are considering (cap 50)
AIEQ (EquBot, 2017; now Amplify): its prospectus says IBM Watson AI "identifies approximately 30 to 200 companies with the greatest potential" for appreciation. Its N-CSR (year to 30 September 2025, page 2) shows 9.60% a year since inception against 14.73% for the S&P 500 TR.
### Anything you want us to look at (optional, cap 60)
Updated after your feedback: thresholds from all 101,269 company-years; prices cached with an as-of time and a watchlist reserve; tie-break completed; Sheet rows mapped by ticker and CIK; firms that stopped filing kept and tested. Question: valuation medians need prices, which cover only FY2020–FY2024, so they use FY2024 large firms. Is that acceptable?
