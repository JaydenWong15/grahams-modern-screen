// Step 5: join SimFin daily prices to SEC company-years.
// For each (cik, fiscal year) whose year-end falls inside the price history, take the last close
// on or before the year-end (up to 10 days earlier), else the first close up to 10 days after it.
// Market cap = Close × Shares Outstanding (both split-adjusted to today's basis by SimFin).
// Also records each company's latest close (the "reference price" for the live tool).
// Output: data/derived/prices_fye.csv, data/derived/prices_latest.csv
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { openZip } from './lib/zip.mjs';
import { readCsv, writeCsv } from './lib/csv.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = p => path.join(ROOT, 'data', p);
const DAY = 86400000;

// SimFinId -> CIK, ticker
const comp = openZip(path.join(ROOT, 'us-companies.zip'));
// Quoted fields may contain ';' and line breaks (business summaries), so parse with quote handling.
function parseDsv(text, sep = ';') {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === sep) { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
const ctext = parseDsv(comp.readEntry(comp.entries[0]).toString('utf8'));
const h = ctext[0];
const iId = h.indexOf('SimFinId'), iCik = h.indexOf('CIK'), iT = h.indexOf('Ticker');
const sf2cik = new Map();
for (const c of ctext.slice(1)) { if (/^\d+$/.test(c[iCik] || '')) sf2cik.set(c[iId], { cik: +c[iCik], ticker: c[iT] }); }

// wanted year-ends per CIK
const panel = readCsv(D('derived/panel.csv'), true);
const want = new Map();   // cik -> [{fy, fye, t}]
for (const r of panel) {
  if (r.fye < '2020-12-20' || r.fye > '2025-12-15') continue;
  if (!want.has(r.cik)) want.set(r.cik, []);
  want.get(r.cik).push({ fy: r.fy, fye: r.fye, t: Date.parse(r.fye), before: null, after: null });
}

const latest = new Map();
const z = openZip(path.join(ROOT, 'us-shareprices-daily.zip'));
const rl = readline.createInterface({ input: z.entryStream(z.entries[0]), crlfDelay: Infinity });
let n = 0, header = null;
for await (const line of rl) {
  if (!header) { header = line.split(';'); continue; }
  n++;
  const c = line.split(';');
  const m = sf2cik.get(c[1]);
  if (!m) continue;
  const date = c[2], close = +c[6], shares = +c[10] || null;
  if (!(close > 0)) continue;
  const L = latest.get(m.cik);
  if (!L || date > L.date) latest.set(m.cik, { cik: m.cik, ticker: c[0], date, close, shares });
  const ws = want.get(m.cik);
  if (!ws) continue;
  const t = Date.parse(date);
  for (const w of ws) {
    if (t <= w.t && t >= w.t - 10 * DAY && (!w.before || date > w.before.date)) w.before = { date, close, shares, ticker: c[0] };
    if (t > w.t && t <= w.t + 10 * DAY && (!w.after || date < w.after.date)) w.after = { date, close, shares, ticker: c[0] };
  }
}
const out = [];
for (const [cik, ws] of want) for (const w of ws) {
  const p = w.before || w.after;
  if (!p) continue;
  out.push({ cik, fy: w.fy, fye: w.fye, price_date: p.date, ticker: p.ticker, close: p.close, shares_out: p.shares, mcap: p.shares ? Math.round(p.close * p.shares) : null });
}
writeCsv(D('derived/prices_fye.csv'), out);
writeCsv(D('derived/prices_latest.csv'), [...latest.values()].map(l => ({ ...l, mcap: l.shares ? Math.round(l.close * l.shares) : null })));
const byFy = {}; for (const o of out) byFy[o.fy] = (byFy[o.fy] || 0) + 1;
console.log({ price_rows_read: n, simfin_companies_with_cik: sf2cik.size, fye_prices: out.length, by_fy: byFy, latest_prices: latest.size });
