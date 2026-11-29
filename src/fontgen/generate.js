// Font generator: renders a word in a licensed graffiti font as Tag, Throw-up, Piece or Bombing.
// Pure and deterministic (same brief + seed → same SVG); no DOM. Fonts are parsed TTF objects from ttf.js.
// The formats are game artworks, not a ladder: there is no Tag → Throw-up → Piece order (CLAUDE.md §3).
import { fontById, fontsFor } from './fonts.js';

export const FONTGEN_VERSION = 'fontgen/0.1.0';
export const MAX_CHARS = 12;
const ALLOWED = /^[A-Za-z0-9ÄÖÜäöüß !?.\-]$/;

export const FORMATS = {
  tag: { label: 'Tag', fonts: fontsFor('tag'), text: 'Name in einer Farbe, schnell lesbar, mit Neigung und Rhythmus.' },
  throwup: { label: 'Throw-up', fonts: fontsFor('throwup'), text: 'Wenige Farben, Füllung und Außenkontur, Buchstaben überlappen zu einer Form. Rund ist nur der Startwert.' },
  piece: { label: 'Piece', fonts: fontsFor('piece'), text: 'Mehrfarbig mit Verlauf, Kontur, 3D-Block, Lichtkante und Hintergrund.' },
  bombing: { label: 'Bombing', fonts: fontsFor('throwup'), tagFonts: fontsFor('tag'), text: 'Eine Wandfläche mit mehreren schnellen Arbeiten desselben Namens: Throw-ups und Tags.' },
};

export const PALETTES = {
  nacht: { label: 'Nachtschicht', fill: '#d6f34a', fill2: '#7fc241', outline: '#111214', shadow: '#2b2d42', highlight: '#ffffff', back: '#5b2a86', tag: '#111214' },
  chrom: { label: 'Chrom', fill: '#f1f3f4', fill2: '#9aa0a6', outline: '#0d0d0d', shadow: '#3c4043', highlight: '#ffffff', back: '#1e3a8a', tag: '#0d0d0d' },
  feuer: { label: 'Feuer', fill: '#ffd23f', fill2: '#ff5e1a', outline: '#1a0a00', shadow: '#7a1f00', highlight: '#fff6d5', back: '#2d0a3a', tag: '#c62828' },
  ozean: { label: 'Ozean', fill: '#4dd0e1', fill2: '#1e63d6', outline: '#0b1d33', shadow: '#0d3b8a', highlight: '#e0f7fa', back: '#ffca28', tag: '#0b1d33' },
  bonbon: { label: 'Bonbon', fill: '#ff8ad8', fill2: '#a35cff', outline: '#2a0a3a', shadow: '#5b1a7a', highlight: '#ffffff', back: '#00c2a8', tag: '#5b1a7a' },
  kontrast: { label: 'Schwarz-Weiß', fill: '#ffffff', fill2: '#d9d9d9', outline: '#000000', shadow: '#4d4d4d', highlight: '#ffffff', back: '#e53935', tag: '#000000' },
};

export const BASELINES = { flach: 'flach', welle: 'Welle', sprung: 'Sprung', bogen: 'Bogen' };

// ---------- helpers ----------
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lerp = (a, b, t) => a + (b - a) * t;
const r1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const T = (x, y) => [1, 0, 0, 1, x, y];
const S = (s) => [s, 0, 0, s, 0, 0];
const R = (deg) => { const a = (deg * Math.PI) / 180; return [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]; };
const SK = (deg) => [1, 0, -Math.tan((deg * Math.PI) / 180), 1, 0, 0];

export function transformPath(d, m) {
  const tok = d.match(/[MLQZ]|-?\d+(?:\.\d+)?/g) ?? [];
  let out = '', i = 0;
  while (i < tok.length) {
    const c = tok[i++];
    const n = c === 'M' || c === 'L' ? 1 : c === 'Q' ? 2 : 0;
    out += c;
    for (let k = 0; k < n; k++) { const [x, y] = apply(m, +tok[i], +tok[i + 1]); i += 2; out += `${k ? ' ' : ''}${r1(x)} ${r1(y)}`; }
  }
  return out;
}

