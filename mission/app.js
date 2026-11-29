// „Depot Nord“ – first playable slice (docs/GAME_DESIGN_01.md). UI, input and the fixed-step loop.
// Logic: src/game/stealth/ (sim, escape). World: scene.js, escape-scene.js. Artworks: font generator (D-018).
import { DEPOT_NORD as M } from '../src/game/stealth/missions/depot-nord.js';
import { createGame, step, command, canPaint, objectivesStatus, stars, phaseOf, save, restore, resolveEscape, paintSeconds, DT, DIFFICULTY, FORMATS, RESULT_TEXT, CELL, typeAt } from '../src/game/stealth/sim.js';
import { createEscape, escapeStep, escapeCommand, autopilot } from '../src/game/stealth/escape.js';
import { parseTTF } from '../src/fontgen/ttf.js';
import { FONTS, FONT_DIR } from '../src/fontgen/fonts.js';
import { generateProposals, preflight, esc } from '../src/fontgen/generate.js';
import { createWorld } from './scene.js';
import { createEscapeView } from './escape-scene.js';

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const selftest = { ready: false, errors: [], phase: 'planung' };
const publish = () => { document.documentElement.dataset.selftest = JSON.stringify(selftest); };
addEventListener('error', (e) => { selftest.errors.push(String(e.message)); publish(); });
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const areaLabel = Object.fromEntries(M.areas.map((a) => [a.id, a.label]));
const clockText = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

// ---------- fonts ----------
const fonts = new Map();
async function loadFonts() {
  await Promise.all(FONTS.map(async (f) => { const r = await fetch(`../${FONT_DIR}${f.file}`); if (!r.ok) throw new Error(`${f.name} nicht erreichbar`); fonts.set(f.id, parseTTF(await r.arrayBuffer())); }));
}
const proposalsFor = (name, format, seed) => generateProposals({ text: name, format }, fonts, seed).filter((p) => !p.error);

// ---------- planning ----------
const defaultQuality = Q.has('niedrig') || (Q.has('selftest') && !Q.has('hoch')) ? 'niedrig' : Q.has('hoch') ? 'hoch' : store.get('nightshift.mission.quality', matchMedia('(max-width: 700px)').matches ? 'niedrig' : 'hoch');
const plan = { quality: defaultQuality, difficulty: store.get('nightshift.mission.difficulty', 'normal'), name: store.get('nightshift.game.writer', 'Nightshift'), ladder: false, draftSeed: 1, drafts: [], draft: null };
function renderPlan() {
  $('briefing').textContent = M.briefing;
  $('name').value = plan.name;
  $('diffs').innerHTML = Object.entries(DIFFICULTY).map(([k, d]) => `<button type="button" data-diff="${k}" aria-pressed="${k === plan.difficulty}">${d.label}</button>`).join('');
  const D = DIFFICULTY[plan.difficulty];
  $('diff-text').textContent = `${D.realSeconds ? `Morgengrauen nach etwa ${Math.round(D.realSeconds / 60)} Minuten` : 'Kein Morgengrauen'} · Malzeit ×${D.paint} · Wachen sehen ×${D.sight} · ${D.cans} Dosen · Speichern ${D.save === 'jederzeit' ? 'jederzeit' : 'nur in Verstecken'}.`;
  $('ladder').checked = plan.ladder;
  $('quality').value = plan.quality;
  renderDrafts();
}
function renderDrafts() {
  const pre = preflight(plan.name, fonts.get('bungee'));
  if (!pre.ok) { $('drafts').innerHTML = ''; $('plan-error').hidden = false; $('plan-error').textContent = pre.errors.join(' '); return; }
  $('plan-error').hidden = true;
  plan.drafts = proposalsFor(pre.text, 'piece', plan.draftSeed);
  $('drafts').innerHTML = plan.drafts.map((p, i) => `<li><button type="button" data-draft="${i}" aria-pressed="${plan.draft === i}" aria-label="Entwurf ${i + 1}: ${esc(p.why.join(', '))}">${p.svg}</button></li>`).join('');
}

