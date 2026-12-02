// Step 3: compute the criterion 2, 3 and 5 metrics and test the pre-registered predictions
// P7–P20 and P22–P27.
// Inputs: data/derived/panel.csv, universe.csv, data/ref/cpi_annual.json
// Outputs: data/derived/firm_metrics.csv, data/results/c235_results.json
//
// Operational definitions (fixed here, before the results are read):
//  Large firm (cross-section)  = non-financial and passes criterion 1 in that year.
//  15-year panel (L15)         = large & non-financial in FY2024, with net income for every year FY2010–2024.
//  Adjusted earnings (crit. 3) = NI − discontinued ops + (1−t)·impairments + (1−t)·restructuring − (1−t)·disposal gains.
//                                t = 35% (FY≤2017) / 21% (FY≥2018), the US statutory rate. Impairments = max(goodwill +
//                                intangible, long-lived asset impairment), so overlapping tags aren't double-counted.
//                                A category that is non-zero in ≥ 3 of the 15 years is treated as recurring and not adjusted.
//  Shock year                  = share of large firms with an adjusted loss ≥ 1.5 × the median share across FY2010–2024.
//  Shock loss excused          = adj/normal revenue (avg revenue of the 3 prior years) ≥ the sector median that year, AND
//                                adjusted earnings in either of the next 2 years ≥ the prior 3-year average.
//  Trend growth (crit. 5)      = slope of ln(EPS) on year (needs EPS > 0 in every year); real = deflated to FY2024 dollars.
//  One-third rule              = avg EPS FY2022–24 ≥ 4/3 × avg EPS FY2012–14 (base average must be > 0).
//  Criterion 2 pass (for P7)   = (adjusted CR ≥ 2.0 OR ≥ sector upper quartile) AND long-term debt ≤ adjusted net current assets.
//  Classic criterion 4         = a dividend in every year FY2010–2024.
//  Payout groups (P8–P10)      = firms large in FY2014; payer = dividend in all of FY2010–14; buyback-only = no dividend in
//                                FY2010–14 and a net buyback in ≥ 3 of those 5 years; no-return = no dividend and ≤ 1 net
//                                buyback year; all others are "mixed" and excluded from the comparison.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCsv, writeCsv, median } from './lib/csv.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = p => path.join(ROOT, 'data', p);
const cpi = JSON.parse(fs.readFileSync(D('ref/cpi_annual.json'))).avg;
const real = (v, fy) => v == null ? null : v * cpi[2024] / cpi[fy];
const pct = (n, d) => d ? +(100 * n / d).toFixed(1) : null;
const r2 = x => x == null || !isFinite(x) ? x : +x.toFixed(3);
const quantile = (a, q) => { const s = a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y); if (!s.length) return null; const i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };
const avg = a => a.some(x => x == null) ? null : a.reduce((p, c) => p + c, 0) / a.length;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

const panel = readCsv(D('derived/panel.csv'), true);
const uni = readCsv(D('derived/universe.csv'), true);
const P = new Map();   // cik -> fy -> panel row
for (const r of panel) { if (!P.has(r.cik)) P.set(r.cik, new Map()); P.get(r.cik).set(r.fy, r); }
const U = new Map();   // cik -> fy -> universe row
for (const u of uni) { if (!U.has(u.cik)) U.set(u.cik, new Map()); U.get(u.cik).set(u.fy, u); }
const sectorOf = cik => [...U.get(cik).values()].at(-1).sector;
const isLarge = (cik, fy) => { const u = U.get(cik)?.get(fy); return !!(u && u.large && !u.financial); };

