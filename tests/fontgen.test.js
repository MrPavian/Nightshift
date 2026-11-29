// Font generator: licensed fonts (unmodified, hash-pinned), TTF reader, four formats, determinism, export.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parseTTF, } from '../src/fontgen/ttf.js';
import { FONTS, FONT_DIR, fontById } from '../src/fontgen/fonts.js';
import { FORMATS, PALETTES, generateProposals, gameArtwork, preflight, transformPath, layoutWord, rng } from '../src/fontgen/generate.js';

const loaded = new Map(FONTS.map((f) => [f.id, parseTTF(readFileSync(FONT_DIR + f.file))]));
const ALNUM = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'];

test('every font is the unmodified file with a commercial-use licence text next to it', () => {
  for (const f of FONTS) {
    assert.equal(createHash('sha256').update(readFileSync(FONT_DIR + f.file)).digest('hex'), f.sha256, `${f.id} unchanged`);
    assert.ok(existsSync(FONT_DIR + f.licenseFile), `${f.id} licence text`);
    assert.match(f.license, /^(SIL Open Font License 1\.1|Apache License 2\.0)$/, f.id);
    const text = readFileSync(FONT_DIR + f.licenseFile, 'utf8');
    assert.match(text, f.license.startsWith('SIL') ? /SIL OPEN FONT LICENSE Version 1\.1|SIL Open Font License, Version 1\.1/i : /Apache License\s+Version 2\.0/, `${f.id} licence text matches`);
  }
  for (const F of Object.values(FORMATS)) for (const id of [...F.fonts, ...(F.tagFonts ?? [])]) assert.ok(fontById(id), id);
});

test('TTF reader: metrics, A–Z a–z 0–9 present, outlines are closed paths in font units', () => {
  for (const f of FONTS) {
    const F = loaded.get(f.id);
    assert.ok(F.unitsPerEm >= 1000 && F.ascender > 0 && F.descender < 0, f.id);
    for (const c of ALNUM) {
      const g = F.glyph(c);
      assert.ok(g.found && g.advance > 0, `${f.id} ${c}`);
      assert.match(g.path, /^M[-\d. ]+(?:[LQ][-\d. ]+)*Z(?:M[-\d. ]+(?:[LQ][-\d. ]+)*Z)*$/, `${f.id} ${c} path`);
      assert.ok(g.bbox.yMin < 0, `${f.id} ${c}: drawn above the baseline`);
    }
    // The catalogue says whether a font has real lowercase letters with descenders; caps-style fonts do not.
    if (f.descender) assert.ok(F.glyph('g').bbox.yMax > 50, `${f.id}: g has a descender`);
    else assert.ok(F.glyph('g').bbox.yMax <= 50, `${f.id}: caps-style g without descender`);
    assert.equal(F.has('一'), false, `${f.id}: no CJK`);
  }
  // Known values from the font files (hhea / head).
  assert.equal(loaded.get('bungee').unitsPerEm, 1000);
  assert.equal(loaded.get('permanent-marker').unitsPerEm, 1024);
  assert.equal(loaded.get('bungee').glyph('A').advance, 730);
});

test('catalogue: every font offered for at least one format, each format has a real choice, no duplicate files', () => {
  assert.equal(new Set(FONTS.map((f) => f.file)).size, FONTS.length);
  assert.equal(new Set(FONTS.map((f) => f.id)).size, FONTS.length);
  for (const f of FONTS) assert.ok(f.formats.length && f.formats.every((x) => ['tag', 'throwup', 'piece'].includes(x)), f.id);
  for (const fmt of ['tag', 'throwup', 'piece']) assert.ok(FORMATS[fmt].fonts.length >= 8, `${fmt}: ${FORMATS[fmt].fonts.length} fonts`);
});

test('„Neue Vorschläge“ walks through the whole font selection of a format', () => {
  for (const fmt of ['tag', 'throwup', 'piece']) {
    const seen = new Set();
    for (let seed = 1; seed <= 6; seed++) for (const p of generateProposals({ text: 'Ruhr', format: fmt }, loaded, seed)) seen.add(p.fontId);
    assert.ok(seen.size >= FORMATS[fmt].fonts.length - 1, `${fmt}: ${seen.size} of ${FORMATS[fmt].fonts.length} fonts in six rounds`);
  }
});

test('path transform keeps the command structure and applies the matrix', () => {
  assert.equal(transformPath('M0 0L10 0Q10 10 0 10Z', [2, 0, 0, 2, 5, 1]), 'M5 1L25 1Q25 21 5 21Z');
  const r = rng('x'); const a = [r(), r()]; const r2 = rng('x'); assert.deepEqual([r2(), r2()], a);
});

test('preflight reports unsupported characters and length instead of dropping them', () => {
  const F = loaded.get('rubik-bubbles');
  assert.deepEqual(preflight('  Ruhr  Pott ', F).text, 'Ruhr Pott');
  assert.equal(preflight('Café', F).ok, false);
  assert.match(preflight('Café', F).errors.join(), /é/);
  assert.match(preflight('abcdefghijklmn', F).errors.join(), /Höchstens 12/);
  assert.match(preflight('', F).errors.join(), /Gib ein Wort ein/);
});