// ---------- mission ----------
let S = null, world = null, paused = false, cones = true, runHeld = false, acc = 0, last = 0, escape = null, escView = null, painting = null, toastT = 0;
const arts = {}; // spot → proposal

function toast(text) { $('toast').textContent = text; $('toast').classList.add('on'); toastT = 2.6; }

async function startMission({ restoreFrom = null } = {}) {
  const pre = preflight($('name').value, fonts.get('bungee'));
  if (!pre.ok) { $('plan-error').hidden = false; $('plan-error').textContent = pre.errors.join(' '); return; }
  plan.name = pre.text; store.set('nightshift.game.writer', plan.name); store.set('nightshift.mission.difficulty', plan.difficulty);
  S = restoreFrom ? restore(M, restoreFrom.state) : createGame(M, { difficulty: plan.difficulty, seed: 1, loadout: { leiter: plan.ladder, draft: plan.draft != null ? 'piece' : null } });
  for (const k of Object.keys(arts)) delete arts[k];
  if (restoreFrom) Object.assign(arts, restoreFrom.arts ?? {});
  if (world && world.quality !== plan.quality) { world.dispose(); world = null; }
  if (!world) { world = createWorld($('view'), M, S, { quality: plan.quality }); bindView(); }
  for (const [spot, a] of Object.entries(arts)) await world.setArt(spot, a.svg);
  $('plan').hidden = true; $('result').hidden = true; $('hud').hidden = false; $('controls').hidden = false; $('objectives').hidden = false;
  paused = false; $('paused').hidden = true;
  selftest.phase = 'mission'; publish();
  toast(restoreFrom ? 'Spielstand geladen.' : 'Mission läuft. Leertaste pausiert.');
}

function hud() {
  if (!S) return;
  const W = S.writer, g = S._grid, area = g.areaOf[Math.floor(W.y) * g.w + Math.floor(W.x)];
  $('h-clock').textContent = clockText(S.clock);
  $('h-phase').textContent = phaseOf(S, M);
  $('h-area').textContent = area ? `${area} – ${areaLabel[area]}` : '–';
  $('h-vis').style.width = `${Math.round(W.visible * 100)}%`;
  $('h-vis').style.background = W.hidden ? '#6fa8ff' : W.visible > 0.55 ? '#ff5a4a' : W.visible > 0.3 ? '#ffd23f' : '#d6f34a';
  $('h-cans').textContent = String(S.cans);
  $('h-items').textContent = [S.items.schluessel && 'Schlüssel', S.items.leiter && 'Leiter', S.draft && 'Entwurf'].filter(Boolean).join(', ') || '–';
  for (const b of document.querySelectorAll('[data-mode]')) { b.setAttribute('aria-pressed', String(W.mode === b.dataset.mode)); if (b.dataset.mode === 'rennen') b.disabled = S.items.leiter; }
  const near = nearSpot();
  $('b-paint').disabled = !near; $('b-paint').textContent = W.painting ? 'Aufhören' : near ? `Malen: ${near.label}` : 'Malen';
  if (W.painting) $('b-paint').disabled = false;
  $('b-flee').hidden = !S.guards.some((G) => G.state === 'alarm');
  const st = objectivesStatus(S, M);
  $('objectives').innerHTML = M.objectives.map((o) => `<li class="${st[o.id] ? 'done' : ''}">${esc(o.label)}</li>`).join('');
  const D = DIFFICULTY[S.difficulty];
  const canSave = D.save === 'jederzeit' || W.hidden;
  $('b-save').disabled = !canSave; $('b-save').title = canSave ? 'Speichern' : 'Speichern nur in einem Versteck';
  $('b-load').disabled = !store.get('nightshift.mission.save', null);
  Object.assign(selftest, { phase: S.phase, t: +S.t.toFixed(2), result: S.result, alarms: S.alarms, spots: Object.fromEntries(Object.entries(S.spots).map(([k, v]) => [k, +v.progress.toFixed(2)])), writer: [+W.x.toFixed(2), +W.y.toFixed(2)], guards: S.guards.map((G) => G.state), stats: world?.stats?.() });
}
const nearSpot = () => M.spots.find((s) => Math.hypot(S.writer.x - (s.x + 0.5), S.writer.y - (s.y + 0.5)) <= 1.6 && !S.spots[s.id].done) ?? null;

