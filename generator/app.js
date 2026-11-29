// Font generator page: loads the licensed fonts (unmodified TTF), verifies their hashes and renders
// four proposals per brief. State lives in the URL hash (#format=…&word=…&seed=…) so results can be shared.
import { parseTTF } from '../src/fontgen/ttf.js';
import { FONTS, FONT_DIR, fontById } from '../src/fontgen/fonts.js';
import { FORMATS, PALETTES, generateProposals, gameArtwork, preflight, esc } from '../src/fontgen/generate.js';

const $ = (id) => document.getElementById(id);
const selftest = { ready: false, errors: [], proposals: 0, format: null, hashMismatch: [] };
const publish = () => { document.documentElement.dataset.selftest = JSON.stringify(selftest); };
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

const loaded = new Map();
async function loadFonts() {
  await Promise.all(FONTS.map(async (f) => {
    const res = await fetch(`../${FONT_DIR}${f.file}`);
    if (!res.ok) throw new Error(`${f.name} nicht erreichbar (HTTP ${res.status})`);
    const buf = await res.arrayBuffer();
    if (crypto?.subtle) { const h = hex(await crypto.subtle.digest('SHA-256', buf)); if (h !== f.sha256) selftest.hashMismatch.push(f.id); }
    loaded.set(f.id, parseTTF(buf));
  }));
}

function readState() {
  const u = new URLSearchParams(location.hash.slice(1));
  const format = FORMATS[u.get('format')] ? u.get('format') : 'throwup';
  return { format, word: u.get('word') ?? 'Nightshift', font: fontById(u.get('font')) ? u.get('font') : '', palette: PALETTES[u.get('palette')] ? u.get('palette') : '', seed: Math.max(1, parseInt(u.get('seed') ?? '1', 10) || 1) };
}
function writeState(s) {
  const u = new URLSearchParams({ format: s.format, word: s.word, seed: String(s.seed) });
  if (s.font) u.set('font', s.font); if (s.palette) u.set('palette', s.palette);
  history.replaceState(null, '', `#${u}`);
}

function buildForm(s) {
  $('formats').innerHTML = Object.entries(FORMATS).map(([k, f]) => `<label><input type="radio" name="format" value="${k}"${k === s.format ? ' checked' : ''}><span>${esc(f.label)}</span></label>`).join('');
  $('palette').innerHTML = `<option value="">abwechselnd</option>${Object.entries(PALETTES).map(([k, p]) => `<option value="${k}"${k === s.palette ? ' selected' : ''}>${esc(p.label)}</option>`).join('')}`;
  $('word').value = s.word;
  fillFonts(s);
  $('font-list').innerHTML = FONTS.map((f) => `<li><strong>${esc(f.name)}</strong> – ${esc(f.designer)} · ${esc(f.license)} · <a href="../${FONT_DIR}${f.licenseFile}">Lizenztext</a> · <a href="${esc(f.source)}" rel="noopener">Quelle</a> <span class="hint">(${esc(f.character)})</span></li>`).join('');
}
function fillFonts(s) {
  const F = FORMATS[s.format];
  $('font-field').hidden = s.format === 'bombing';
  $('font').innerHTML = `<option value="">abwechselnd (${F.fonts.length} passende)</option>${F.fonts.map((id) => `<option value="${id}"${id === s.font ? ' selected' : ''}>${esc(fontById(id).name)}</option>`).join('')}`;
  $('format-text').textContent = F.text;
}

function download(name, data, type) {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function png(p) {
  const img = new Image();
  img.src = URL.createObjectURL(new Blob([p.svg], { type: 'image/svg+xml' }));
  await img.decode();
  const scale = Math.min(2, 4096 / Math.max(p.width, p.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(p.width * scale), height: Math.round(p.height * scale) });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(img.src);
  return new Promise((r) => c.toBlob(r, 'image/png'));
}

let current = [];
function run() {
  const s = readState();
  const brief = { text: s.word, format: s.format, fontId: s.font || null, paletteId: s.palette || null };
  const firstFont = loaded.get(s.font || FORMATS[s.format].fonts[0]);
  const pre = preflight(s.word, firstFont, fontById(s.font || FORMATS[s.format].fonts[0]));
  $('error').hidden = pre.ok; $('error').textContent = pre.errors.join(' ');
  if (!pre.ok) { $('results').innerHTML = ''; $('status').textContent = 'Keine Vorschläge – bitte das Wort anpassen.'; Object.assign(selftest, { proposals: 0, format: s.format, error: pre.errors.join(' ') }); publish(); return; }
  current = generateProposals({ ...brief, text: pre.text }, loaded, s.seed);
  const file = (p) => `nightshift-${s.format}-${pre.text.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase()}-${p.id}`;
  $('results').innerHTML = current.map((p, i) => `<li class="card" data-proposal="${p.id}">
    <div class="wall">${p.error ? `<p class="error">${esc(p.error)}</p>` : p.svg}</div>
    <div class="meta"><h3>Vorschlag ${i + 1}</h3><ul>${(p.why ?? []).map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
    ${p.error ? '' : `<div class="dl"><button type="button" class="btn small" data-dl="svg" data-i="${i}">SVG</button><button type="button" class="btn small" data-dl="png" data-i="${i}">PNG</button><button type="button" class="btn small ghost" data-dl="json" data-i="${i}">Spiel-JSON</button></div>`}</div></li>`).join('');
  $('status').textContent = `${current.filter((p) => !p.error).length} Vorschläge für „${pre.text}“ als ${FORMATS[s.format].label}. Startwert ${s.seed}.`;
  $('results').onclick = async (e) => {
    const b = e.target.closest('[data-dl]'); if (!b) return;
    const p = current[+b.dataset.i];
    if (b.dataset.dl === 'svg') download(`${file(p)}.svg`, p.svg, 'image/svg+xml');
    if (b.dataset.dl === 'png') download(`${file(p)}.png`, await png(p));
    if (b.dataset.dl === 'json') download(`${file(p)}.json`, JSON.stringify(gameArtwork(p, { text: pre.text }, s.seed), null, 2), 'application/json');
  };
  Object.assign(selftest, { error: null, proposals: current.filter((p) => !p.error).length, format: s.format, seed: s.seed, overflow: document.documentElement.scrollWidth - innerWidth });
  publish();
}

function fromForm(seedDelta = 0) {
  const s = readState();
  const format = document.querySelector('input[name=format]:checked')?.value ?? s.format;
  const next = { format, word: $('word').value, font: format === s.format ? $('font').value : '', palette: $('palette').value, seed: seedDelta ? s.seed + seedDelta : 1 };
  writeState(next);
  if (format !== s.format) fillFonts(next);
  run();
}

try {
  const s = readState();
  buildForm(s);
  await loadFonts();
  run();
  $('brief').addEventListener('submit', (e) => { e.preventDefault(); fromForm(); });
  $('again').addEventListener('click', () => fromForm(1));
  $('formats').addEventListener('change', () => fromForm());
  $('font').addEventListener('change', () => fromForm());
  $('palette').addEventListener('change', () => fromForm());
  addEventListener('hashchange', () => { buildForm(readState()); run(); });
  selftest.ready = true;
} catch (e) {
  selftest.errors.push(e.message);
  $('status').textContent = `Fehler: ${e.message}`;
}
publish();
