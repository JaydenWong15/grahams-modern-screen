// Small CSV helpers (RFC 4180 quoting). numeric=true converts numeric-looking cells to numbers.
import fs from 'node:fs';

export function parseLine(line) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

export function readCsv(file, numeric = false) {
  const lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
  const h = parseLine(lines[0]);
  return lines.slice(1).map(l => {
    const r = parseLine(l), o = {};
    h.forEach((k, i) => {
      const v = r[i];
      o[k] = v === '' || v === undefined ? null : (k === 'cik' || (numeric && /^-?\d+(\.\d+)?(e[-+]?\d+)?$/i.test(v)) ? +v : v);
    });
    return o;
  });
}

export function writeCsv(file, rows) {
  const cols = Object.keys(rows[0]);
  const cell = v => v === null || v === undefined ? '' : (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  fs.writeFileSync(file, [cols.join(','), ...rows.map(r => cols.map(c => cell(r[c])).join(','))].join('\n'));
}

export function median(a) {
  const s = a.filter(x => x !== null && !Number.isNaN(x)).sort((x, y) => x - y);
  if (!s.length) return null;
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