function act(cmd, quiet = false) { const r = command(S, M, cmd); if (!r.ok && !quiet) toast(r.reason); return r; }

// ---------- painting ----------
function openPaint() {
  const spot = nearSpot(); if (!spot) return;
  if (S.writer.painting) { act({ type: 'stopPaint' }); return; }
  const begun = S.spots[spot.id].format;
  if (begun) { act({ type: 'paint', spot: spot.id, format: begun }); return; }
  paused = true; painting = { spot, format: null, props: [], pick: null, seed: 1 };
  renderPaint(); $('paint').hidden = false;
}
function renderPaint() {
  const P = painting;
  $('paint-title').textContent = `Malen: ${P.spot.label}`;
  $('paint-formats').innerHTML = Object.entries(FORMATS).map(([f, F]) => { const c = canPaint(S, M, P.spot.id, f); return `<button type="button" data-pf="${f}" aria-pressed="${P.format === f}" ${c.ok ? '' : `disabled title="${esc(c.reason)}"`}>${F.label} · ${Math.round(paintSeconds(S, f))} s · ${F.cans} Dosen</button>`; }).join('');
  const reasons = Object.keys(FORMATS).map((f) => [f, canPaint(S, M, P.spot.id, f)]).filter(([, c]) => !c.ok).map(([f, c]) => `${FORMATS[f].label}: ${c.reason}`);
  $('paint-reason').textContent = reasons.join(' · ');
  $('paint-props').innerHTML = P.props.map((p, i) => `<li><button type="button" data-pp="${i}" aria-pressed="${P.pick === i}" aria-label="Vorschlag ${i + 1}">${p.svg}</button></li>`).join('');
  $('paint-go').disabled = P.pick == null;
  $('paint-more').hidden = !P.format || P.props.length < 2;
}
async function goPaint() {
  const P = painting, art = P.props[P.pick];
  const r = act({ type: 'paint', spot: P.spot.id, format: P.format, art: { proposalId: art.id, fontId: art.fontId, paletteId: art.paletteId } });
  if (r.ok) { arts[P.spot.id] = { svg: art.svg, format: P.format }; await world.setArt(P.spot.id, art.svg); }
  closePaint();
}
function closePaint() { painting = null; $('paint').hidden = true; paused = false; }

// ---------- escape ----------
function startEscape() {
  escape = createEscape(M, S.difficulty, Math.floor(S.t));
  $('escape').hidden = false; $('controls').hidden = true;
  escView = createEscapeView($('escape-view'), escape);
  selftest.phase = 'flucht'; publish();
}
function endEscape() {
  resolveEscape(S, escape.escaped);
  escView.dispose(); escView = null; $('escape').hidden = true;
  selftest.escape = { escaped: escape.escaped, hits: escape.hits.length };
  escape = null;
}

// ---------- result ----------
function showResult() {
  $('hud').hidden = true; $('controls').hidden = true; $('objectives').hidden = true;
  const st = objectivesStatus(S, M), n = stars(S, M);
  $('r-text').textContent = `${RESULT_TEXT[S.result]}${S.result === 'erfolg' ? (S.alarms ? ` Aber es gab ${S.alarms === 1 ? 'einen Alarm' : `${S.alarms} Alarme`}.` : ' Niemand hat dich bemerkt.') : ''}`;
  $('r-stars').textContent = '★'.repeat(n) + '☆'.repeat(3 - n); $('r-stars').setAttribute('aria-label', `${n} von 3 Sternen, Grad ${DIFFICULTY[S.difficulty].label}`);
  $('r-obj').innerHTML = M.objectives.map((o) => `<li class="${st[o.id] ? 'done' : ''}">${esc(o.label)}</li>`).join('');
  $('r-score').innerHTML = [['Grad', DIFFICULTY[S.difficulty].label], ['Zeit', `${Math.floor(S.t / 60)}:${String(Math.floor(S.t % 60)).padStart(2, '0')}`], ['Uhrzeit', clockText(S.clock)], ['Alarme', S.alarms], ['Arbeiten', Object.values(S.spots).filter((x) => x.done).length]].map(([k, v]) => `<li><span class="hint">${k}</span><strong>${v}</strong></li>`).join('');
  const photos = M.spots.filter((s) => S.spots[s.id].progress > 0 && arts[s.id]);
  $('r-photos').innerHTML = photos.length ? photos.map((s) => `<li>${arts[s.id].svg}<p>${esc(FORMATS[S.spots[s.id].format].label)} · ${esc(s.label)}${S.spots[s.id].done ? '' : ' (unfertig)'}</p></li>`).join('') : '<li><p>Kein Foto – diese Nacht ist nichts entstanden.</p></li>';
  $('result').hidden = false; $('result').focus();
  const best = store.get('nightshift.mission.best', {}); const key = `${M.id}|${S.difficulty}`; best[key] = Math.max(best[key] ?? 0, n); store.set('nightshift.mission.best', best);
  Object.assign(selftest, { phase: 'ende', result: S.result, stars: n, photos: photos.length }); publish();
}

