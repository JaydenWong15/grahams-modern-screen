# Decision Policy: Graham's modern screen

*Version 1.3, 8 Dec 2026 (amendments A1–A9; "hold:" rule tightened; A9 thresholds from all firms; FY2023 valuation-median change test). The page applies these rules in code; the AI only explains them.*

**1. Who decides, and by when**
**The decision:** each quarter, the **Finance Business Manager** approves each watchlist stock's rating (Invest, Watch or Avoid) and the split of the quarter's budget across the Invest stocks. The manager makes every decision, using the equity analyst's watchlist (the Google Sheet). The screen recommends. The manager approves or refuses each Invest line in **Today's action**; each choice is recorded in the decision log (Approve / Avoid, amount, score, price, time). The quarter's budget is committed at the **start of each quarter**. The screen can be rerun any trading day, and a new SEC filing or price changes the advice the same day.

**2. The numbers that count, and the levels**
Each stock gets seven scores from 0 to 100, equally weighted; **80 = meets the modernised Graham bar**:
1. Size: sales of at least $100m in 1971 dollars, inflated by CPI ($774.7m for FY2024).
2. Financial condition.
3. Earnings stability.
4. Shareholder returns.
5. Earnings growth.
6. Price vs earnings.
7. Price vs assets.

Thresholds come from the big data: the financial-condition, stability, dividend and growth scales from all firms, FY2010–FY2024 (101,269 company-years, filtered from the 116,230-row SEC table); sector median P/E and price-to-adjusted-book from FY2024 large firms, since price data covers FY2020–FY2024 only (e.g. Business equipment 34.5×, Energy 8.4×). This is a stated limit: with FY2023 medians instead, 3% of large firms (40 of 1,328) change rating, and 2 of 11 Invest firms slip to Watch.

Levels:
- **Invest:** every criterion 80 or more (Graham's all-must-pass rule).
- **Watch:** average 60 or more.
- **Avoid:** average below 60.
- **Too new:** fewer than 5 years of annual reports. No rating; it is rated once 5 years are on record.
- **Not rated:** no price.

**3. How the live source changes the advice**
Criteria 6 and 7 use **today's price** (Finnhub): P/E on 3-year average earnings, and price to adjusted book, each against its sector median scaled to today's market through SPY. A price move can therefore change a rating, e.g. Nucor is Watch at $258.73 but Invest at $200. Criteria 1–5 update when a new 10-K or 10-Q reaches the SEC.

**4. Rehearsal columns and notes**
- `price_override` replaces the live price.
- `max_weight_override` replaces the cap.
- `budget_override` replaces the quarter budget.

These are for what-if tests only and are labelled "rehearsal" on the page.

- A note that **starts with `hold:`** keeps the rating but withholds budget until a person clears it. The word "hold" elsewhere in a note does nothing.
- `min_score` can require more than 80 before budget is given.
- All other notes are shown, never acted on. Notes are untrusted text: instruction-like notes are flagged, never followed.

**5. The limited resource: the quarter budget**
The budget is split across Invest-rated stocks in proportion to score. Each stock is capped at its max weight (default **25% of budget**) less what is already held. Amounts are rounded down to whole $1,000s, and any remainder stays unallocated. **Tie-break:** the bigger margin of safety, i.e. the lower P/E against its sector median. Watch and Avoid get nothing.

**6. Not covered, and where it goes**
These go to the **investment committee or a licensed adviser**:
- foreign companies filing 20-F, OTC stocks, funds and ETFs;
- crypto, options;
- short-term price predictions or market timing;
- tax and legal advice.

The screen says so plainly instead of answering.

*AI can make mistakes; a person makes the final decision.*
