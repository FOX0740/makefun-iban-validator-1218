import { readFileSync, writeFileSync, readdirSync } from "node:fs";

// Bulk IBAN checksum validator: one pass over the raw bytes, answers
// written straight into a preallocated buffer.
// - Spaces are skipped; a-z is upper-cased via lookup tables.
// - The mod-97 is accumulated over the body (characters from position 4)
//   and combined with the first four characters at the end of the line:
//   total = body * 10^6 + head, and 10^6 mod 97 = 27. The running value
//   is reduced mod 97 only once it passes 4e13, so every intermediate
//   stays an exact integer in a double (next step < 4e15 < 2^53).
// - A line that is already decided (bad leading letters, bad check
//   digits, over-long, bad character) is skipped with indexOf (memchr).

const LET = new Uint8Array(256); // byte -> upper-case letter, or 0
const DIG = new Int8Array(256);  // byte -> digit value + 1, or 0
const MUL = new Uint8Array(256); // body byte -> 10 (digit) / 100 (letter) / 0
const ADD = new Uint8Array(256); // body byte -> its numeric value
for (let b = 65; b <= 90; b++) { LET[b] = b; MUL[b] = 100; ADD[b] = b - 55; }
for (let b = 97; b <= 122; b++) { LET[b] = b - 32; MUL[b] = 100; ADD[b] = b - 87; }
for (let b = 48; b <= 57; b++) { DIG[b] = b - 47; MUL[b] = 10; ADD[b] = b - 48; }

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir)[0];
const d = readFileSync(inDir + "/" + name);
const n = d.length;

let cap = (n >> 1) + 65536;
let buf = Buffer.allocUnsafe(cap);
let o = 0;
let i = 0;

while (i < n) {
  if (o + 11 > cap) {
    const nb = Buffer.allocUnsafe(cap * 2);
    buf.copy(nb, 0, 0, o);
    buf = nb;
    cap *= 2;
  }
  // First non-space character.
  let b = d[i];
  while (b === 32) b = d[++i];
  if (b === 10 || i >= n) {           // empty / spaces-only line
    buf[o] = 88; buf[o + 1] = 88; buf[o + 2] = 32; buf[o + 3] = 73;
    buf[o + 4] = 78; buf[o + 5] = 86; buf[o + 6] = 65; buf[o + 7] = 76;
    buf[o + 8] = 73; buf[o + 9] = 68; buf[o + 10] = 10;
    o += 11;
    i++;
    continue;
  }
  const c0 = LET[b];
  if (!c0) {                          // first char not an ASCII letter
    buf[o] = 88; buf[o + 1] = 88; buf[o + 2] = 32; buf[o + 3] = 73;
    buf[o + 4] = 78; buf[o + 5] = 86; buf[o + 6] = 65; buf[o + 7] = 76;
    buf[o + 8] = 73; buf[o + 9] = 68; buf[o + 10] = 10;
    o += 11;
    i = d.indexOf(10, i);
    i = i < 0 ? n : i + 1;
    continue;
  }
  i++;
  // Second non-space character.
  b = d[i];
  while (b === 32) b = d[++i];
  const c1 = i < n ? LET[b] : 0;
  if (!c1) {                          // fewer than two leading letters
    buf[o] = 88; buf[o + 1] = 88; buf[o + 2] = 32; buf[o + 3] = 73;
    buf[o + 4] = 78; buf[o + 5] = 86; buf[o + 6] = 65; buf[o + 7] = 76;
    buf[o + 8] = 73; buf[o + 9] = 68; buf[o + 10] = 10;
    o += 11;
    if (b !== 10 && i < n) {
      i = d.indexOf(10, i);
      i = i < 0 ? n : i + 1;
    } else {
      i++;
    }
    continue;
  }
  i++;
  buf[o] = c0;
  buf[o + 1] = c1;
  // Check digits (positions 2 and 3) must both be digits.
  let cd = 0;
  let ok = true;
  for (let p = 0; p < 2; p++) {
    b = d[i];
    while (b === 32) b = d[++i];
    const dv = i < n ? DIG[b] : 0;
    if (!dv) { ok = false; break; }
    cd = cd * 10 + dv - 1;
    i++;
  }
  let valid = false;
  if (ok) {
    // Body: alphanumeric only, total length 15..34, accumulate mod 97.
    let len = 4;
    let body = 0;
    ok = true;
    while (i < n) {
      b = d[i++];
      const m = MUL[b];
      if (m) {
        if (++len > 34) { ok = false; break; }
        body = body * m + ADD[b];
        if (body > 4e13) body %= 97;
      } else if (b !== 32) {
        if (b === 10) break;
        ok = false;
        break;
      }
    }
    if (!ok) {
      if (i <= n && d[i - 1] !== 10) {
        const j = d.indexOf(10, i);
        i = j < 0 ? n : j + 1;
      }
    } else {
      const head = (c0 - 55) * 10000 + (c1 - 55) * 100 + cd;
      valid = len >= 15 && ((body % 97) * 27 + head) % 97 === 1;
    }
  } else if (i < n && d[i] !== 10) {
    i = d.indexOf(10, i);
    i = i < 0 ? n : i + 1;
  } else {
    i++;
  }
  if (valid) {
    buf[o + 2] = 32; buf[o + 3] = 86; buf[o + 4] = 65; buf[o + 5] = 76;
    buf[o + 6] = 73; buf[o + 7] = 68; buf[o + 8] = 10;
    o += 9;
  } else {
    buf[o + 2] = 32; buf[o + 3] = 73; buf[o + 4] = 78; buf[o + 5] = 86;
    buf[o + 6] = 65; buf[o + 7] = 76; buf[o + 8] = 73; buf[o + 9] = 68;
    buf[o + 10] = 10;
    o += 11;
  }
}

const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
writeFileSync(outDir + "/" + outName, buf.subarray(0, o));
