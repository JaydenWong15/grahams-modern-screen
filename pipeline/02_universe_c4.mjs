// Step 2: universe, sectors, the criterion 1 size bar, and the criterion 4 descriptive counts (P1–P6, P28).
// Inputs: data/derived/panel.csv, companies.csv, data/ref/Siccodes12.txt, data/ref/cpi_annual.json
// Outputs: data/derived/universe.csv, data/results/c4_counts.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCsv, writeCsv, median } from './lib/csv.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = p => path.join(ROOT, 'data', p);
fs.mkdirSync(D('results'), { recursive: true });

const FY0 = 2010, FY1 = 2024;
const cpi = JSON.parse(fs.readFileSync(D('ref/cpi_annual.json'))).avg;
const bar = fy => 100e6 * cpi[fy] / cpi['1971'];           // Graham's $100m (1971) in that year's dollars

// FF12 mapping from Ken French's Siccodes12.txt; codes not listed = 12 "Other"
const ff = [];
let cur = null;
for (const line of fs.readFileSync(D('ref/Siccodes12.txt'), 'utf8').split(/\r?\n/)) {
  const h = line.match(/^\s*(\d+)\s+(\w+)\s+(.*)$/);
  const r = line.match(/^\s+(\d{4})-(\d{4})/);
  if (r && cur) ff.push([+r[1], +r[2], cur]);
  else if (h) cur = h[2];
}
const ff12 = sic => { if (!sic) return 'Unclassified'; for (const [a, b, n] of ff) if (sic >= a && sic <= b) return n; return 'Other'; };

const companies = new Map(readCsv(D('derived/companies.csv')).map(c => [c.cik, c]));
const panel = readCsv(D('derived/panel.csv'), true);

// index rows by cik -> fy
const byCik = new Map();
for (const r of panel) { if (!byCik.has(r.cik)) byCik.set(r.cik, new Map()); byCik.get(r.cik).set(r.fy, r); }

const uni = [];
for (const r of panel) {
  if (r.fy < FY0 || r.fy > FY1) continue;
  const c = companies.get(r.cik) || {};
  const sic = +c.sic || 0;
  const financial = sic >= 6000 && sic <= 6799;
  const prev = byCik.get(r.cik).get(r.fy - 1);
  const sh = r.shares_diluted_adj, shp = prev?.shares_diluted_adj;
  uni.push({
    cik: r.cik, fy: r.fy, name: c.name, sic, sector: financial ? 'Finance' : ff12(sic), financial: financial ? 1 : 0,
    revenue: r.revenue, size_bar: Math.round(bar(r.fy)), large: r.revenue != null && r.revenue >= bar(r.fy) ? 1 : 0,
    has_current_split: r.assets_current != null && r.liabilities_current != null ? 1 : 0,
    dividend: r.dividend_any, dividends_paid: r.dividends_paid, buybacks: r.buybacks,
    net_buyback: sh > 0 && shp > 0 ? (sh < shp ? 1 : 0) : null,
    net_buyback_1pct: sh > 0 && shp > 0 ? (sh < shp * 0.99 ? 1 : 0) : null,
  });
}
writeCsv(D('derived/universe.csv'), uni);

// ---- counts ----
const pct = (n, d) => d ? +(100 * n / d).toFixed(1) : null;
const years = [];
for (let fy = FY0; fy <= FY1; fy++) {
  const nf = uni.filter(u => u.fy === fy && !u.financial);
  const large = nf.filter(u => u.large);
  const lb = large.filter(u => u.net_buyback !== null);
  const allLarge = uni.filter(u => u.fy === fy && u.large);
  const divs = nf.map(u => u.dividends_paid || 0).sort((a, b) => b - a);
  const totDiv = divs.reduce((a, b) => a + b, 0);
  years.push({
    fy, size_bar_musd: +(bar(fy) / 1e6).toFixed(1),
    nonfin_firms: nf.length, large_firms: large.length,
    P1_all_payers_pct: pct(nf.filter(u => u.dividend).length, nf.length),
    P2_large_payers_pct: pct(large.filter(u => u.dividend).length, large.length),
    P3_large_net_buyback_pct: pct(lb.filter(u => u.net_buyback).length, lb.length),
    P3_sens_fall_gt_1pct: pct(lb.filter(u => u.net_buyback_1pct).length, lb.length),
    P4_large_either_pct: pct(lb.filter(u => u.dividend || u.net_buyback).length, lb.length),
    P5_large_buyback_usd_bn: +(large.reduce((a, u) => a + (u.buybacks || 0), 0) / 1e9).toFixed(1),
    P5_large_dividend_usd_bn: +(large.reduce((a, u) => a + (u.dividends_paid || 0), 0) / 1e9).toFixed(1),
    P6_top100_share_of_div_pct: pct(divs.slice(0, 100).reduce((a, b) => a + b, 0), totDiv),
    P28_large_all_sectors_no_current_split_pct: pct(allLarge.filter(u => !u.has_current_split).length, allLarge.length),
    P28_of_which_financial_pct: pct(allLarge.filter(u => !u.has_current_split && u.financial).length, allLarge.filter(u => !u.has_current_split).length),
  });
}
const out = { generated: new Date().toISOString(), window: [FY0, FY1], years };
fs.writeFileSync(D('results/c4_counts.json'), JSON.stringify(out, null, 1));
console.table(years);