// ---------- adjusted earnings ----------
const YRS = range(2010, 2024);
const adjCache = new Map();
function adjusted(cik) {
  if (adjCache.has(cik)) return adjCache.get(cik);
  const rows = P.get(cik);
  const cat = r => ({
    impair: Math.max((r.goodwill_impairment || 0) + (r.intangible_impairment || 0), r.asset_impairment || 0),
    restr: r.restructuring || 0, gain: r.gain_disposals || 0, disc: r.discontinued_ops || 0,
  });
  const counts = { impair: 0, restr: 0, gain: 0, disc: 0 };
  for (const fy of YRS) { const r = rows.get(fy); if (!r) continue; const c = cat(r); for (const k in counts) if (c[k]) counts[k]++; }
  const recurring = Object.fromEntries(Object.entries(counts).map(([k, n]) => [k, n >= 3]));
  const out = new Map();
  for (const [fy, r] of rows) {
    if (r.net_income == null) continue;
    const c = cat(r), t = fy <= 2017 ? 0.35 : 0.21;
    let a = r.net_income;
    if (!recurring.disc) a -= c.disc;
    if (!recurring.impair) a += (1 - t) * c.impair;
    if (!recurring.restr) a += (1 - t) * c.restr;
    if (!recurring.gain) a -= (1 - t) * c.gain;
    out.set(fy, a);
  }
  const res = { adj: out, recurring, anyRecurring: Object.values(recurring).some(Boolean) };
  adjCache.set(cik, res);
  return res;
}

// ---------- shock years (P11, P12) ----------
const lossShare = {};
for (const fy of YRS) {
  const firms = uni.filter(u => u.fy === fy && u.large && !u.financial);
  let n = 0, l = 0, g = 0;
  for (const u of firms) { const a = adjusted(u.cik).adj.get(fy); if (a == null) continue; n++; if (a < 0) l++; if (P.get(u.cik).get(fy).net_income < 0) g++; }
  lossShare[fy] = { n, adj_loss_pct: pct(l, n), gaap_loss_pct: pct(g, n) };
}
const medShare = median(YRS.map(fy => lossShare[fy].adj_loss_pct));
const shockYears = YRS.filter(fy => lossShare[fy].adj_loss_pct >= 1.5 * medShare);

// sector shock benchmark: median adj / normal revenue among large firms, per sector, per shock year
const normRev = (cik, fy) => avg([1, 2, 3].map(k => P.get(cik).get(fy - k)?.revenue ?? null));
const preAvgAdj = (cik, fy) => avg([1, 2, 3].map(k => adjusted(cik).adj.get(fy - k) ?? null));
const shockBench = {};
for (const sy of shockYears) {
  const bySec = {};
  for (const u of uni.filter(u => u.fy === sy && u.large && !u.financial)) {
    const a = adjusted(u.cik).adj.get(sy), nr = normRev(u.cik, sy);
    if (a == null || !(nr > 0)) continue;
    (bySec[u.sector] ??= []).push(a / nr);
  }
  shockBench[sy] = Object.fromEntries(Object.entries(bySec).map(([s, a]) => [s, { median: r2(median(a)), n: a.length }]));
}