// ---------- loop ----------
function frame(now) {
  const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
  if (escape) {
    acc += dt; while (acc >= DT) { if (Q.has('auto') || Q.has('autoflucht')) { const a = autopilot(escape); if (a) escapeCommand(escape, a); } escapeStep(escape); acc -= DT; if (escape.over) break; }
    if (escView) { escView.update(escape); $('e-stamina').style.width = `${escape.stamina * 100}%`; $('e-gap').style.width = `${Math.min(100, (escape.gap / escape.gapStart) * 50)}%`; $('e-dist').style.width = `${(escape.distance / escape.length) * 100}%`; }
    if (escape.over) { endEscape(); showResult(); }
  } else if (S && S.phase === 'mission') {
    if (!paused) { acc += dt * (Q.has('fast') ? 6 : 1); while (acc >= DT && S.phase === 'mission') { step(S, M); acc -= DT; } }
    hud();
    world.update(S, { cones, path: S.writer.path });
    if (S.phase === 'flucht') startEscape();
    else if (S.phase === 'ende') showResult();
  } else if (S && S.phase === 'flucht' && !escape) startEscape();
  else if (S && world && $('result').hidden) world.update(S, { cones }); // no 3D rendering behind the result sheet
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
  if (!S || S.phase === 'mission' || escape) publish();
  requestAnimationFrame(frame);
}