/** Checks a word against the allowed characters and the chosen font. */
export function preflight(raw, font, fontMeta) {
  const text = String(raw ?? '').replace(/\s+/g, ' ').trim();
  const errors = [];
  if (!text) errors.push('Gib ein Wort ein.');
  if ([...text].length > MAX_CHARS) errors.push(`Höchstens ${MAX_CHARS} Zeichen.`);
  const bad = [...new Set([...text].filter((c) => c !== ' ' && (!ALLOWED.test(c) || (font && !font.has(c)))))];
  if (bad.length) errors.push(`Nicht unterstützt${fontMeta ? ` in ${fontMeta.name}` : ''}: ${bad.join(' ')}`);
  return { ok: !errors.length, text, errors, unsupported: bad };
}

// ---------- layout ----------
function baselineOffset(kind, i, n, amp) {
  if (kind === 'welle') return Math.sin(i * 1.4) * amp;
  if (kind === 'sprung') return (i % 2 ? -1 : 1) * amp * 0.7;
  if (kind === 'bogen') { if (n < 2) return 0; const t = (2 * i) / (n - 1) - 1; return -amp * 1.4 * (1 - t * t); }
  return 0;
}

/** Places glyphs; returns the combined word path in px and per-letter boxes. */
export function layoutWord(font, text, p, rand) {
  const s = p.size / font.unitsPerEm;
  const chars = [...text];
  const n = chars.filter((c) => c !== ' ').length;
  let x = 0, k = 0, d = '';
  const boxes = [];
  for (const ch of chars) {
    if (ch === ' ') { x += p.size * 0.32; continue; }
    const g = font.glyph(ch);
    const dy = baselineOffset(p.baseline, k, n, p.size * (p.bounce ?? 0.08));
    const rot = (rand() * 2 - 1) * (p.rotJitter ?? 0);
    const cx = (g.advance * s) / 2, cy = -p.size * 0.35;
    const m = [T(x + cx, dy + cy), R(rot), T(-cx, -cy), SK(p.slant ?? 0), S(s)].reduce(mul);
    d += transformPath(g.path, m);
    if (g.bbox) {
      const pts = [[g.bbox.xMin, g.bbox.yMin], [g.bbox.xMax, g.bbox.yMin], [g.bbox.xMin, g.bbox.yMax], [g.bbox.xMax, g.bbox.yMax]].map(([a, b]) => apply(m, a, b));
      boxes.push({ x0: Math.min(...pts.map((q) => q[0])), x1: Math.max(...pts.map((q) => q[0])), y0: Math.min(...pts.map((q) => q[1])), y1: Math.max(...pts.map((q) => q[1])), ch });
    }
    x += g.advance * s + p.spacing * p.size;
    k++;
  }
  const b = boxes.length ? { x0: Math.min(...boxes.map((q) => q.x0)), x1: Math.max(...boxes.map((q) => q.x1)), y0: Math.min(...boxes.map((q) => q.y0)), y1: Math.max(...boxes.map((q) => q.y1)) } : { x0: 0, x1: 1, y0: -1, y1: 0 };
  return { d, boxes, bounds: b };
}
const grow = (b, l, t = l, r = l, bo = t) => ({ x0: b.x0 - l, y0: b.y0 - t, x1: b.x1 + r, y1: b.y1 + bo });
const union = (a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) });
const use = (id, attrs) => `<use href="#${id}" xlink:href="#${id}" ${attrs}/>`;
const star = (x, y, r) => `M${r1(x)} ${r1(y - r)}Q${r1(x + r * 0.15)} ${r1(y - r * 0.15)} ${r1(x + r)} ${r1(y)}Q${r1(x + r * 0.15)} ${r1(y + r * 0.15)} ${r1(x)} ${r1(y + r)}Q${r1(x - r * 0.15)} ${r1(y + r * 0.15)} ${r1(x - r)} ${r1(y)}Q${r1(x - r * 0.15)} ${r1(y - r * 0.15)} ${r1(x)} ${r1(y - r)}Z`;