// ---------- per-firm metrics, FY2024 large non-financial ----------
const firms = uni.filter(u => u.fy === 2024 && u.large && !u.financial).map(u => u.cik);
const metrics = [];
for (const cik of firms) {
  const rows = P.get(cik), r = rows.get(2024), sector = sectorOf(cik), A = adjusted(cik);
  const m = { cik, name: U.get(cik).get(2024).name, sector };
  // criterion 2
  const ca = r.assets_current, cl = r.liabilities_current, dr = r.deferred_rev_current || 0;
  if (ca != null && cl > 0) {
    m.cr = ca / cl;
    m.adj_cr = cl - dr > 0 ? ca / (cl - dr) : 99;
    m.dr_share_cl = dr / cl;
    let ltd = r.lt_debt_noncurrent ?? (r.lt_debt_total != null ? r.lt_debt_total - (r.lt_debt_current || 0) : null);
    m.ltd_missing = ltd == null ? 1 : 0;
    if (ltd == null) ltd = 0;
    m.ltd = ltd;
    m.debt_test = ltd <= ca - (cl - dr) ? 1 : 0;
    // conservative sensitivity: all non-current liabilities instead of long-term debt
    m.debt_test_conservative = r.liabilities != null ? ((r.liabilities - cl) <= ca - (cl - dr) ? 1 : 0) : null;
  }
  // criterion 3
  const has15 = YRS.every(fy => rows.get(fy)?.net_income != null);
  m.has15 = has15 ? 1 : 0;
  if (has15) {
    m.gaap_all_profit = YRS.every(fy => rows.get(fy).net_income > 0) ? 1 : 0;
    m.adj_all_profit = YRS.every(fy => A.adj.get(fy) > 0) ? 1 : 0;
    m.any_recurring_oneoff = A.anyRecurring ? 1 : 0;
    const lossYears = YRS.filter(fy => A.adj.get(fy) <= 0);
    m.loss_years = lossYears.join('|');
    m.shock_pass = lossYears.every(fy => {
      if (!shockYears.includes(fy)) return false;
      const nr = normRev(cik, fy), bench = shockBench[fy]?.[sector]?.median, pre = preAvgAdj(cik, fy);
      if (!(nr > 0) || bench == null || pre == null) return false;
      const relOk = A.adj.get(fy) / nr >= bench;
      const recOk = [1, 2].some(k => (A.adj.get(fy + k) ?? -Infinity) >= pre);
      return relOk && recOk;
    }) ? 1 : 0;
  }
  // criterion 5
  const Y5 = range(2012, 2024);
  const eps = Y5.map(fy => rows.get(fy)?.eps_diluted_adj ?? null);
  if (eps.every(e => e != null)) {
    m.has_eps13 = 1;
    const trend = vals => {
      if (!vals.every(v => v > 0)) return null;
      const x = Y5, y = vals.map(Math.log), mx = avg(x), my = avg(y);
      const b = x.reduce((s, xi, i) => s + (xi - mx) * (y[i] - my), 0) / x.reduce((s, xi) => s + (xi - mx) ** 2, 0);
      return Math.exp(b) - 1;
    };
    m.eps_trend_nominal = trend(eps);
    m.eps_trend_real = trend(eps.map((e, i) => real(e, Y5[i])));
    const base = avg([2012, 2013, 2014].map(fy => rows.get(fy).eps_diluted_adj));
    const end = avg([2022, 2023, 2024].map(fy => rows.get(fy).eps_diluted_adj));
    const baseR = avg([2012, 2013, 2014].map(fy => real(rows.get(fy).eps_diluted_adj, fy)));
    const endR = avg([2022, 2023, 2024].map(fy => real(rows.get(fy).eps_diluted_adj, fy)));
    m.base_eps = base; m.end_eps = end;
    m.third_nominal = base > 0 ? (end >= base * 4 / 3 ? 1 : 0) : null;
    m.third_real = baseR > 0 ? (endR >= baseR * 4 / 3 ? 1 : 0) : null;
    // P18 decomposition: ln(EPS growth) = ln(NI growth) − ln(share-count growth)
    const sh0 = avg([2012, 2013, 2014].map(fy => rows.get(fy).shares_diluted_adj ?? null));
    const sh1 = avg([2022, 2023, 2024].map(fy => rows.get(fy).shares_diluted_adj ?? null));
    if (base > 0 && end > base && sh0 > 0 && sh1 > 0) {
      const g = Math.log(end / base), shareEffect = -Math.log(sh1 / sh0);
      m.buyback_driven = shareEffect > 0.5 * g ? 1 : 0;
    }
    // P20: early base check
    const e10 = [2010, 2011].map(fy => rows.get(fy)?.eps_diluted_adj ?? null);
    if (e10.every(v => v != null)) {
      const a10 = avg(e10.map((v, i) => real(v, 2010 + i)));
      if (a10 > 0 && baseR > 0) m.ratio_1011_vs_1214 = a10 / baseR;
    }
  }
  // classic criterion 4
  m.div_all15 = YRS.every(fy => rows.get(fy)?.dividend_any === 1) ? 1 : 0;
  metrics.push(m);
}
// sector upper quartile / median of adjusted CR (FY2024 large)
const secStats = {};
for (const s of new Set(metrics.map(m => m.sector))) {
  const ms = metrics.filter(m => m.sector === s && m.adj_cr != null);
  secStats[s] = { n: ms.length, median_cr: r2(median(ms.map(m => m.cr))), median_adj_cr: r2(median(ms.map(m => m.adj_cr))), q3_adj_cr: r2(quantile(ms.map(m => m.adj_cr), 0.75)) };
  secStats[s].adj_minus_unadj = r2(secStats[s].median_adj_cr - secStats[s].median_cr);
}
for (const m of metrics) if (m.adj_cr != null) m.c2_pass = (m.adj_cr >= 2 || m.adj_cr >= secStats[m.sector].q3_adj_cr) && m.debt_test ? 1 : 0;
writeCsv(D('derived/firm_metrics.csv'), metrics.map(m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, typeof v === 'number' ? r2(v) : v]))));

