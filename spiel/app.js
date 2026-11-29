// Game prototype 0.1 (docs/GAME_PROTOTYPE_PLAN_01.md): one night at a fictional street corner.
// Scene: Three.js, orthographic isometric camera, procedural wall textures (no external images).
// Artworks: the font generator renders SVG → canvas → wall texture. Logic lives in src/game/night.js.
import * as THREE from 'three';
import { parseTTF } from '../src/fontgen/ttf.js';
import { FONTS, FONT_DIR } from '../src/fontgen/fonts.js';
import { generateProposals, preflight, FORMATS as GEN_FORMATS, esc } from '../src/fontgen/generate.js';
import { WALLS, FORMATS, MODES, createNight, canPaint, paint, endNight, score, clock, attentionFor, wallSlots, END_TEXT } from '../src/game/night.js';

const $ = (id) => document.getElementById(id);
const selftest = { ready: false, errors: [], walls: 0, works: 0, over: false };
const publish = () => { document.documentElement.dataset.selftest = JSON.stringify(selftest); };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('selftest');
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable: the game still works */ } },
};

// ---------- fonts ----------
const loaded = new Map();
async function loadFonts() {
  await Promise.all(FONTS.map(async (f) => {
    const res = await fetch(`../${FONT_DIR}${f.file}`);
    if (!res.ok) throw new Error(`${f.name} nicht erreichbar (HTTP ${res.status})`);
    loaded.set(f.id, parseTTF(await res.arrayBuffer()));
  }));
}

// ---------- wall textures ----------
const PX = 128; // texture pixels per metre
const BASE = { ziegel: '#7a3b2e', rolltor: '#6f7780', beton: '#8b8a86', container: '#2f6e8e', holz: '#8a6a43', putz: '#b9ad97' };
function drawBase(ctx, wall, W, H) {
  ctx.fillStyle = BASE[wall.kind]; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2;
  if (wall.kind === 'ziegel') {
    const bh = PX * 0.18, bw = PX * 0.5;
    for (let y = 0, r = 0; y < H; y += bh, r++) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); for (let x = (r % 2) * bw / 2; x < W; x += bw) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + bh); ctx.stroke(); } }
  } else if (wall.kind === 'rolltor') {
    for (let y = 0; y < H; y += PX * 0.12) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  } else if (wall.kind === 'container') {
    for (let x = 0; x < W; x += PX * 0.25) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x, 0, PX * 0.08, H); }
  } else if (wall.kind === 'holz') {
    for (let x = 0; x < W; x += PX * 0.3) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  } else {
    let s = wall.id.length * 977;
    for (let i = 0; i < (W * H) / 600; i++) { s = (s * 16807) % 2147483647; const x = s % W; s = (s * 16807) % 2147483647; const y = s % H; ctx.fillStyle = `rgba(0,0,0,${0.04 + (s % 10) / 120})`; ctx.fillRect(x, y, 3, 3); }
  }
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.25)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
// Where a work sits on its wall (texture pixels).
function slotRect(wall, format, slot, W, H) {
  if (format === 'piece') return { x: W * 0.06, y: H * 0.12, w: W * 0.88, h: H * 0.72 };
  if (format === 'throwup') return { x: W * 0.12, y: H * 0.22, w: W * 0.76, h: H * 0.55 };
  const n = wallSlots(wall).tags, w = W / n;
  return { x: w * slot + w * 0.04, y: slot % 2 ? H * 0.64 : H * 0.04, w: w * 0.92, h: H * 0.32 };
}
const svgImages = new Map();
function svgImage(svg) {
  if (svgImages.has(svg)) return svgImages.get(svg);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img); img.onerror = () => reject(new Error('Grafik konnte nicht gezeichnet werden'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
  svgImages.set(svg, p);
  return p;
}
const fit = (img, r) => { const s = Math.min(r.w / img.width, r.h / img.height); const w = img.width * s, h = img.height * s; return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h }; };

