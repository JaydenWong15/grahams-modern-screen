// Minimal read-only ZIP reader (supports ZIP64 entry counts/offsets).
// Reads entries in place, so the multi-GB SEC archives never need unzipping.
import fs from 'node:fs';
import zlib from 'node:zlib';

export function openZip(path) {
  const fd = fs.openSync(path, 'r');
  const size = fs.fstatSync(fd).size;
  const read = (pos, len) => {
    const b = Buffer.alloc(len);
    let off = 0;
    while (off < len) {
      const n = fs.readSync(fd, b, off, len - off, pos + off);
      if (n === 0) throw new Error('unexpected EOF');
      off += n;
    }
    return b;
  };

  // End of central directory: last 64 KB + 22 bytes.
  const tailLen = Math.min(size, 65557);
  const tail = read(size - tailLen, tailLen);
  let eocd = -1;
  for (let i = tail.length - 22; i >= 0; i--) {
    if (tail.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('EOCD not found');
  let count = tail.readUInt16LE(eocd + 10);
  let cdSize = tail.readUInt32LE(eocd + 12);
  let cdOff = tail.readUInt32LE(eocd + 16);

  // ZIP64 locator sits 20 bytes before the EOCD.
  const loc = eocd - 20;
  if (loc >= 0 && tail.readUInt32LE(loc) === 0x07064b50) {
    const z64Off = Number(tail.readBigUInt64LE(loc + 8));
    const z = read(z64Off, 56);
    if (z.readUInt32LE(0) !== 0x06064b50) throw new Error('bad ZIP64 EOCD');
    count = Number(z.readBigUInt64LE(32));
    cdSize = Number(z.readBigUInt64LE(40));
    cdOff = Number(z.readBigUInt64LE(48));
  }

  const cd = read(cdOff, cdSize);
  const entries = [];
  let p = 0;
  for (let i = 0; i < count; i++) {
    if (cd.readUInt32LE(p) !== 0x02014b50) throw new Error('bad central dir at ' + i);
    const method = cd.readUInt16LE(p + 10);
    let csize = cd.readUInt32LE(p + 20);
    let usize = cd.readUInt32LE(p + 24);
    const nlen = cd.readUInt16LE(p + 28);
    const xlen = cd.readUInt16LE(p + 30);
    const clen = cd.readUInt16LE(p + 32);
    let lho = cd.readUInt32LE(p + 42);
    const name = cd.toString('utf8', p + 46, p + 46 + nlen);
    // ZIP64 extra field
    let x = p + 46 + nlen;
    const xend = x + xlen;
    while (x + 4 <= xend) {
      const id = cd.readUInt16LE(x), len = cd.readUInt16LE(x + 2);
      if (id === 0x0001) {
        let q = x + 4;
        if (usize === 0xffffffff) { usize = Number(cd.readBigUInt64LE(q)); q += 8; }
        if (csize === 0xffffffff) { csize = Number(cd.readBigUInt64LE(q)); q += 8; }
        if (lho === 0xffffffff) { lho = Number(cd.readBigUInt64LE(q)); q += 8; }
      }
      x += 4 + len;
    }
    entries.push({ name, method, csize, usize, lho });
    p = xend + clen;
  }

  function readEntry(e) {
    const h = read(e.lho, 30);
    if (h.readUInt32LE(0) !== 0x04034b50) throw new Error('bad local header: ' + e.name);
    const start = e.lho + 30 + h.readUInt16LE(26) + h.readUInt16LE(28);
    const data = read(start, e.csize);
    if (e.method === 0) return data;
    if (e.method === 8) return zlib.inflateRawSync(data);
    throw new Error('unsupported method ' + e.method);
  }

  // Streaming read for large entries (e.g. the 435 MB SimFin price CSV).
  function entryStream(e) {
    const h = read(e.lho, 30);
    const start = e.lho + 30 + h.readUInt16LE(26) + h.readUInt16LE(28);
    const raw = fs.createReadStream(path, { start, end: start + e.csize - 1 });
    return e.method === 8 ? raw.pipe(zlib.createInflateRaw()) : raw;
  }

  return { entries, readEntry, entryStream, close: () => fs.closeSync(fd) };
}
