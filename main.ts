// Last-Line Deduper: keep each distinct line at its last occurrence,
// in the order of those last occurrences. Byte-exact, LF is the only
// line ending. One forward scan records line starts and hashes each
// line as it goes; one backward walk probes an open-addressing table
// (full byte verification on a hit) and marks the lines to keep;
// kept runs are then moved together in place and written out.
const fs = require('fs');

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inDir)[0];
const id = name.endsWith('.in') ? name.slice(0, -3) : name;

const fd = fs.openSync(inDir + '/' + name, 'r');
const size = fs.fstatSync(fd).size;
const buf = Buffer.allocUnsafe(size + 1); // +1: room for a final LF
let got = 0;
while (got < size) {
  got += fs.readSync(fd, buf, got, size - got, got);
}
fs.closeSync(fd);

// Forward scan: starts[i] is the byte offset of line i and
// hashes[i] its mixed hash. Hashing rides along with the scan for
// the line endings, so the bytes are walked once. The multiplier
// is a prime near FNV's but not FNV's, and the length is folded in
// before a murmur-style finalizer, so lines crafted to collide
// under the usual hashes do not collide here. The input ends with
// one LF, so a line's end is the next start minus one; the last
// line ends just before the final LF. A missing final LF and
// empty lines are tolerated anyway.
let cap = 1024;
while (cap < size / 4 && cap < 2097152) cap <<= 1;
let starts = new Int32Array(cap);
let hashes = new Int32Array(cap);
let lines = 0;
let lineStart = 0;
let h = 0x811c9dc5;
for (let i = 0; i < size; i++) {
  const b = buf[i];
  if (b === 10) {
    if (lines === cap) {
      const grownStarts = new Int32Array(cap <<= 1);
      grownStarts.set(starts);
      starts = grownStarts;
      const grownHashes = new Int32Array(cap);
      grownHashes.set(hashes);
      hashes = grownHashes;
    }
    starts[lines] = lineStart;
    let x = h ^ (i - lineStart);
    x ^= x >>> 13;
    x = Math.imul(x, 0x5bd1e995);
    x ^= x >>> 15;
    hashes[lines++] = x;
    lineStart = i + 1;
    h = 0x811c9dc5;
  } else {
    h = Math.imul(h ^ b, 16777651);
  }
}
if (lineStart < size) { // no final LF: one last line
  if (lines === cap) {
    const grownStarts = new Int32Array(cap <<= 1);
    grownStarts.set(starts);
    starts = grownStarts;
    const grownHashes = new Int32Array(cap);
    grownHashes.set(hashes);
    hashes = grownHashes;
  }
  starts[lines] = lineStart;
  let x = h ^ (size - lineStart);
  x ^= x >>> 13;
  x = Math.imul(x, 0x5bd1e995);
  x ^= x >>> 15;
  hashes[lines++] = x;
}
const lastEnd = size > 0 && buf[size - 1] === 10 ? size - 1 : size;

// Backward walk: the first time a line is met from the end is its
// last occurrence, so it is kept; later meetings are duplicates.
// A slot holds a kept line's index; a probe that lands on a line
// of the same length compares it byte for byte, so a hash
// collision can only cost time, never correctness. The table is
// sized for a load under 0.8, which measured faster than a
// half-empty table: less to zero, and it stays in cache better.
let tcap = 1024;
while (tcap < lines + (lines >> 2)) tcap <<= 1;
const mask = tcap - 1;
const slots = new Int32Array(tcap); // line index + 1, 0 = empty
const keep = new Uint8Array(lines);

for (let i = lines - 1; i >= 0; i--) {
  const s = starts[i];
  const e = i + 1 < lines ? starts[i + 1] - 1 : lastEnd;
  const len = e - s;
  let idx = hashes[i] & mask;
  for (;;) {
    const slot = slots[idx];
    if (slot === 0) {
      slots[idx] = i + 1;
      keep[i] = 1;
      break;
    }
    const j = slot - 1;
    const os = starts[j];
    const oe = j + 1 < lines ? starts[j + 1] - 1 : lastEnd;
    if (oe - os === len) {
      let same = true;
      for (let k = 0; k < len; k++) {
        if (buf[s + k] !== buf[os + k]) { same = false; break; }
      }
      if (same) break; // duplicate of a later line: drop it
    }
    idx = (idx + 1) & mask;
  }
}

// Compact forward: whole runs of kept lines move together with one
// native copy each, so the common case of long kept stretches is
// a handful of memmoves. The write cursor never passes the read
// cursor, so copying inside the same buffer is safe.
let w = 0;
let i = 0;
while (i < lines) {
  if (!keep[i]) { i++; continue; }
  const runStart = starts[i];
  while (i < lines && keep[i]) i++;
  const runEnd = i < lines ? starts[i] : size;
  if (w !== runStart) buf.copy(buf, w, runStart, runEnd);
  w += runEnd - runStart;
}
if (w > 0 && buf[w - 1] !== 10) buf[w++] = 10;

const out = fs.openSync(outDir + '/' + id + '.out', 'w');
let put = 0;
while (put < w) {
  put += fs.writeSync(out, buf, put, w - put, put);
}
fs.closeSync(out);