// ---------- scene ----------
const meshes = new Map(); // wallId → {mesh, canvas, ctx, texture, wall}
let renderer, scene, camera, raycaster, pointer;
function buildScene() {
  const host = $('scene');
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  host.append(renderer.domElement);
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#14161a');
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  camera.position.set(24, 22, 24); camera.lookAt(-0.5, 1.5, -2.5);
  scene.add(new THREE.HemisphereLight('#9fb2d8', '#2a2018', 2.2));
  const moon = new THREE.DirectionalLight('#d8e0ff', 2.0); moon.position.set(10, 25, 18); scene.add(moon);
  for (const [x, z] of [[-6, -5], [5, -5], [1, 1]]) {
    const lamp = new THREE.PointLight('#ffb35c', 60, 18, 1.4); lamp.position.set(x, 5, z); scene.add(lamp);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5), new THREE.MeshStandardMaterial({ color: '#222' })); pole.position.set(x, 2.5, z); scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2), new THREE.MeshBasicMaterial({ color: '#ffd9a0' })); bulb.position.set(x, 5, z); scene.add(bulb);
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#2a2c30', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(40, 5), new THREE.MeshStandardMaterial({ color: '#1c1d20', roughness: 1 }));
  street.rotation.x = -Math.PI / 2; street.position.set(0, 0.01, -3); scene.add(street);
  for (let x = -18; x < 18; x += 3) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.15), new THREE.MeshBasicMaterial({ color: '#c9c1a8' })); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.02, -3); scene.add(d); }
  for (const wall of WALLS) {
    const W = Math.round(wall.w * PX), H = Math.round(wall.h * PX);
    const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const ctx = canvas.getContext('2d');
    drawBase(ctx, wall, W, H);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
    const side = new THREE.MeshStandardMaterial({ color: BASE[wall.kind], roughness: 0.95 });
    const front = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9, emissive: '#000000' });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(wall.w, wall.h, 0.4), [side, side, side, side, front, side]);
    mesh.position.set(wall.x, wall.h / 2, wall.z); mesh.rotation.y = wall.rot; mesh.userData.wallId = wall.id;
    scene.add(mesh);
    meshes.set(wall.id, { mesh, canvas, ctx, texture, wall, front, W, H });
  }
  raycaster = new THREE.Raycaster(); pointer = new THREE.Vector2();
  renderer.domElement.addEventListener('pointerdown', (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects([...meshes.values()].map((m) => m.mesh))[0];
    if (hit) selectWall(hit.object.userData.wallId);
  });
  new ResizeObserver(resize).observe(host);
  resize();
}
function resize() {
  const host = $('scene'), w = host.clientWidth, h = host.clientHeight || w * 0.75;
  renderer.setSize(w, h, false);
  const aspect = w / h, view = aspect < 1 ? 15 : 10.5;
  Object.assign(camera, { left: -view * aspect, right: view * aspect, top: view, bottom: -view });
  camera.updateProjectionMatrix();
  draw();
}
const draw = () => renderer?.render(scene, camera);

async function redrawWall(wallId, progress = null) {
  const m = meshes.get(wallId);
  drawBase(m.ctx, m.wall, m.W, m.H);
  for (const w of state.works.filter((x) => x.wallId === wallId)) {
    const img = await svgImage(w.svg);
    const box = fit(img, slotRect(m.wall, w.format, w.slot, m.W, m.H));
    if (progress != null && w === state.works[state.works.length - 1]) {
      m.ctx.save(); m.ctx.beginPath(); m.ctx.rect(box.x, box.y, box.w * progress, box.h); m.ctx.clip();
      m.ctx.drawImage(img, box.x, box.y, box.w, box.h); m.ctx.restore();
    } else m.ctx.drawImage(img, box.x, box.y, box.w, box.h);
  }
  m.texture.needsUpdate = true;
  draw();
}

// ---------- game state and UI ----------
let state = null, writer = 'Nightshift', selected = null, chosen = null, proposals = [], propSeed = 1, busy = false;

function hud() {
  $('clock').textContent = clock(state.time);
  $('cans').textContent = String(state.cans);
  $('att').value = state.attention; $('att-val').textContent = `${state.attention} %`;
  $('walls').innerHTML = WALLS.map((w) => {
    const n = state.works.filter((x) => x.wallId === w.id).length;
    const lage = w.busy >= 0.7 ? 'belebt' : w.busy >= 0.35 ? 'mittel' : 'ruhig';
    return `<li><button type="button" data-wall="${w.id}" aria-pressed="${w.id === selected}">${esc(w.label)}<small>${w.w} × ${w.h} m · Lage: ${lage} · ${n ? `${n} Arbeit${n > 1 ? 'en' : ''}` : 'leer'}</small></button></li>`;
  }).join('');
  for (const [id, m] of meshes) m.front.emissive.set(id === selected ? '#3a4a10' : '#000000');
  draw();
  Object.assign(selftest, { overflow: document.documentElement.scrollWidth - innerWidth, walls: WALLS.length, works: state.works.length, time: state.time, cans: state.cans, attention: state.attention, over: state.over, selected });
  publish();
}