// ---------- input ----------
let viewBound = false;
function bindView() {
  if (viewBound) return; viewBound = true;
  const el = $('view');
  let down = null, lastTap = 0;
  el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, moved: false }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 8) { down.moved = true; world.pan(-dx, -dy); down.x = e.clientX; down.y = e.clientY; } });
  el.addEventListener('pointerup', (e) => {
    if (!down || down.moved || !S || S.phase !== 'mission') { down = null; return; }
    down = null;
    const p = world.pick(e.clientX, e.clientY);
    if (p.guard) { const G = S.guards.find((x) => x.id === p.guard); toast(`${G.label}: ${G.state === 'ruhig' ? 'ruhig' : G.state === 'misstrauisch' ? 'misstrauisch' : 'Alarm!'}`); return; }
    const dbl = performance.now() - lastTap < 320; lastTap = performance.now();
    if (dbl && !S.items.leiter) act({ type: 'mode', mode: 'rennen' }, true);
    act({ type: 'moveTo', x: p.x, y: p.y });
    world.follow();
  });
  el.addEventListener('wheel', (e) => { e.preventDefault(); world.zoom(e.deltaY < 0 ? 1.1 : 0.9); }, { passive: false });
}
const keys = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
addEventListener('keydown', (e) => {
  if (e.target.closest('input')) return;
  if (escape) {
    const map = { ArrowLeft: 'links', a: 'links', ArrowRight: 'rechts', d: 'rechts', ArrowUp: 'springen', w: 'springen', ' ': 'springen', ArrowDown: 'ducken', s: 'ducken' };
    if (map[e.key]) { e.preventDefault(); escapeCommand(escape, map[e.key]); }
    return;
  }
  if (!S || S.phase !== 'mission' || painting) { if (e.key === 'Escape' && painting) closePaint(); return; }
  if (e.key === ' ') { e.preventDefault(); paused = !paused; $('paused').hidden = !paused; return; }
  // camera works while paused, too
  if (e.key.toLowerCase() === 'z') { world.rotate(-1); return; }
  if (e.key.toLowerCase() === 'x') { world.rotate(1); return; }
  if (e.key === '+') { world.zoom(1.15); return; }
  if (e.key === '-') { world.zoom(0.87); return; }
  if (e.key.toLowerCase() === 'v') { toggleCones(); return; }
  if (paused) return;
  const k = keys[e.key] ?? keys[e.key.toLowerCase()];
  if (k) {
    e.preventDefault(); // camera rotation changes the screen direction of the grid axes
    act({ type: 'step', dx: k[0], dy: k[1] }, true); world.follow(); return;
  }
  if (e.key === 'Shift' && !runHeld && !S.items.leiter) { runHeld = true; act({ type: 'mode', mode: 'rennen' }, true); }
  if (e.key.toLowerCase() === 'c') act({ type: 'mode', mode: S.writer.mode === 'schleichen' ? 'gehen' : 'schleichen' }, true);
  if (e.key.toLowerCase() === 'e') openPaint();
  if (e.key.toLowerCase() === 'f') act({ type: 'flee' });
  if (e.key.toLowerCase() === 'v') toggleCones();
  if (e.key.toLowerCase() === 'z') world.rotate(-1);
  if (e.key.toLowerCase() === 'x') world.rotate(1);
  if (e.key === '+') world.zoom(1.15);
  if (e.key === '-') world.zoom(0.87);
});
addEventListener('keyup', (e) => { if (e.key === 'Shift' && runHeld && S?.phase === 'mission') { runHeld = false; act({ type: 'mode', mode: 'gehen' }, true); } });
function toggleCones() { cones = !cones; $('b-cones').setAttribute('aria-pressed', String(cones)); }

document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.diff) { plan.difficulty = b.dataset.diff; renderPlan(); }
  else if (b.dataset.draft != null) { plan.draft = plan.draft === +b.dataset.draft ? null : +b.dataset.draft; renderDrafts(); }
  else if (b.id === 'more-drafts') { plan.draftSeed++; plan.draft = null; renderDrafts(); }
  else if (b.id === 'start') startMission();
  else if (b.dataset.mode) act({ type: 'mode', mode: b.dataset.mode });
  else if (b.id === 'b-paint') openPaint();
  else if (b.id === 'b-flee') act({ type: 'flee' });
  else if (b.id === 'b-pause') { paused = !paused; $('paused').hidden = !paused; }
  else if (b.id === 'b-cones') toggleCones();
  else if (b.id === 'b-rotl') world.rotate(-1);
  else if (b.id === 'b-rotr') world.rotate(1);
  else if (b.id === 'b-follow') world.follow();
  else if (b.id === 'b-save') { if (store.set('nightshift.mission.save', { state: save(S), arts, plan: { ...plan, drafts: [] } })) toast('Gespeichert.'); else toast('Speichern ist in diesem Browser nicht möglich.'); }
  else if (b.id === 'b-load') { const sv = store.get('nightshift.mission.save', null); if (sv) startMission({ restoreFrom: sv }); }
  else if (b.dataset.pf) { painting.format = b.dataset.pf; painting.pick = null; painting.props = painting.format === 'piece' && S.draft === 'piece' && plan.draft != null ? [plan.drafts[plan.draft]] : proposalsFor(plan.name, painting.format, painting.seed++); if (painting.props.length === 1) painting.pick = 0; renderPaint(); }
  else if (b.dataset.pp != null) { painting.pick = +b.dataset.pp; renderPaint(); }
  else if (b.id === 'paint-go') goPaint();
  else if (b.id === 'paint-more') { painting.props = proposalsFor(plan.name, painting.format, painting.seed++); painting.pick = null; renderPaint(); }
  else if (b.id === 'paint-cancel') closePaint();
  else if (b.dataset.esc && escape) escapeCommand(escape, b.dataset.esc);
  else if (b.id === 'again') startMission();
  else if (b.id === 'replan') { $('result').hidden = true; $('plan').hidden = false; selftest.phase = 'planung'; publish(); }
});
$('name').addEventListener('change', () => { plan.name = $('name').value; plan.draft = null; renderDrafts(); });
$('ladder').addEventListener('change', () => { plan.ladder = $('ladder').checked; });
$('quality').addEventListener('change', () => { plan.quality = $('quality').value; store.set('nightshift.mission.quality', plan.quality); });

