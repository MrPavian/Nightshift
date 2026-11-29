// Minimal TrueType (glyf) reader for the font generator. Reads the unmodified .ttf file directly
// (OFL: the font itself is never converted). Tables: head, hhea, maxp, hmtx, cmap (4/12), loca, glyf.
// No hinting, no kerning, no GPOS/GSUB. Pure; works on an ArrayBuffer in Node and the browser.

export function parseTTF(buffer) {
  const v = new DataView(buffer instanceof ArrayBuffer ? buffer : buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
  const u16 = (o) => v.getUint16(o), i16 = (o) => v.getInt16(o), u32 = (o) => v.getUint32(o);
  const sfnt = u32(0);
  if (sfnt !== 0x00010000 && sfnt !== 0x74727565) throw new Error('Keine TrueType-Datei (glyf) – CFF/OpenType wird nicht unterstützt');
  const tables = {};
  for (let i = 0, n = u16(4); i < n; i++) {
    const o = 12 + i * 16;
    tables[String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3))] = { offset: u32(o + 8), length: u32(o + 12) };
  }
  for (const t of ['head', 'hhea', 'maxp', 'hmtx', 'cmap', 'loca', 'glyf']) if (!tables[t]) throw new Error(`Tabelle ${t} fehlt`);
  const head = tables.head.offset, hhea = tables.hhea.offset;
  const unitsPerEm = u16(head + 18), indexToLocFormat = i16(head + 50);
  const ascender = i16(hhea + 4), descender = i16(hhea + 6), numHMetrics = u16(hhea + 34);
  const numGlyphs = u16(tables.maxp.offset + 4);

  // cmap: prefer (3,10) format 12, then (3,1)/(0,x) format 4
  const cmapOff = tables.cmap.offset;
  let sub = null;
  const cands = [];
  for (let i = 0, n = u16(cmapOff + 2); i < n; i++) {
    const o = cmapOff + 4 + i * 8;
    const platform = u16(o), enc = u16(o + 2), off = cmapOff + u32(o + 4), fmt = u16(off);
    if ((fmt === 12 || fmt === 4) && (platform === 3 || platform === 0)) cands.push({ fmt, off, rank: (fmt === 12 ? 0 : 1) + (platform === 3 && (enc === 10 || enc === 1) ? 0 : 2) });
  }
  sub = cands.sort((a, b) => a.rank - b.rank)[0];
  if (!sub) throw new Error('Keine Unicode-Zeichentabelle (cmap 4/12)');
  function glyphIndex(cp) {
    const o = sub.off;
    if (sub.fmt === 12) {
      for (let i = 0, n = u32(o + 12); i < n; i++) {
        const g = o + 16 + i * 12, start = u32(g), end = u32(g + 4);
        if (cp >= start && cp <= end) return u32(g + 8) + cp - start;
      }
      return 0;
    }
    const segX2 = u16(o + 6), ends = o + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ranges = deltas + segX2;
    for (let i = 0; i < segX2 / 2; i++) {
      const end = u16(ends + i * 2);
      if (cp > end) continue;
      const start = u16(starts + i * 2);
      if (cp < start) return 0;
      const delta = i16(deltas + i * 2), rOff = u16(ranges + i * 2);
      if (rOff === 0) return (cp + delta) & 0xffff;
      const gi = u16(ranges + i * 2 + rOff + (cp - start) * 2);
      return gi === 0 ? 0 : (gi + delta) & 0xffff;
    }
    return 0;
  }
  const advance = (gi) => u16(tables.hmtx.offset + Math.min(gi, numHMetrics - 1) * 4);
  const loca = (gi) => (indexToLocFormat === 0 ? u16(tables.loca.offset + gi * 2) * 2 : u32(tables.loca.offset + gi * 4));

  // Returns contours: arrays of {x, y, on} in font units (y up).
  function contours(gi, depth = 0) {
    if (gi >= numGlyphs || depth > 8) return [];
    const start = loca(gi), end = loca(gi + 1);
    if (end <= start) return [];
    const g = tables.glyf.offset + start;
    const nC = i16(g);
    if (nC < 0) return composite(g + 10, depth);
    const endPts = []; for (let i = 0; i < nC; i++) endPts.push(u16(g + 10 + i * 2));
    const nPts = endPts.length ? endPts[nC - 1] + 1 : 0;
    let p = g + 10 + nC * 2; p += 2 + u16(p);
    const flags = [];
    while (flags.length < nPts) {
      const f = v.getUint8(p++); flags.push(f);
      if (f & 8) { const r = v.getUint8(p++); for (let k = 0; k < r; k++) flags.push(f); }
    }
    const read = (short, same) => {
      const out = []; let c = 0;
      for (const f of flags) {
        if (f & short) { const d = v.getUint8(p++); c += f & same ? d : -d; } else if (!(f & same)) { c += i16(p); p += 2; }
        out.push(c);
      }
      return out;
    };
    const xs = read(2, 16), ys = read(4, 32);
    const res = []; let s = 0;
    for (const e of endPts) { const c = []; for (let i = s; i <= e; i++) c.push({ x: xs[i], y: ys[i], on: !!(flags[i] & 1) }); res.push(c); s = e + 1; }
    return res;
  }
  function composite(p, depth) {
    const out = [];
    for (;;) {
      const flags = u16(p), gi = u16(p + 2); p += 4;
      let dx, dy;
      if (flags & 1) { dx = i16(p); dy = i16(p + 2); p += 4; } else { dx = v.getInt8(p); dy = v.getInt8(p + 1); p += 2; }
      let a = 1, b = 0, c = 0, d = 1;
      const f2 = (o) => i16(o) / 16384;
      if (flags & 8) { a = d = f2(p); p += 2; } else if (flags & 0x40) { a = f2(p); d = f2(p + 2); p += 4; } else if (flags & 0x80) { a = f2(p); b = f2(p + 2); c = f2(p + 4); d = f2(p + 6); p += 8; }
      if (!(flags & 2)) { dx = 0; dy = 0; } // point matching is not supported; such components are placed at the origin
      for (const cn of contours(gi, depth + 1)) out.push(cn.map((q) => ({ x: a * q.x + c * q.y + dx, y: b * q.x + d * q.y + dy, on: q.on })));
      if (!(flags & 0x20)) break;
    }
    return out;
  }

  // SVG path data in font units with y pointing down (baseline at y = 0).
  function pathData(cs) {
    let d = '';
    const r = (n) => Math.round(n * 10) / 10;
    for (const c of cs) {
      if (!c.length) continue;
      const pts = c.map((q) => ({ x: q.x, y: -q.y, on: q.on }));
      const startIdx = pts.findIndex((q) => q.on);
      let start, seq;
      if (startIdx < 0) { // all points off-curve: start at the implied midpoint between the last and first point
        const a = pts[pts.length - 1], b = pts[0];
        start = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true };
        seq = [...pts, start];
      } else {
        start = pts[startIdx];
        seq = [...pts.slice(startIdx + 1), ...pts.slice(0, startIdx), start];
      }
      d += `M${r(start.x)} ${r(start.y)}`;
      let ctrl = null;
      for (const q of seq) {
        if (q.on) { d += ctrl ? `Q${r(ctrl.x)} ${r(ctrl.y)} ${r(q.x)} ${r(q.y)}` : `L${r(q.x)} ${r(q.y)}`; ctrl = null; }
        else if (ctrl) { const m = { x: (ctrl.x + q.x) / 2, y: (ctrl.y + q.y) / 2 }; d += `Q${r(ctrl.x)} ${r(ctrl.y)} ${r(m.x)} ${r(m.y)}`; ctrl = q; }
        else ctrl = q;
      }
      d += 'Z';
    }
    return d;
  }

  const cache = new Map();
  function glyph(ch) {
    if (cache.has(ch)) return cache.get(ch);
    const cp = ch.codePointAt(0), gi = glyphIndex(cp);
    const cs = gi ? contours(gi) : [];
    let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
    for (const c of cs) for (const q of c) { xMin = Math.min(xMin, q.x); xMax = Math.max(xMax, q.x); yMin = Math.min(yMin, q.y); yMax = Math.max(yMax, q.y); }
    const g = { char: ch, index: gi, found: gi !== 0, advance: advance(gi), path: pathData(cs), bbox: cs.length ? { xMin, xMax, yMin: -yMax, yMax: -yMin } : null };
    cache.set(ch, g);
    return g;
  }
  return { unitsPerEm, ascender, descender, numGlyphs, glyph, has: (ch) => glyphIndex(ch.codePointAt(0)) !== 0 };
}