function selectWall(id) {
  if (!state || state.over || busy) return;
  selected = id; chosen = null; proposals = []; propSeed = 1;
  hud(); action();
}

function action() {
  const el = $('action');
  $('home').hidden = state.over;
  if (state.over) { el.innerHTML = `<p class="hint">${esc(END_TEXT[state.endReason])} Die Fotos der Nacht stehen unten.</p>`; return; }
  if (!selected) { el.innerHTML = '<p class="hint">Wähle eine Wand in der Liste oder tippe sie in der Szene an.</p>'; return; }
  const wall = WALLS.find((w) => w.id === selected), M = MODES[state.mode];
  const fmts = M.formats.map((f) => ({ f, c: canPaint(state, wall.id, f) }));
  el.innerHTML = `<h2>${esc(wall.label)}</h2>
    <div class="formats" role="group" aria-label="Format wählen">${fmts.map(({ f, c }) => `<button type="button" class="btn ghost" data-fmt="${f}" ${c.ok ? '' : 'disabled'} aria-pressed="${chosen === f}">${FORMATS[f].label}<small>${FORMATS[f].minutes} min · ${FORMATS[f].cans} ${FORMATS[f].cans > 1 ? 'Dosen' : 'Dose'} · +${attentionFor(wall, f)} %</small></button>`).join('')}</div>
    ${fmts.filter(({ c }) => !c.ok).map(({ f, c }) => `<p class="reason">${FORMATS[f].label}: ${esc(c.reason)}</p>`).join('')}
    <div id="choice"></div>`;
  if (chosen) choice();
}

function choice() {
  if (!proposals.length) proposals = generateProposals({ text: writer, format: chosen }, loaded, propSeed + state.works.length * 10).filter((p) => !p.error);
  const pick = proposals.find((p) => p.picked) ?? null;
  $('choice').innerHTML = `<h3>${GEN_FORMATS[chosen].label} für „${esc(writer)}“</h3>
    <ul class="props">${proposals.map((p, i) => `<li><button type="button" data-prop="${i}" aria-pressed="${!!p.picked}" aria-label="Vorschlag ${i + 1}: ${esc(p.why.join(', '))}">${p.svg}</button></li>`).join('')}</ul>
    <p class="actions"><button type="button" class="btn" id="paint" ${pick ? '' : 'disabled'}>Malen</button> <button type="button" class="btn ghost" id="other">Andere Vorschläge</button></p>
    <div class="progress" hidden><span></span></div>`;
}

async function doPaint() {
  const p = proposals.find((x) => x.picked);
  if (!p || busy) return;
  busy = true;
  try {
    state = paint(state, selected, chosen, { proposalId: p.id, fontId: p.fontId, paletteId: p.paletteId, svg: p.svg });
    const bar = document.querySelector('.progress'); bar.hidden = false;
    const steps = reduced ? 1 : 24;
    for (let i = 1; i <= steps; i++) {
      bar.firstElementChild.style.width = `${(i / steps) * 100}%`;
      await redrawWall(selected, i / steps);
      if (!reduced) await new Promise((r) => setTimeout(r, 40));
    }
  } catch (e) { selftest.errors.push(e.message); }
  busy = false; chosen = null; proposals = [];
  hud(); action();
  if (state.over) morning();
}

function morning() {
  const s = score(state);
  $('m-reason').textContent = `${END_TEXT[state.endReason]} ${MODES[state.mode].label}, ${clock(MODES[state.mode].start)} bis ${clock(state.time)}.`;
  $('m-score').innerHTML = [['Punkte', s.total], ['Arbeiten', s.works], ['Wände', s.walls], ['Sichtbarkeit', s.visibility], ['Formate', s.variety]].map(([k, v]) => `<li><span class="hint">${k}</span><br><strong>${v}</strong></li>`).join('');
  $('m-photos').innerHTML = state.works.length
    ? state.works.map((w) => { const wall = WALLS.find((x) => x.id === w.wallId); return `<li><div class="wall" style="background:${BASE[wall.kind]}">${w.svg}</div><p>${FORMATS[w.format].label} · ${esc(wall.label)} · ${clock(w.at)}</p></li>`; }).join('')
    : '<li><p>In dieser Nacht ist nichts entstanden.</p></li>';
  $('morning').hidden = false; $('morning').focus();
  const history = store.get('nightshift.game.nights', []);
  history.unshift({ mode: state.mode, writer, score: s, works: state.works.map(({ svg, ...rest }) => rest) });
  store.set('nightshift.game.nights', history.slice(0, 20));
  selftest.over = true; selftest.score = s.total; publish();
}