// ---------- formats ----------
function renderTag(font, text, p, pal, uid, rand) {
  const L = layoutWord(font, text, p, rand);
  let body = `<path d="${L.d}" fill="${pal.tag}"/>`;
  let b = L.bounds;
  if (p.underline) {
    const y = b.y1 + p.size * 0.12, w = p.size * 0.045;
    body += `<path d="M${r1(b.x0 + p.size * 0.1)} ${r1(y)}Q${r1((b.x0 + b.x1) / 2)} ${r1(y + p.size * 0.12)} ${r1(b.x1 + p.size * 0.25)} ${r1(y - p.size * 0.18)}" fill="none" stroke="${pal.tag}" stroke-width="${r1(w)}" stroke-linecap="round"/>`;
    b = union(b, { x0: b.x0, y0: b.y0, x1: b.x1 + p.size * 0.3, y1: y + p.size * 0.15 });
  }
  return { defs: '', body, bounds: grow(b, p.size * 0.05) };
}

function renderThrowup(font, text, p, pal, uid, rand) {
  const L = layoutWord(font, text, p, rand);
  const W = p.size * (p.outline ?? 0.07);
  const id = `${uid}-w`;
  const off = p.shadow ? p.size * 0.06 : 0;
  let body = '';
  if (off) body += use(id, `transform="translate(${r1(off)} ${r1(off)})" fill="${pal.shadow}" stroke="${pal.shadow}" stroke-width="${r1(W * 2)}" stroke-linejoin="round"`);
  body += use(id, `fill="${pal.outline}" stroke="${pal.outline}" stroke-width="${r1(W * 2)}" stroke-linejoin="round"`);
  body += use(id, `fill="${pal.fill}"`);
  return { defs: `<path id="${id}" d="${L.d}"/>`, body, bounds: grow(L.bounds, W, W, W + off, W + off) };
}

function renderPiece(font, text, p, pal, uid, rand) {
  const L = layoutWord(font, text, p, rand);
  const W = p.size * 0.06, id = `${uid}-w`, grad = `${uid}-g`, clip = `${uid}-c`;
  const steps = p.depth, dx = p.size * 0.012 * p.depthDir, dy = p.size * 0.012;
  let b = grow(L.bounds, W);
  b = union(b, grow({ x0: L.bounds.x0 + dx * steps, x1: L.bounds.x1 + dx * steps, y0: L.bounds.y0 + dy * steps, y1: L.bounds.y1 + dy * steps }, W * 1.6));
  let back = '';
  if (p.background) {
    const g = grow(b, p.size * 0.18, p.size * 0.14);
    const rx = (g.x1 - g.x0) / 2, ry = (g.y1 - g.y0) / 2, cx = (g.x0 + g.x1) / 2, cy = (g.y0 + g.y1) / 2;
    const lobes = 10 + Math.floor(rand() * 5), pts = [];
    for (let i = 0; i < lobes; i++) { const a = ((i + rand() * 0.3) / lobes) * Math.PI * 2; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, a]); }
    let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
    for (let i = 0; i < lobes; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % lobes];
      let a1 = p1[2]; if (a1 < p0[2]) a1 += Math.PI * 2;
      const am = (p0[2] + a1) / 2, bulge = 1.22 + rand() * 0.1;
      d += `Q${r1(cx + Math.cos(am) * rx * bulge)} ${r1(cy + Math.sin(am) * ry * bulge)} ${r1(p1[0])} ${r1(p1[1])}`;
    }
    back = `<path d="${d}Z" fill="${pal.back}" stroke="${pal.outline}" stroke-width="${r1(p.size * 0.03)}" stroke-linejoin="round"/>`;
    b = grow({ x0: cx - rx * 1.15, x1: cx + rx * 1.15, y0: cy - ry * 1.15, y1: cy + ry * 1.15 }, p.size * 0.03);
  }
  let block = use(id, `transform="translate(${r1(dx * steps)} ${r1(dy * steps)})" fill="${pal.outline}" stroke="${pal.outline}" stroke-width="${r1(W * 3.2)}" stroke-linejoin="round"`);
  for (let k = steps; k >= 1; k--) block += use(id, `transform="translate(${r1(dx * k)} ${r1(dy * k)})" fill="${pal.shadow}" stroke="${pal.shadow}" stroke-width="${r1(W * 2)}" stroke-linejoin="round"`);
  const h = p.size * 0.035;
  const face = use(id, `fill="${pal.outline}" stroke="${pal.outline}" stroke-width="${r1(W * 2)}" stroke-linejoin="round"`)
    + `<g clip-path="url(#${clip})">${use(id, `fill="${pal.highlight}"`)}${use(id, `transform="translate(${r1(h)} ${r1(h)})" fill="url(#${grad})"`)}</g>`;
  let sparks = '';
  for (let i = 0; i < p.sparkles && L.boxes.length; i++) {
    const bx = L.boxes[Math.floor(rand() * L.boxes.length)];
    sparks += `<path d="${star(bx.x0 + (bx.x1 - bx.x0) * (0.15 + rand() * 0.3), bx.y0 + (bx.y1 - bx.y0) * (0.1 + rand() * 0.2), p.size * (0.06 + rand() * 0.05))}" fill="${pal.highlight}" stroke="${pal.outline}" stroke-width="${r1(p.size * 0.012)}"/>`;
  }
  const defs = `<path id="${id}" d="${L.d}"/><linearGradient id="${grad}" x1="0" y1="${r1(L.bounds.y0)}" x2="0" y2="${r1(L.bounds.y1)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${pal.fill}"/><stop offset="1" stop-color="${pal.fill2}"/></linearGradient><clipPath id="${clip}">${use(id, '')}</clipPath>`;
  return { defs, body: back + block + face + sparks, bounds: b };
}