// ---------- browser check (?selftest&auto): plays the quiet route from the tests at high speed ----------
async function autoplay() {
  // the quiet route from tests/game-stealth.test.js: wait on the street, slip in through the dark gap,
  // paint in rounds and hide in the dark corner while guards pass
  const until = (pred, max = 300) => { for (let i = 0; i < max * 20 && S.phase === 'mission' && !pred(); i++) step(S, M); };
  const guard = (id) => S.guards.find((g) => g.id === id);
  const go = (x, y, mode = 'schleichen') => { act({ type: 'mode', mode }, true); act({ type: 'moveTo', x, y }, true); until(() => !S.writer.path, 120); };
  const danger = () => Math.abs(guard('zaun').x - 30.5) < 11 || (guard('gleise').y > 19 && Math.abs(guard('gleise').x - 30.5) < 11);
  plan.ladder = false; plan.draft = 0; await startMission();
  go(46.5, 30.5, 'gehen');
  until(() => guard('zaun').x < 24 && guard('zaun').wp === 0 && guard('gleise').wp === 5 && guard('gleise').x < 30, 400);
  go(34.5, 19.5, 'gehen');
  let first = true;
  for (let k = 0; k < 20 && !S.spots.p1.done && S.phase === 'mission'; k++) {
    until(() => !danger(), 200);
    go(30.5, 19.5);
    if (first) { painting = { spot: M.spots[0], format: 'piece', props: [plan.drafts[0]], pick: 0 }; await goPaint(); first = false; }
    else act({ type: 'paint', spot: 'p1', format: 'piece' }, true);
    until(() => S.spots.p1.done || danger(), 60);
    act({ type: 'stopPaint' }, true);
    if (!S.spots.p1.done) go(34.5, 19.5);
  }
  world.update(S, { cones: true });
  selftest.paintedTexture = S.spots.p1.done;
  if (Q.has('nachmalen')) { selftest.ready = true; hud(); publish(); return 'hold'; }
  go(34.5, 19.5); until(() => guard('zaun').x < 22 && guard('zaun').wp === 0, 200);
  go(46.5, 30.5, 'gehen'); go(0.5, 30.5, 'gehen'); until(() => S.phase !== 'mission', 120);
  if (S.phase === 'flucht') { startEscape(); while (!escape.over) { const a = autopilot(escape); if (a) escapeCommand(escape, a); escapeStep(escape); } escView.update(escape); endEscape(); }
  showResult();
}

// ---------- start ----------
try {
  await loadFonts();
  renderPlan();
  requestAnimationFrame(frame);
  if (Q.has('auto')) { if (await autoplay() === 'hold') { paused = true; } }
  else if (Q.has('start') || Q.has('flucht')) { await startMission();
    if (Q.get('pos')) { const [x, y] = Q.get('pos').split(',').map(Number); Object.assign(S.writer, { x, y }); } // dev/proof hook: start position
    if (Q.get('lauf')) { const [x, y] = Q.get('lauf').split(',').map(Number); act({ type: 'mode', mode: 'rennen' }, true); act({ type: 'moveTo', x, y }, true); } if (Q.has('flucht')) { S.guards[0].state = 'alarm'; act({ type: 'flee' }); startEscape(); if (Q.has('autoflucht')) { while (!escape.over) { const a = autopilot(escape); if (a) escapeCommand(escape, a); escapeStep(escape); } escView.update(escape); endEscape(); showResult(); } } }
  selftest.ready = true;
} catch (e) { selftest.errors.push(e.message); $('plan-error').hidden = false; $('plan-error').textContent = `Fehler: ${e.message}`; }
publish();
