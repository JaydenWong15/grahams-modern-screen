// Criterion detail pop-up: how each of the seven scores was worked out. Every step is a plain-English
// sentence first (t), with the sum that backs it underneath (m), using this stock's own numbers.
// Pure functions (no fetch, no DOM), testable in Node.
// It recomputes every score from the recorded inputs (r.derive, filled in by pipeline/lib/score.mjs)
// with its own copy of the formulas; test/explain_test.mjs checks that it matches the real score.
import { CRITERIA, GRAHAM_TITLES, critVerdict } from './engine.mjs';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sc = v => v == null || !isFinite(v) ? 'n/a' : (Math.round(v * 10) / 10).toFixed(1);
const big = x => x == null || !isFinite(x) ? 'n/a' : `${x < 0 ? '−' : ''}$${Math.abs(x) >= 1e9 ? (Math.abs(x) / 1e9).toFixed(1) + 'bn' : Math.abs(x) >= 1e6 ? (Math.abs(x) / 1e6).toFixed(0) + 'm' : Math.round(Math.abs(x)).toLocaleString('en-US')}`;
const cents = x => x == null || !isFinite(x) ? 'n/a' : `${x < 0 ? '−' : ''}$${Math.abs(x).toFixed(2)}`;
const tx = x => x == null || !isFinite(x) ? 'n/a' : `${x.toFixed(2)}×`;
const pc = (x, d = 1) => x == null || !isFinite(x) ? 'n/a' : `${(x * 100).toFixed(d)}%`;
const signPc = (x, d = 1) => x == null || !isFinite(x) ? 'n/a' : `${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(d)}%`;
const n3 = x => x.toFixed(3);
const yy = y => `’${String(y).slice(-2)}`;
const count = n => n.toLocaleString('en-US');

// Same curve as scoreHigher in pipeline/lib/score.mjs (higher is better).
function higher(x, med, bar, top, raw = n3) {
  if (x >= bar) {
    if (!(top > bar)) return { v: 80, t: 'That clears the pass bar, so it scores 80.' };
    if (x >= top) return { v: 100, t: 'That is in the top 10% of its sector, so it gets the full 100.' };
    const v = 80 + 20 * (x - bar) / (top - bar);
    return { v, t: 'That clears the pass bar, so it starts at 80, and earns more the closer it gets to the sector’s top 10% (worth 100).', m: `80 + 20 × (${raw(x)} − ${raw(bar)}) ÷ (${raw(top)} − ${raw(bar)}) = ${sc(v)}` };
  }
  if (bar > med && x >= med) {
    const v = 50 + 30 * (x - med) / (bar - med);
    return { v, t: 'That beats the typical company in its sector but falls short of the pass bar, so it lands between 50 and 80.', m: `50 + 30 × (${raw(x)} − ${raw(med)}) ÷ (${raw(bar)} − ${raw(med)}) = ${sc(v)}` };
  }
  const v = med > 0 ? clamp(50 * x / med, 0, 50) : 0;
  return { v, t: 'That is below the typical company in its sector, so it scores under 50, in proportion to how far below.', m: `50 × ${raw(x)} ÷ ${raw(med)} = ${sc(v)}` };
}

// Same curve as scoreMultiple in pipeline/lib/score.mjs (lower is better). evenTo0 = criterion 7.
function multiple(r, evenTo0) {
  const R = n3(r), pass = 'That is ¾ of the sector’s price or less, which passes Graham’s test: it starts at 80, and the cheaper, the higher.';
  if (evenTo0 && r > 0 && r <= 0.75) { const v = 80 + 20 * (0.75 - r) / 0.75; return { v, t: pass, m: `80 + 20 × (0.75 − ${R}) ÷ 0.75 = ${sc(v)}` }; }
  if (r <= 0.5) return { v: 100, t: 'That is half the sector’s price or less, as cheap as the scale goes, so 100.' };
  if (r <= 0.75) { const v = 80 + 20 * (0.75 - r) / 0.25; return { v, t: pass, m: `80 + 20 × (0.75 − ${R}) ÷ 0.25 = ${sc(v)}` }; }
  if (r <= 1) { const v = 50 + 30 * (1 - r) / 0.25; return { v, t: 'That is a little cheaper than the sector, but not by the quarter Graham wanted, so it scores between 50 and 80.', m: `50 + 30 × (1 − ${R}) ÷ 0.25 = ${sc(v)}` }; }
  const v = 50 / r;
  return { v, t: 'That is dearer than the sector, so it scores under 50: the dearer, the lower.', m: `50 ÷ ${R} = ${sc(v)}` };
}