function renderBombing(fonts, text, p, pal, uid, rand) {
  const W = 1600, H = 900;
  const placed = [];
  let defs = '', body = '';
  const items = [...Array(p.throwups).fill('throwup'), ...Array(p.tags).fill('tag')];
  items.forEach((kind, i) => {
    const font = kind === 'tag' ? fonts.tag[i % fonts.tag.length] : fonts.throwup[i % fonts.throwup.length];
    const sub = kind === 'tag'
      ? { size: 70 + rand() * 50, spacing: -0.02 + rand() * 0.03, slant: 6 + rand() * 12, baseline: ['flach', 'welle', 'bogen'][Math.floor(rand() * 3)], bounce: 0.06, underline: rand() < 0.5, rotJitter: 3 }
      : { size: 190 + rand() * 70, spacing: -0.1 + rand() * 0.05, slant: rand() * 8, baseline: ['flach', 'welle', 'sprung', 'bogen'][Math.floor(rand() * 4)], bounce: 0.08, outline: 0.07, shadow: rand() < 0.6, rotJitter: 3 };
    const r = (kind === 'tag' ? renderTag : renderThrowup)(font, text, sub, pal, `${uid}-${i}`, rand);
    const w = r.bounds.x1 - r.bounds.x0, h = r.bounds.y1 - r.bounds.y0;
    const scale = Math.min(1, (W * 0.8) / w, (H * 0.6) / h);
    let best = null;
    for (let tries = 0; tries < 40; tries++) {
      const x = rand() * Math.max(1, W - w * scale), y = rand() * Math.max(1, H - h * scale);
      const box = { x0: x, y0: y, x1: x + w * scale, y1: y + h * scale };
      const overlap = placed.reduce((a, q) => a + Math.max(0, Math.min(q.x1, box.x1) - Math.max(q.x0, box.x0)) * Math.max(0, Math.min(q.y1, box.y1) - Math.max(q.y0, box.y0)), 0);
      if (!best || overlap < best.overlap) best = { box, overlap };
      if (overlap === 0) break;
    }
    placed.push(best.box);
    const rot = (rand() * 2 - 1) * 6;
    const cx = (best.box.x0 + best.box.x1) / 2, cy = (best.box.y0 + best.box.y1) / 2;
    defs += r.defs;
    body += `<g data-item="${kind}" transform="rotate(${r1(rot)} ${r1(cx)} ${r1(cy)}) translate(${r1(best.box.x0)} ${r1(best.box.y0)}) scale(${Math.round(scale * 1000) / 1000}) translate(${r1(-r.bounds.x0)} ${r1(-r.bounds.y0)})">${r.body}</g>`;
  });
  return { defs, body, bounds: { x0: 0, y0: 0, x1: W, y1: H } };
}

