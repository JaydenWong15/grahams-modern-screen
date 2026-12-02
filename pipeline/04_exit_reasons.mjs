// Step 4: classify why firms stopped filing (needed for P10 / the criterion 4 decision rule).
// An exit counts as "acquired" if the company's filing history contains a merger proxy or a
// tender-offer document (DEFM14A, DEFM14C, PREM14A, SC 14D9, SC TO-T, SC 13E3, 425 as subject).
// Bankruptcy signals: a 15-12G/15-12B deregistration with no merger documents. Everything else = "other exit".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openZip } from './lib/zip.mjs';
import { readCsv } from './lib/csv.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = p => path.join(ROOT, 'data', p);
const panel = readCsv(D('derived/panel.csv'), true);
const last = new Map();
for (const r of panel) last.set(r.cik, Math.max(last.get(r.cik) ?? 0, r.fy));
const exited = new Set([...last].filter(([, fy]) => fy < 2024 && fy >= 2010).map(([c]) => c));
const MERGER = /^(DEFM14A|DEFM14C|PREM14A|PREM14C|SC 14D9|SC TO-T|SC 13E3|SC TO-I)$/;
const z = openZip(path.join(ROOT, 'submissions.zip'));
const out = {};
for (const e of z.entries) {
  const m = e.name.match(/^CIK(\d{10})(-submissions-\d+)?\.json$/);
  if (!m || !exited.has(+m[1])) continue;
  const j = JSON.parse(z.readEntry(e));
  const forms = (j.filings?.recent?.form) || j.form || [];
  const o = out[+m[1]] ??= { merger: 0, dereg: 0, last_fy: last.get(+m[1]) };
  for (const f of forms) { if (MERGER.test(f)) o.merger = 1; if (/^15-12[BG]$|^15-15D$/.test(f)) o.dereg = 1; }
}
z.close();
for (const c of exited) out[c] ??= { merger: 0, dereg: 0, last_fy: last.get(c) };
const res = Object.fromEntries(Object.entries(out).map(([c, o]) => [c, o.merger ? 'acquired' : o.dereg ? 'deregistered' : 'other_exit']));
fs.writeFileSync(D('derived/exit_reasons.json'), JSON.stringify(res));
const t = {}; for (const v of Object.values(res)) t[v] = (t[v] || 0) + 1;
console.log('exited firms', exited.size, t);