async function start(mode) {
  const name = $('name').value;
  const tagFont = loaded.get('sedgwick-ave');
  const pre = preflight(name, tagFont);
  for (const f of ['rubik-bubbles', 'bungee', 'sedgwick-ave-display', 'permanent-marker']) if (pre.ok) { const p2 = preflight(name, loaded.get(f)); if (!p2.ok) Object.assign(pre, p2); }
  $('setup-error').hidden = pre.ok; $('setup-error').textContent = pre.errors.join(' ');
  selftest.nameError = pre.ok ? null : pre.errors.join(' ');
  if (!pre.ok) { publish(); return false; }
  writer = pre.text; store.set('nightshift.game.writer', writer);
  state = createNight(mode); selected = null; chosen = null; proposals = [];
  $('mode').value = mode; $('mode-text').textContent = MODES[mode].text;
  $('morning').hidden = true;
  for (const id of meshes.keys()) await redrawWall(id);
  hud(); action();
  return true;
}

// Browser check (?selftest&auto): throw-up, piece and tag on three walls, then go home.
async function autoplay() {
  for (const [wallId, f, i] of [['bauzaun', 'throwup', 0], ['ziegel', 'piece', 1], ['pfeiler', 'tag', 2]]) {
    selectWall(wallId); chosen = f; proposals = []; action();
    proposals[i].picked = true; choice();
    await doPaint();
  }
  selftest.textureSet = [...meshes.values()].filter((m) => m.texture.version > 1).length;
  selftest.photosBefore = document.querySelectorAll('#m-photos li').length;
  document.getElementById('home').click();
  selftest.photos = document.querySelectorAll('#m-photos li svg').length;
}

// ---------- events ----------
$('panel').addEventListener('click', (e) => {
  const w = e.target.closest('[data-wall]'); if (w) { selectWall(w.dataset.wall); return; }
  const f = e.target.closest("[data-fmt]"); if (f && !f.disabled) { chosen = f.dataset.fmt; proposals = []; propSeed = 1; action(); return; }
  const p = e.target.closest('[data-prop]'); if (p) { proposals.forEach((x, i) => { x.picked = i === +p.dataset.prop; }); choice(); return; }
  if (e.target.closest('#other')) { propSeed++; proposals = []; choice(); return; }
  if (e.target.closest('#paint')) { doPaint(); return; }
  if (e.target.closest('#home') && state && !state.over && !busy) { state = endNight(state); hud(); action(); morning(); }
});
$('setup').addEventListener('submit', (e) => { e.preventDefault(); start($('mode').value); });
$('morning').addEventListener('click', (e) => { const b = e.target.closest('[data-again]'); if (b) { start(b.dataset.again); scrollTo(0, 0); } });

try {
  $('mode').innerHTML = Object.entries(MODES).map(([k, m]) => `<option value="${k}">${esc(m.label)}</option>`).join('');
  $('name').value = store.get('nightshift.game.writer', 'Nightshift');
  const q = new URLSearchParams(location.search);
  if (q.get('name')) $('name').value = q.get('name');
  await loadFonts();
  buildScene();
  await start(MODES[q.get('mode')] ? q.get('mode') : 'nacht');
  if (q.has('auto')) await autoplay(); // browser check: play a short night without clicks
  selftest.ready = true;
} catch (e) {
  selftest.errors.push(e.message);
  $('action').innerHTML = `<p class="error">Fehler: ${esc(e.message)}</p>`;
}
publish();
window.__game = { selectWall, choose: (f) => { chosen = f; proposals = []; action(); }, pick: (i) => { proposals.forEach((x, j) => { x.picked = j === i; }); choice(); }, paint: doPaint, get state() { return state; } };
