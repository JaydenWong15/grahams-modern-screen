// Works out the EXPECTED answers for the test log before the questions are asked on the live page:
// the Decision Policy applied to the Sheet (as published) at the prices given, using the local SEC
// companyfacts.zip. Run: node test/expected_answers.mjs <watchlist.csv> <budget.csv> <quotes.txt> [rehearsal]
//   quotes.txt: lines "TICKER {json from the Worker /quote}" (SPY included).
//   rehearsal:  "NUE:300:10" = price_override 300 and max_weight_override 10 for NUE (both rehearsal columns).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openZip } from '../pipeline/lib/zip.mjs';
import { scoreFromFacts, readSheet, applyPolicy } from '../app/engine.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const J = p => JSON.parse(fs.readFileSync(path.join(ROOT, p)));
const [wPath, bPath, qPath, reh] = process.argv.slice(2);
const tickers = J('data/app/tickers.json').tickers, bench = J('data/app/benchmarks.json');
const zip = openZip(path.join(ROOT, 'companyfacts.zip'));
const facts = cik => JSON.parse(zip.readEntry(zip.entries.find(e => e.name === `CIK${String(cik).padStart(10, '0')}.json`)));
const quotes = Object.fromEntries(fs.readFileSync(qPath, 'utf8').trim().split('\n').map(l => { const i = l.indexOf(' '); return [l.slice(0, i), JSON.parse(l.slice(i + 1))]; }));
let W = fs.readFileSync(wPath, 'utf8');
if (reh) {   // put rehearsal values into both rehearsal columns of one row
  const [t, p, m] = reh.split(':');
  W = W.split('\n').map(l => l.startsWith(t + ',') ? l.replace(/,[^,]*,[^,]*\s*$/, `,${p},${m}`) : l).join('\n');
}
const sheet = readSheet(W, fs.readFileSync(bPath, 'utf8'), tickers);
const spy = { close: quotes.SPY.close, date: quotes.SPY.date };
const results = {};
for (const r of sheet.rows) {
  const [cik, name, sector] = tickers[r.ticker];
  const q = quotes[r.ticker];
  const price = r.price_override != null ? { close: r.price_override, date: 'Sheet', source: 'Sheet price_override (rehearsal)', override: true } : { close: q.close, date: q.date, source: q.source };
  results[r.ticker] = scoreFromFacts(facts(cik), { cik, ticker: r.ticker, name, sector }, price, spy, bench);
}
const pol = applyPolicy(sheet, results);
console.log(`Budget ${pol.budget} (${pol.budget_source}); allocated ${pol.allocated}; unallocated ${pol.unallocated}${reh ? '  [rehearsal ' + reh + ']' : ''}`);
for (const l of pol.lines) {
  const r = results[l.ticker], weak = r.ok ? Object.entries(r.scores).filter(([k]) => k !== 'total').sort((a, b) => a[1] - b[1])[0] : null;
  console.log([l.ticker, `$${r.sources?.price?.value}`, r.total, l.band, `alloc $${l.alloc}`, `cap $${l.cap_usd}`, l.hold ? 'HOLD' : '', l.excluded_reason || '', weak ? `weakest ${weak[0]} ${weak[1].toFixed(1)}` : ''].join(' | '));
}