// ---------- predictions ----------
const R = {};
const w2 = metrics.filter(m => m.adj_cr != null);
R.n_large_fy2024 = metrics.length;
R.P22_cr_ge2_pct = pct(w2.filter(m => m.cr >= 2).length, w2.length);
const medCR = fy => r2(median(uni.filter(u => u.fy === fy && u.large && !u.financial).map(u => { const r = P.get(u.cik).get(fy); return r.assets_current != null && r.liabilities_current > 0 ? r.assets_current / r.liabilities_current : null; })));
R.P23_median_cr = { 2010: medCR(2010), 2024: medCR(2024) };
R.P24_P27_sectors = secStats;
R.P25_dr_ge10pct_cl = pct(w2.filter(m => m.dr_share_cl >= 0.10).length, w2.length);
R.P26_debt_test_pct = pct(w2.filter(m => m.debt_test).length, w2.length);
R.P26_debt_test_conservative_pct = pct(w2.filter(m => m.debt_test_conservative).length, w2.filter(m => m.debt_test_conservative != null).length);
R.P26_ltd_missing_pct = pct(w2.filter(m => m.ltd_missing).length, w2.length);

R.P11_shock = { median_adj_loss_share: medShare, threshold: r2(1.5 * medShare), shock_years: shockYears, by_year: lossShare };
const l15 = metrics.filter(m => m.has15);
R.L15 = { n: l15.length, of_large_fy2024: metrics.length };
R.P13 = { gaap_pct: pct(l15.filter(m => m.gaap_all_profit).length, l15.length), adjusted_pct: pct(l15.filter(m => m.adj_all_profit).length, l15.length), shock_treated_pct: pct(l15.filter(m => m.shock_pass).length, l15.length) };
R.P14_recurring_oneoff_pct = pct(l15.filter(m => m.any_recurring_oneoff).length, l15.length);
// P15: 2020 sector median adj/normal revenue, and change vs pre-shock median margin
const p15 = {};
for (const u of uni.filter(u => u.fy === 2020 && u.large && !u.financial)) {
  const a = adjusted(u.cik).adj.get(2020), nr = normRev(u.cik, 2020), pre = preAvgAdj(u.cik, 2020);
  if (a == null || !(nr > 0) || pre == null) continue;
  (p15[u.sector] ??= { m2020: [], drop: [] }).m2020.push(a / nr);
  p15[u.sector].drop.push((a - pre) / nr);
}
R.P15_2020_by_sector = Object.fromEntries(Object.entries(p15).map(([s, v]) => [s, { n: v.m2020.length, median_margin_2020: r2(median(v.m2020)), median_change_vs_pre: r2(median(v.drop)) }]).sort((a, b) => a[1].median_change_vs_pre - b[1].median_change_vs_pre));
// P16 recovery
let p16n = 0, p16y = 0;
for (const u of uni.filter(u => u.fy === 2020 && u.large && !u.financial)) {
  const A = adjusted(u.cik).adj, a = A.get(2020), pre = preAvgAdj(u.cik, 2020);
  if (a == null || a >= 0 || !(pre > 0)) continue;
  p16n++; if ([2021, 2022].some(fy => (A.get(fy) ?? -Infinity) >= pre)) p16y++;
}
R.P16_recovered_pct = pct(p16y, p16n); R.P16_n = p16n;
const e13 = metrics.filter(m => m.has_eps13);
R.P17 = { n: e13.length, computable: e13.filter(m => m.eps_trend_real != null).length, median_real_pct: r2(100 * median(e13.map(m => m.eps_trend_real))), median_nominal_pct: r2(100 * median(e13.map(m => m.eps_trend_nominal))) };
const grew = e13.filter(m => m.buyback_driven != null);
R.P18 = { of_firms_with_eps_growth_pct: pct(grew.filter(m => m.buyback_driven).length, grew.length), of_all_with_eps_pct: pct(grew.filter(m => m.buyback_driven).length, e13.length), n_growth: grew.length };
const t3 = e13.filter(m => m.third_nominal != null);
R.P19 = { n_positive_base: t3.length, nominal_pct: pct(t3.filter(m => m.third_nominal).length, t3.length), real_pct: pct(e13.filter(m => m.third_real === 1).length, e13.filter(m => m.third_real != null).length), nominal_pct_counting_nonpositive_base_as_fail: pct(e13.filter(m => m.third_nominal === 1).length, e13.length) };
const p20 = metrics.filter(m => m.ratio_1011_vs_1214 != null).map(m => m.ratio_1011_vs_1214);
R.P20 = { n: p20.length, median_ratio: r2(median(p20)), share_lower_pct: pct(p20.filter(x => x < 1).length, p20.length) };