/** Renders one artwork. fonts: {primary, tag[], throwup[]} parsed fonts. Returns {svg, width, height}. */
export function render(format, fonts, text, params, palette, uid = 'fg') {
  const rand = rng(`${uid}|${text}|${JSON.stringify(params)}`);
  const pal = PALETTES[palette] ?? PALETTES.nacht;
  const r = format === 'tag' ? renderTag(fonts.primary, text, params, pal, uid, rand)
    : format === 'throwup' ? renderThrowup(fonts.primary, text, params, pal, uid, rand)
      : format === 'piece' ? renderPiece(fonts.primary, text, params, pal, uid, rand)
        : renderBombing(fonts, text, params, pal, uid, rand);
  const pad = format === 'bombing' ? 0 : 12;
  const b = grow(r.bounds, pad);
  const width = Math.ceil(b.x1 - b.x0), height = Math.ceil(b.y1 - b.y0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${r1(b.x0)} ${r1(b.y0)} ${width} ${height}" width="${width}" height="${height}" data-format="${format}">${r.defs ? `<defs>${r.defs}</defs>` : ''}${r.body}</svg>`;
  return { svg, width, height };
}

// ---------- proposals ----------
function paramsFor(format, rand, baseline) {
  if (format === 'tag') return { size: 160, spacing: lerp(-0.03, 0.02, rand()), slant: Math.round(lerp(6, 18, rand())), baseline, bounce: 0.07, underline: rand() < 0.5, rotJitter: Math.round(rand() * 4) };
  if (format === 'throwup') return { size: 220, spacing: lerp(-0.12, -0.04, rand()), slant: Math.round(lerp(0, 10, rand())), baseline, bounce: 0.08, outline: lerp(0.06, 0.09, rand()), shadow: rand() < 0.6, rotJitter: Math.round(rand() * 6) };
  if (format === 'piece') return { size: 240, spacing: lerp(-0.06, 0, rand()), slant: Math.round(lerp(-4, 10, rand())), baseline, bounce: 0.07, depth: 6 + Math.floor(rand() * 9), depthDir: rand() < 0.5 ? -1 : 1, background: rand() < 0.7, sparkles: Math.floor(rand() * 4), rotJitter: Math.round(rand() * 5) };
  return { throwups: 1 + Math.floor(rand() * 2), tags: 3 + Math.floor(rand() * 3) };
}

const describe = (format, fontMeta, pal, p) => {
  const why = [];
  if (format !== 'bombing') why.push(`Font: ${fontMeta.name}`);
  why.push(`Farben: ${PALETTES[pal].label}`);
  if (format === 'bombing') { why.push(`${p.throwups} Throw-up${p.throwups > 1 ? 's' : ''}, ${p.tags} Tags`); return why; }
  why.push(`Grundlinie: ${BASELINES[p.baseline]}`, `Neigung: ${p.slant}°`, `Abstand: ${p.spacing < -0.05 ? 'eng, überlappend' : p.spacing < 0 ? 'knapp' : 'offen'}`);
  if (format === 'tag' && p.underline) why.push('mit Unterstrich');
  if (format === 'throwup') why.push(p.shadow ? 'mit Schlagschatten' : 'ohne Schatten');
  if (format === 'piece') why.push(`3D-Tiefe ${p.depth}, nach ${p.depthDir < 0 ? 'links' : 'rechts'}`, p.background ? 'mit Hintergrundwolke' : 'ohne Hintergrund');
  return why;
};

/**
 * Four proposals for a brief. loaded: Map fontId → parsed font. brief: {text, format, fontId?, paletteId?}.
 */
export function generateProposals(brief, loaded, seed = 1, count = 4) {
  const F = FORMATS[brief.format];
  if (!F) throw new Error(`Unbekanntes Format: ${brief.format}`);
  const fontIds = brief.fontId && brief.format !== 'bombing' ? [brief.fontId] : F.fonts;
  const palIds = brief.paletteId ? [brief.paletteId] : Object.keys(PALETTES);
  const rand = rng(`${brief.format}|${brief.text}|${seed}`);
  const baselines = Object.keys(BASELINES);
  for (let i = baselines.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [baselines[i], baselines[j]] = [baselines[j], baselines[i]]; }
  const palStart = Math.floor(rand() * palIds.length);
  // Each new seed starts somewhere else in the font list, so „Neue Vorschläge“ walks through the whole selection.
  const fontStart = fontIds.length > count ? ((seed - 1) * count + Math.floor(rand() * count)) % fontIds.length : 0;
  const out = [];
  for (let i = 0; i < count; i++) {
    const fontId = fontIds[(fontStart + i) % fontIds.length];
    const paletteId = palIds[(palStart + i) % palIds.length];
    const params = paramsFor(brief.format, rand, baselines[i % baselines.length]);
    const id = `p${seed}-${i + 1}`;
    const pickTwo = (list, k) => [list[k % list.length], list[(k + 3) % list.length]];
    const bombThrow = brief.format === 'bombing' ? pickTwo(F.fonts, fontStart + i) : null, bombTag = brief.format === 'bombing' ? pickTwo(F.tagFonts, fontStart + i * 2) : null;
    const fonts = brief.format === 'bombing'
      ? { tag: bombTag.map((f) => loaded.get(f)), throwup: bombThrow.map((f) => loaded.get(f)), primary: loaded.get(bombThrow[0]) }
      : { primary: loaded.get(fontId) };
    const fontMeta = fontById(fontId);
    const pre = preflight(brief.text, fonts.primary, fontMeta);
    const usedFonts = brief.format === 'bombing' ? [...bombThrow, ...bombTag] : [fontId];
    if (!pre.ok) { out.push({ id, format: brief.format, fontId, paletteId, params, error: pre.errors.join(' ') }); continue; }
    const art = render(brief.format, fonts, pre.text, params, paletteId, `${brief.format}-${id}`);
    out.push({ id, format: brief.format, fontId, usedFonts, paletteId, params, ...art, why: [...describe(brief.format, fontMeta, paletteId, params), ...(brief.format === 'bombing' ? [`Fonts: ${usedFonts.map((f) => fontById(f).name).join(', ')}`] : [])] });
  }
  return out;
}

/** Game exchange format. Deterministic: no timestamps. */
export function gameArtwork(proposal, brief, seed) {
  const fonts = proposal.usedFonts.map((id) => { const f = fontById(id); return { id, name: f.name, designer: f.designer, license: f.license, source: f.source, sha256: f.sha256 }; });
  return {
    schema: 'nightshift.game-artwork.v1',
    generator: FONTGEN_VERSION,
    format: proposal.format,
    formatLabel: FORMATS[proposal.format].label,
    text: brief.text,
    seed,
    proposal: proposal.id,
    fonts,
    palette: { id: proposal.paletteId, ...PALETTES[proposal.paletteId] },
    params: proposal.params,
    size: { width: proposal.width, height: proposal.height },
    svg: proposal.svg,
    notes: [
      'Die Grafik ist mit einem lizenzierten Font erzeugt; die Font-Dateien selbst sind nicht enthalten.',
      'Darstellung eines Fonts, keine eigene Buchstabenkonstruktion des NIGHTSHIFT-Generators.',
    ],
  };
}

export { esc };