const C4_WORD = { div: 'Dividend', bb: 'Buyback', ret: 'Reinvested', 0: 'None' };

export function criterionDetail(r, k) {
  const d = r.derive?.[k];
  const name = Object.fromEntries(CRITERIA)[k], score = r.scores?.[k];
  const out = { k, name, graham: GRAHAM_TITLES[k], score, verdict: critVerdict(score), source: r.working?.[k]?.source || '', numbers: [], years: null, steps: [], calc: null, available: !!d };
  if (!d) { out.what = 'Step-by-step working is shown when the stock is scored live from its filings.'; return out; }
  const step = (t, m) => out.steps.push(m ? { t, m } : { t }), num = (label, value, note) => out.numbers.push({ label, value, note });
  const fy = r.sources?.sec?.latest_annual_fy;

  if (k === 'c1') {
    out.what = `Graham wanted big companies, because they ride out bad years better. His bar was $100m of yearly sales in 1971, which is ${big(d.T)} in today’s money.`;
    num(`Yearly sales${fy ? ` (FY${fy})` : ''}`, big(d.S));
    num('Pass bar', big(d.T), 'Graham’s $100m, adjusted for inflation');
    num('Largest US company', big(d.smax), 'this size scores 100');
    if (!(d.S > 0)) { out.calc = 0; step('No sales were reported, so it scores 0.'); }
    else if (d.S >= d.T) {
      const share = Math.log(d.S / d.T) / Math.log(d.smax / d.T); out.calc = 80 + 20 * share;
      step(`Sales are ${(d.S / d.T).toFixed(1)} times the bar, so it passes and starts at 80.`);
      step(`The last 20 points go by how close it is to the largest US company. Every doubling of sales counts the same, and it is ${pc(share)} of the way there.`, `80 + 20 × ${n3(share)} = ${sc(out.calc)}`);
    } else {
      const share = clamp(Math.log(d.S / 1e6) / Math.log(d.T / 1e6), 0, 1); out.calc = 80 * share;
      step(`Sales are below the bar, so it scores under 80. Counting every doubling of sales the same, it is ${pc(share)} of the way from $1m to the bar.`, `80 × ${n3(share)} = ${sc(out.calc)}`);
    }
  }

  if (k === 'c2' && d.method === 'cr') {
    out.what = 'Graham wanted companies that can easily pay what they owe. Two checks, each out of 100, then averaged: can it pay this year’s bills, and could it pay off its long-term debt?';
    const lc = d.lc - (d.dr || 0);
    num('Short-term assets', big(d.ac), 'cash, stock and money owed to it within a year');
    num('Bills due within a year', big(lc), d.dr ? `customer prepayments of ${big(d.dr)} left out` : undefined);
    num('Sector: typical · pass bar · top 10%', `${tx(d.med)} · ${tx(d.bar)} · ${tx(d.top)}`, 'short-term assets ÷ bills');
    num('Long-term debt', big(d.ltd), d.ltd_missing ? 'none reported' : undefined);
    num('Left over after paying bills', big(d.nca), 'short-term assets − bills');
    const p1 = higher(d.x, d.med, d.bar, d.top);
    step(`Bills: ${d.x >= 99 ? 'its short-term assets are far bigger than its bills.' : `it has $${d.x.toFixed(2)} of short-term assets for every $1 of bills due this year.`} ${p1.t}`, p1.m);
    let p2;
    if (d.ltd === 0) p2 = d.nca > 0 ? { v: 100, t: 'Debt: it has no long-term debt, so full marks (100).' } : { v: 60, t: 'Debt: it has no long-term debt, but its bills are bigger than its short-term assets, so 60.' };
    else if (d.nca <= 0) p2 = { v: 0, t: 'Debt: it has long-term debt but nothing left over after paying its bills, so 0.' };
    else {
      const q = d.ltd / d.nca;
      p2 = q <= 1 ? { v: 80 + 20 * (1 - q), t: `Debt: what is left after paying its bills would pay off all its long-term debt (using ${pc(q, 0)} of it), so it passes. The less debt, the higher.`, m: `80 + 20 × (1 − ${n3(q)}) = ${sc(80 + 20 * (1 - q))}` }
                  : { v: 80 / q, t: `Debt: its long-term debt is ${q.toFixed(1)} times what is left after paying its bills, so it could not be paid off that way and scores under 80.`, m: `80 ÷ ${n3(q)} = ${sc(80 / q)}` };
    }
    step(p2.t, p2.m);
    out.calc = (p1.v + p2.v) / 2;
    step('Final score: the average of the two checks.', `(${sc(p1.v)} + ${sc(p2.v)}) ÷ 2 = ${sc(out.calc)}`);
  }
  if (k === 'c2' && d.method === 'ea') {
    out.what = 'Banks and insurers are judged differently: how much of what they own is paid for by the owners rather than borrowed. More is safer. It is compared with similar firms.';
    num('Owners’ equity ÷ total assets', pc(d.x));
    num('Sector: typical · pass bar · top 10%', `${pc(d.med)} · ${pc(d.bar)} · ${pc(d.top)}`);
    const p = higher(d.x, d.med, d.bar, d.top, v => pc(v, 2)); out.calc = p.v;
    step(`The owners’ own money pays for ${pc(d.x)} of its assets. ${p.t}`, p.m);
  }

  if (k === 'c3') {
    out.what = `Graham wanted a profit in every one of the last ${d.W} years. One-off items (such as a big write-down) are taken out first, so one odd year does not decide it.`;
    out.years = d.years.map((y, i) => { const ex = d.raw[i] === 'shock' && d.ok[i] === 1; return { y: yy(y), v: big(d.adj[i]), m: d.ok[i] === 1 ? (ex ? '✓*' : '✓') : '✗', bad: d.ok[i] !== 1 }; });
    if (d.raw.includes('shock')) out.footnote = '* Crisis-year loss excused: smaller than the sector’s, and profits recovered within two years.';
    if (d.k < d.W) { out.calc = 80 * d.k / d.W; step(`It made a profit in ${d.k} of the ${d.W} years, so it misses the pass mark and scores in proportion.`, `80 × ${d.k} ÷ ${d.W} = ${sc(out.calc)}`); }
    else {
      const share = 1 - d.rank / Math.max(1, d.n); out.calc = 80 + 20 * share;
      step(`It made a profit in all ${d.W} years, so it passes and starts at 80.`);
      step(`The last 20 points reward steady profits. Its profits moved about ${pc(d.cv, 0)} up and down around their average, steadier than ${pc(share)} of the ${count(d.n)} company-years that also passed.`, `80 + 20 × ${n3(share)} = ${sc(out.calc)}`);
    }
  }

  if (k === 'c4') {
    out.what = `Graham wanted an unbroken dividend record. Here a year counts if the company handed value back to its owners: a dividend, buying back its own shares, or reinvesting profits at a 10%+ return. ${d.W} years are checked.`;
    out.years = d.years.map((y, i) => ({ y: yy(y), v: C4_WORD[d.kinds[i]] ?? 'None', m: d.kinds[i] ? '✓' : '✗', bad: !d.kinds[i] }));
    if (d.k < d.W) { out.calc = 80 * d.k / d.W; step(`It handed value back in ${d.k} of the ${d.W} years, so it misses the pass mark and scores in proportion.`, `80 × ${d.k} ÷ ${d.W} = ${sc(out.calc)}`); }
    else {
      step(`It handed value back in all ${d.W} years, so it passes and starts at 80.`);
      if (d.g != null && d.n) {
        const share = d.below / d.n; out.calc = 80 + 20 * share;
        step(`The last 20 points reward growth. The cash it returned per share grew ${signPc(d.g)} a year after inflation, faster than ${pc(share)} of the ${count(d.n)} company-years that also passed.`, `80 + 20 × ${n3(share)} = ${sc(out.calc)}`);
      } else { out.calc = 80; step('Growth in what it returned could not be measured, so it stays at 80.'); }
    }
  }

  if (k === 'c5') {
    out.what = 'Graham wanted earnings per share to grow by at least a third over ten years, about +3.3% a year. Inflation and one-off items are taken out first.';
    out.years = d.series.length ? d.series.map(([y, v]) => ({ y: yy(y), v: cents(v), m: '', bad: v < 0 })) : null;
    num('Pass bar · top 10%', `+3.3% · ${signPc(d.g90)} a year`, 'the top 10% includes small companies growing from a low base');
    if (d.avail < 5) { out.calc = 0; step(`Only ${d.avail} years of earnings are on record, too few to judge, so 0.`); }
    else if (!(d.base > 0)) { out.calc = d.end > 0 ? 40 : 0; step(`It started from a loss, so growth cannot be worked out as a percentage. ${d.end > 0 ? 'It is profitable now, so it gets 40.' : 'It is still losing money, so 0.'}`); }
    else {
      num('Earnings per share: first 3 years → last 3 years', `${cents(d.base)} → ${cents(d.end)}`, 'averages, in today’s money');
      step(`Across the years, earnings per share moved by about ${d.slope >= 0 ? '+' : '−'}${cents(Math.abs(d.slope))} a year, from a starting level of ${cents(d.base)}. That is ${signPc(d.g)} a year.`, `${d.slope >= 0 ? '' : '−'}${cents(Math.abs(d.slope))} ÷ ${cents(d.base)} = ${signPc(d.g, 2)}`);
      let v;
      if (d.g >= d.bar) {
        const s = clamp((d.g - d.bar) / Math.max(1e-9, d.g90 - d.bar), 0, 1); v = 80 + 20 * s;
        if (s >= 1) step('That is in the top 10% of companies, so 100.');
        else step('That beats the +3.3% bar, so it passes and starts at 80, and earns more the closer it gets to the top 10%.', `80 + 20 × (${pc(d.g, 2)} − 3.33%) ÷ (${pc(d.g90, 2)} − 3.33%) = ${sc(v)}`);
      }
      else if (d.g >= 0) { v = 40 + 40 * d.g / d.bar; step('It is growing, but slower than the +3.3% bar, so it scores between 40 and 80.', `40 + 40 × ${pc(d.g, 2)} ÷ 3.33% = ${sc(v)}`); }
      else { v = 40 * d.bar / (d.bar - d.g); step('Earnings are falling, so it scores under 40: the faster the fall, the lower.', `40 × 3.33% ÷ (3.33% + ${pc(-d.g, 2)}) = ${sc(v)}`); }
      if (d.avail < d.req) { out.calc = v * d.avail / d.req; step(`Only ${d.avail} of the ${d.req} years are on record, so the score is scaled down to match.`, `${sc(v)} × ${d.avail} ÷ ${d.req} = ${sc(out.calc)}`); }
      else out.calc = v;
    }
    if (d.buyback_driven) out.footnote = 'Most of this growth came from buying back shares, not from higher profits.';
  }

  if (k === 'c6' || k === 'c7') {
    const p = r.sources?.price, f = r.sources?.market?.factor;
    const adj = f && f !== 1 ? `FY2024 level, moved with the S&P 500 since (×${f.toFixed(2)})` : 'FY2024 level';
    num('Market value (what the whole company costs)', big(d.mcap), p?.value != null ? `$${p.value.toFixed(2)} a share${p.override ? ' (rehearsal price)' : ''}` : undefined);
    if (k === 'c6') {
      out.what = 'Graham wanted a low price for each dollar of profit. Market value ÷ average yearly profit gives the P/E, compared with its sector. ¾ of the sector’s P/E or less passes.';
      num(`Average yearly profit, last ${d.ni_years || 3} years`, big(d.ni3), 'one-off items taken out');
      num('P/E · sector P/E', `${tx(d.pe)} · ${tx(d.med)}`, `sector: ${adj}`);
      if (!d.pe || !(d.med > 0)) { out.calc = 0; step('It made no profit over the last three years, so there is no P/E to compare. Score 0.'); }
      else {
        step(`You pay ${d.pe.toFixed(1)} years of profit for it, against ${d.med.toFixed(1)} for its sector: ${pc(d.r, 0)} of the sector’s price.`, `${n3(d.pe)} ÷ ${n3(d.med)} = ${n3(d.r)}`);
        const m = multiple(d.r, false); out.calc = m.v; step(m.t, m.m);
      }
    } else {
      out.what = 'Graham wanted to pay little for what a company owns. Market value ÷ book value gives the P/B, compared with its sector. Research and brand-building count as assets too. ¾ of the sector’s P/B or less passes.';
      num('Book value (what it owns, less what it owes)', big(d.book_adj), d.fin ? 'equity' : `equity ${big(d.book)} + research ${big(d.rnd)} + brand-building ${big(d.sga)}`);
      num('P/B · sector P/B', `${tx(d.pb)} · ${tx(d.med)}`, `sector: ${adj}`);
      if (!d.pb || !(d.med > 0)) { out.calc = 0; step('Its book value is zero or negative, so there is no P/B to compare. Score 0.'); }
      else {
        step(`You pay $${d.pb.toFixed(2)} for every $1 it owns, against $${d.med.toFixed(2)} for its sector: ${pc(d.r, 0)} of the sector’s price.`, `${n3(d.pb)} ÷ ${n3(d.med)} = ${n3(d.r)}`);
        const m = multiple(d.r, true); out.calc = m.v; step(m.t, m.m);
      }
    }
  }

  out.result = `${sc(out.calc)} · ${critVerdict(out.calc)}`;
  return out;
}
