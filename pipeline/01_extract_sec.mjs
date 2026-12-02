// Step 1 — build the annual company-year panel from SEC XBRL companyfacts.zip
// and attach company metadata (SIC, tickers, exchange) from submissions.zip.
//
// Usage: node pipeline/01_extract_sec.mjs [--ciks 320193,21344] [--out data/derived]
//
// Cleaning rules (documented in the technical appendix):
//  R1  Only annual-report forms: 10-K, 10-K/A, 10-KT, 10-KT/A.
//  R2  Flows (income/cash-flow items) must cover 350–380 days (52/53-week years ok).
//      Stocks (balance-sheet items) are instants at the fiscal year-end date.
//  R3  Fiscal-year end dates = end dates of annual revenue or net-income facts.
//  R4  Fiscal-year label = calendar year of the year-end if it ends Jun–Dec, else year − 1
//      (Compustat convention; e.g. Walmart's year ending 31 Jan 2025 = FY2024).
//  R5  De-duplication: the same fact repeats in later filings as a comparative; keep the
//      value FIRST filed ("as first reported") so back-tests see only what was known then.
//  R6  Tag fallbacks per field, tried in order per year (tags changed over time, e.g.
//      ASC 606 in 2018). Revenue takes the MAX of the total-revenue tags, since some
//      filers report both a total and a component.
//  R7  Money in USD, EPS in USD/shares, counts in shares; other units ignored.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openZip } from './lib/zip.mjs';
import { extractCompany, FIELD_NAMES, FIELDS } from './lib/extract.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) =>
  (v.startsWith('--') ? a.concat([[v.slice(2), arr[i + 1]]]) : a), []));
const OUT = path.resolve(ROOT, args.out || 'data/derived');
const ONLY = args.ciks ? new Set(args.ciks.split(',').map(Number)) : null;
fs.mkdirSync(OUT, { recursive: true });

const tagUsage = {};   // field -> tag -> count of company-years
const stats = { companies_in_zip: 0, parsed: 0, parse_errors: 0, with_annual_data: 0, non_usd_only: 0, rows: 0, raw_facts: 0 };
const rows = [];
const names = new Map();
const latestRows = [];

console.time('companyfacts');
const cf = openZip(path.join(ROOT, 'companyfacts.zip'));
stats.companies_in_zip = cf.entries.length;
let i = 0;
for (const e of cf.entries) {
  i++;
  const cik = +(e.name.match(/CIK(\d+)/)?.[1] ?? NaN);
  if (ONLY && !ONLY.has(cik)) continue;
  let j;
  try { j = JSON.parse(cf.readEntry(e).toString('utf8')); stats.parsed++; }
  catch { stats.parse_errors++; continue; }
  const g = j.facts?.['us-gaap'];
  if (g) for (const t in g) for (const u in g[t].units) stats.raw_facts += g[t].units[u].length;
  names.set(cik, j.entityName);
  const res = extractCompany(j, cik, tagUsage);
  if (!res.rows.length) { if (res.status === 'non-USD only') stats.non_usd_only++; continue; }
  stats.with_annual_data++;
  if (res.splits) stats.companies_with_splits = (stats.companies_with_splits || 0) + 1;
  rows.push(...res.rows);
  if (res.latest) latestRows.push({ cik, ...res.latest });
  if (i % 2000 === 0) console.log(`  ${i}/${cf.entries.length} files, ${rows.length} rows`);
}
cf.close();
console.timeEnd('companyfacts');
stats.rows = rows.length;

// ---- submissions.zip: metadata for the CIKs we kept ----
console.time('submissions');
const keep = new Set(rows.map(r => r.cik));
const sub = openZip(path.join(ROOT, 'submissions.zip'));
const meta = new Map();
for (const e of sub.entries) {
  const mm = e.name.match(/^CIK(\d{10})\.json$/);
  if (!mm || !keep.has(+mm[1])) continue;
  try {
    const s = JSON.parse(sub.readEntry(e).toString('utf8'));
    meta.set(+mm[1], {
      name: s.name, sic: s.sic || '', sic_desc: s.sicDescription || '', entity_type: s.entityType || '',
      category: s.category || '', tickers: (s.tickers || []).join('|'), exchanges: (s.exchanges || []).join('|'),
      fiscal_year_end: s.fiscalYearEnd || '', state_inc: s.stateOfIncorporation || '',
    });
  } catch { /* counted below */ }
}
sub.close();
console.timeEnd('submissions');

// ---- write outputs ----
const csvCell = v => v === null || v === undefined ? '' : (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const cols = ['cik', 'fy', 'fye', ...FIELD_NAMES, 'eps_diluted_adj', 'shares_diluted_adj', 'dps_declared_adj', 'shares_outstanding_adj', 'split_factor', 'dividend_any', 'first_filed'];
fs.writeFileSync(path.join(OUT, 'panel.csv'), [cols.join(','), ...rows.map(r => cols.map(c => csvCell(r[c])).join(','))].join('\n'));
const mcols = ['cik', 'name', 'sic', 'sic_desc', 'entity_type', 'category', 'tickers', 'exchanges', 'fiscal_year_end', 'state_inc'];
fs.writeFileSync(path.join(OUT, 'companies.csv'), [mcols.join(','), ...[...keep].sort((a, b) => a - b).map(c => {
  const m = meta.get(c) || { name: names.get(c) };
  return mcols.map(k => csvCell(k === 'cik' ? c : m[k])).join(',');
})].join('\n'));
stats.companies_with_metadata = meta.size;
const lcols = ['cik', 'annual_fy', 'annual_fye', 'bs_date', ...FIELD_NAMES.filter(f => FIELDS[f][0] === 'stock'), 'shares_now', 'shares_date', 'shares_src', 'q_end', 'ytd_days', 'ytd_cur', 'ytd_old'];
fs.writeFileSync(path.join(OUT, 'latest_quarter.csv'), [lcols.join(','), ...latestRows.map(r => lcols.map(c => csvCell(r[c])).join(','))].join('\n'));
fs.writeFileSync(path.join(OUT, 'tag_usage.json'), JSON.stringify(tagUsage, null, 1));
fs.writeFileSync(path.join(OUT, 'extract_log.json'), JSON.stringify({ run_at: new Date().toISOString(), filter: args.ciks || null, ...stats }, null, 1));
console.log(stats);