test('each format gives four valid, deterministic, visibly different proposals', () => {
  for (const format of Object.keys(FORMATS)) {
    const a = generateProposals({ text: 'Nightshift', format }, loaded, 3);
    const b = generateProposals({ text: 'Nightshift', format }, loaded, 3);
    assert.equal(a.length, 4, format);
    assert.deepEqual(a.map((p) => p.svg), b.map((p) => p.svg), `${format} deterministic`);
    for (const p of a) {
      assert.ok(!p.error, `${format} ${p.error}`);
      assert.match(p.svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[^>]* viewBox="[-\d. ]+"/, format);
      assert.doesNotMatch(p.svg, /NaN|undefined|Infinity/, format);
      assert.doesNotMatch(p.svg, /<image|<text|font-family/, `${format}: outlines only, no font or images embedded`);
      assert.ok(p.width > 50 && p.height > 30, format);
      const ids = [...p.svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      assert.equal(new Set(ids).size, ids.length, `${format}: unique ids`);
      for (const ref of p.svg.matchAll(/href="#([^"]+)"|url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref[1] ?? ref[2]), `${format}: dangling ref`);
    }
    const sig = (p) => [p.fontId, p.paletteId, p.params.baseline ?? '', p.params.slant ?? p.params.tags];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const diff = sig(a[i]).filter((v, k) => v !== sig(a[j])[k]).length;
      assert.ok(diff >= 2, `${format}: proposals ${i + 1} and ${j + 1} differ in ${diff} dimensions`);
    }
    const c = generateProposals({ text: 'Nightshift', format }, loaded, 4);
    assert.notDeepEqual(c.map((p) => p.svg), a.map((p) => p.svg), `${format}: a new seed gives new proposals`);
  }
});

test('format characteristics: tag one colour, throw-up outline + fill, piece 3D and gradient, bombing several items', () => {
  const [tag] = generateProposals({ text: 'Ruhr', format: 'tag', paletteId: 'nacht' }, loaded, 1);
  assert.deepEqual([...new Set([...tag.svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/g)].map((m) => m[1]))], [PALETTES.nacht.tag]);
  const [tu] = generateProposals({ text: 'Ruhr', format: 'throwup', paletteId: 'ozean' }, loaded, 1);
  assert.ok(tu.svg.includes(`fill="${PALETTES.ozean.fill}"`) && tu.svg.includes(`stroke="${PALETTES.ozean.outline}"`));
  const [pc] = generateProposals({ text: 'Ruhr', format: 'piece', paletteId: 'feuer' }, loaded, 1);
  assert.match(pc.svg, /<linearGradient/); assert.match(pc.svg, /<clipPath/);
  assert.ok((pc.svg.match(/<use /g) ?? []).length >= pc.params.depth + 3, 'piece: 3D steps');
  for (const bo of generateProposals({ text: 'Ruhr', format: 'bombing' }, loaded, 1)) {
    assert.equal((bo.svg.match(/data-item="throwup"/g) ?? []).length, bo.params.throwups);
    assert.equal((bo.svg.match(/data-item="tag"/g) ?? []).length, bo.params.tags);
    assert.ok(bo.params.tags >= 3 && bo.params.throwups >= 1);
  }
  const fixed = generateProposals({ text: 'Ruhr', format: 'throwup', fontId: 'sedgwick-ave-display', paletteId: 'chrom' }, loaded, 1);
  assert.ok(fixed.every((p) => p.fontId === 'sedgwick-ave-display' && p.paletteId === 'chrom'));
});

test('bounce and slant change the layout, spacing below zero overlaps letters', () => {
  const F = loaded.get('rubik-bubbles');
  const base = { size: 200, spacing: 0, slant: 0, baseline: 'flach', bounce: 0.08 };
  const flat = layoutWord(F, 'ABC', base, rng('a'));
  const wave = layoutWord(F, 'ABC', { ...base, baseline: 'welle' }, rng('a'));
  assert.notEqual(flat.d, wave.d);
  const tight = layoutWord(F, 'ABC', { ...base, spacing: -0.1 }, rng('a'));
  assert.ok(tight.bounds.x1 < flat.bounds.x1);
  assert.ok(tight.boxes[0].x1 > tight.boxes[1].x0, 'letters overlap');
});

test('game export names font, designer and licence, carries the SVG and no timestamp', () => {
  for (const format of Object.keys(FORMATS)) {
    const [p] = generateProposals({ text: 'Ruhr', format }, loaded, 1);
    const g = gameArtwork(p, { text: 'Ruhr' }, 1);
    assert.equal(g.schema, 'nightshift.game-artwork.v1');
    assert.equal(g.format, format);
    assert.ok(g.fonts.length >= 1 && g.fonts.every((f) => f.license && f.designer && f.sha256));
    assert.equal(g.svg, p.svg);
    assert.doesNotMatch(JSON.stringify(g), /"(?:created|date|time)/i);
    assert.deepEqual(gameArtwork(p, { text: 'Ruhr' }, 1), g);
  }
});