// P7
const q235 = metrics.filter(m => m.c2_pass != null && m.has15 && m.third_real != null);
const pass235 = q235.filter(m => m.c2_pass && m.shock_pass && m.third_real);
R.P7 = { evaluable: q235.length, pass_2_3_5: pass235.length, of_which_fail_classic_c4: pass235.filter(m => !m.div_all15).length, pct: pct(pass235.filter(m => !m.div_all15).length, pass235.length) };

// P8–P10 (exit reasons from step 4 if available)
const EXIT = fs.existsSync(D('derived/exit_reasons.json')) ? JSON.parse(fs.readFileSync(D('derived/exit_reasons.json'))) : {};
const grp = {};
for (const u of uni.filter(u => u.fy === 2014 && u.large && !u.financial)) {
  const rows = U.get(u.cik), y5 = range(2010, 2014);
  if (!y5.every(fy => rows.get(fy))) continue;
  const div = y5.filter(fy => rows.get(fy).dividend === 1).length;
  const nb = y5.filter(fy => rows.get(fy).net_buyback === 1).length;
  const g = div === 5 ? 'payer' : div === 0 && nb >= 3 ? 'buyback_only' : div === 0 && nb <= 1 ? 'no_return' : 'mixed';
  const pr = P.get(u.cik);
  const later = range(2015, 2024).filter(fy => pr.get(fy)?.net_income != null);
  const b = avg([2012, 2013, 2014].map(fy => pr.get(fy)?.eps_diluted_adj ?? null));
  const e = avg([2022, 2023, 2024].map(fy => pr.get(fy)?.eps_diluted_adj ?? null));
  (grp[g] ??= []).push({
    survived: [...pr.keys()].some(fy => fy >= 2024) ? 1 : 0,
    exit: [...pr.keys()].some(fy => fy >= 2024) ? 'survived' : (EXIT[u.cik] || 'other_exit'),
    no_loss: later.length >= 5 ? (later.every(fy => pr.get(fy).net_income > 0) ? 1 : 0) : null,
    eps_cagr: b > 0 && e > 0 ? (e / b) ** (1 / 10) - 1 : null,
  });
}
R.P8_P10 = Object.fromEntries(Object.entries(grp).map(([g, a]) => [g, {
  n: a.length,
  P8_median_eps_cagr_pct: r2(100 * median(a.map(x => x.eps_cagr))), P8_computable: a.filter(x => x.eps_cagr != null).length,
  P9_no_loss_pct: pct(a.filter(x => x.no_loss === 1).length, a.filter(x => x.no_loss != null).length),
  P10_survival_pct: pct(a.filter(x => x.survived).length, a.length),
  P10_acquired_pct: pct(a.filter(x => x.exit === 'acquired').length, a.length),
  P10_non_merger_exit_pct: pct(a.filter(x => x.exit === 'deregistered' || x.exit === 'other_exit').length, a.length),
  P10_survived_or_acquired_pct: pct(a.filter(x => x.exit === 'survived' || x.exit === 'acquired').length, a.length),
}]));

fs.writeFileSync(D('results/c235_results.json'), JSON.stringify({ generated: new Date().toISOString(), ...R }, null, 1));
console.log(JSON.stringify(R, null, 1));
