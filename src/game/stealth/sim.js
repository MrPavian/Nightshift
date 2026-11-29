// Stealth mission simulation (docs/GAME_DESIGN_01.md §4). Fixed time step, deterministic for a given seed.
// The state is a plain object (serialisable for quick save); step() advances it in place.
// All values are game rules and start values for balancing, not real-world figures (research/GAME_RESEARCH_TIME_ATMOSPHERE_01.md).
import { buildGrid, cellOf, typeAt, lightAt, clearSight, walkable, CELL } from './grid.js';
import { findPath } from './path.js';

export const SIM_VERSION = 'nightshift-stealth/0.1.0';
export const DT = 0.05; // 20 steps per second

export const DIFFICULTY = {
  entspannt: { label: 'Entspannt', realSeconds: null, paint: 0.75, sight: 0.8, suspicion: 0.6, search: 6, cans: 22, escapeGap: 14, save: 'jederzeit' },
  normal: { label: 'Normal', realSeconds: 900, paint: 1, sight: 1, suspicion: 1, search: 10, cans: 14, escapeGap: 10, save: 'speicherpunkte' },
  hart: { label: 'Hart', realSeconds: 600, paint: 1.25, sight: 1.2, suspicion: 1.5, search: 15, cans: 10, escapeGap: 7, save: 'speicherpunkte' },
};

export const MODES = {
  schleichen: { label: 'Schleichen', speed: 1.3, noise: 0.6, vis: 0.45 },
  gehen: { label: 'Gehen', speed: 2.4, noise: 2.2, vis: 0.75 },
  rennen: { label: 'Rennen', speed: 4.6, noise: 6.5, vis: 1 },
};

export const FORMATS = {
  tag: { label: 'Tag', seconds: 3, cans: 1, noise: 0.8, sizes: ['mittel', 'gross'] },
  throwup: { label: 'Throw-up', seconds: 10, cans: 3, noise: 1.4, sizes: ['mittel', 'gross'] },
  piece: { label: 'Piece', seconds: 35, cans: 7, noise: 2.4, sizes: ['gross'] },
};

const GUARD = { walk: 1.5, chase: 3.9, range: 8, near: 3, half: (40 * Math.PI) / 180, lampRange: 2.5, catch: 0.75, look: 3, react: 1.2,
  beamHalf: (12.5 * Math.PI) / 180, beamRange: 10, beamBoost: 2.5 }; // torch: narrow, long beam that lights what it hits // react: seconds after the alarm before a guard can catch – time to flee

export function createGame(mission, { difficulty = 'normal', seed = 1, loadout = {} } = {}) {
  const D = DIFFICULTY[difficulty];
  if (!D) throw new Error(`Unbekannter Schwierigkeitsgrad: ${difficulty}`);
  const grid = buildGrid(mission);
  const guards = mission.guards.map((g) => ({
    id: g.id, label: g.label, lamp: !!g.lamp, route: g.route, wp: 0, wait: g.route[0].wait ?? 0,
    x: g.route[0].x, y: g.route[0].y, facing: g.sweep?.center ?? 0, state: 'ruhig', suspicion: 0, path: null, target: null,
    lostFor: 0, lookFor: 0, seenSpots: [], repath: 0, sweep: g.sweep ?? null, stationary: g.route.length === 1,
  }));
  return {
    version: SIM_VERSION, missionId: mission.id, difficulty, seed, rng: hashSeed(`${mission.id}|${seed}`), t: 0,
    clock: mission.clock.start, phase: 'mission', result: null, alarms: 0,
    writer: { x: mission.start.x, y: mission.start.y, mode: 'schleichen', path: null, moving: false, painting: null, visible: 0, noise: 0, hidden: false },
    items: { schluessel: false, leiter: !!loadout.leiter }, cans: D.cans, draft: loadout.draft ?? null,
    pickups: mission.items.map((i) => ({ ...i, taken: false })),
    spots: Object.fromEntries(mission.spots.map((s) => [s.id, { format: null, progress: 0, done: false, art: null }])),
    guards, events: [], _grid: grid,
  };
}

/** Grid is rebuilt from the mission when a saved state is restored. */
export function restore(mission, saved) { return { ...structuredClone(saved), _grid: buildGrid(mission) }; }
export function save(state) { const { _grid, ...rest } = state; return structuredClone(rest); }

// ---------- commands ----------
export function command(state, mission, cmd) {
  const W = state.writer, g = state._grid;
  if (state.phase !== 'mission') return { ok: false, reason: 'Die Mission läuft gerade nicht.' };
  if (cmd.type === 'mode') {
    if (cmd.mode === 'rennen' && state.items.leiter) return { ok: false, reason: 'Mit der Leiter kannst du nicht rennen.' };
    W.mode = cmd.mode; return { ok: true };
  }
  if (cmd.type === 'moveTo') {
    stopPainting(state);
    const p = findPath(g, W, cmd, state.items);
    if (!p) return { ok: false, reason: 'Dorthin gibt es keinen Weg.' };
    W.path = p; return { ok: true };
  }
  if (cmd.type === 'step') { // keyboard: one cell in a direction; may enter deadly cells on purpose
    stopPainting(state);
    const nx = Math.floor(W.x) + cmd.dx, ny = Math.floor(W.y) + cmd.dy;
    if (!walkable(g, nx, ny, state.items)) return { ok: false, reason: 'Da geht es nicht weiter.' };
    W.path = [{ x: nx + 0.5, y: ny + 0.5 }]; return { ok: true };
  }
  if (cmd.type === 'paint') return startPainting(state, mission, cmd.spot, cmd.format, cmd.art);
  if (cmd.type === 'stopPaint') { stopPainting(state); return { ok: true }; }
  if (cmd.type === 'flee') {
    const chasers = state.guards.filter((x) => x.state === 'alarm');
    if (!chasers.length) return { ok: false, reason: 'Niemand verfolgt dich.' };
    stopPainting(state);
    state.phase = 'flucht'; state.events.push({ t: state.t, type: 'flucht' });
    return { ok: true };
  }
  return { ok: false, reason: `Unbekannter Befehl: ${cmd.type}` };
}

export function canPaint(state, mission, spotId, format) {
  const spot = mission.spots.find((s) => s.id === spotId), F = FORMATS[format], S = state.spots[spotId], W = state.writer;
  if (!spot || !F) return { ok: false, reason: 'Unbekannte Fläche oder unbekanntes Format.' };
  if (Math.hypot(W.x - (spot.x + 0.5), W.y - (spot.y + 0.5)) > 1.6) return { ok: false, reason: 'Geh näher an die Fläche heran.' };
  if (!F.sizes.includes(spot.size)) return { ok: false, reason: `Für ein ${F.label} ist die Fläche zu klein.` };
  if (S.done) return { ok: false, reason: 'Diese Fläche ist schon bemalt.' };
  if (S.format && S.format !== format) return { ok: false, reason: `Hier ist schon ein ${FORMATS[S.format].label} angefangen.` };
  if (!S.format && state.cans < F.cans) return { ok: false, reason: `Zu wenig Farbe: ${F.cans} Dosen nötig, ${state.cans} übrig.` };
  return { ok: true, reason: null };
}

function startPainting(state, mission, spotId, format, art) {
  const c = canPaint(state, mission, spotId, format);
  if (!c.ok) return c;
  const S = state.spots[spotId];
  if (!S.format) { state.cans -= FORMATS[format].cans; S.format = format; S.art = art ?? null; }
  state.writer.path = null;
  state.writer.painting = { spot: spotId };
  return { ok: true };
}
function stopPainting(state) { state.writer.painting = null; }

export const paintSeconds = (state, format) => FORMATS[format].seconds * DIFFICULTY[state.difficulty].paint * (state.draft === format ? 0.8 : 1);

// ---------- step ----------
export function step(state, mission) {
  if (state.phase !== 'mission') return state;
  const D = DIFFICULTY[state.difficulty], g = state._grid, W = state.writer;
  state.t += DT;
  if (D.realSeconds) state.clock = mission.clock.start + (state.t / D.realSeconds) * (mission.clock.end - mission.clock.start);
  else state.clock = Math.min(mission.clock.end - 1, mission.clock.start + (state.t / 900) * (mission.clock.end - mission.clock.start));

  // writer movement
  W.moving = false; W.noise = 0;
  if (W.path?.length) {
    const M = MODES[W.mode], tgt = W.path[0];
    const dx = tgt.x - W.x, dy = tgt.y - W.y, d = Math.hypot(dx, dy), v = M.speed * DT;
    if (d <= v) { W.x = tgt.x; W.y = tgt.y; W.path.shift(); } else { W.x += (dx / d) * v; W.y += (dy / d) * v; }
    W.moving = true; W.noise = M.noise * (cellOf(g, W.x, W.y).noise ?? 1);
    if (!W.path.length) W.path = null;
  }
  const here = cellOf(g, W.x, W.y);
  if (here.deadly) return end(state, 'gefahr');
  for (const p of state.pickups) if (!p.taken && Math.hypot(W.x - p.x, W.y - p.y) < 0.8) { p.taken = true; state.items[p.id] = true; state.events.push({ t: state.t, type: 'item', id: p.id }); }

  // painting
  if (W.painting) {
    const S = state.spots[W.painting.spot], F = FORMATS[S.format];
    S.progress = Math.min(1, S.progress + DT / paintSeconds(state, S.format));
    W.noise = Math.max(W.noise, F.noise);
    if (S.progress >= 1) { S.done = true; W.painting = null; state.events.push({ t: state.t, type: 'fertig', spot: Object.keys(state.spots).find((k) => state.spots[k] === S) }); }
  }
  W.hidden = here.hide && !W.moving && !W.painting;
  const light = lightAt(g, W.x, W.y);
  W.visible = W.hidden ? 0 : (W.moving ? MODES[W.mode].vis : 0.35) * (0.3 + 0.7 * light) * (W.painting ? 1.3 : 1);

  for (const G of state.guards) guardStep(state, mission, G, D);
  if (state.phase !== 'mission') return state;

  // end conditions
  if (D.realSeconds && state.clock >= mission.clock.end) return end(state, 'morgen');
  if (here.exit && objectivesStatus(state, mission).haupt) return end(state, 'erfolg');
  return state;
}

function guardStep(state, mission, G, D) {
  const g = state._grid, W = state.writer;
  // facing for stationary sweepers
  if (G.stationary && G.sweep && G.state === 'ruhig') G.facing = G.sweep.center + Math.sin((state.t / G.sweep.period) * Math.PI * 2) * G.sweep.amp;

  // perception: sight (view cone, plus the torch beam, which lights the writer fully even in the dark)
  const P = perceive(state, G, W.x, W.y, D);
  const seen = P.seen;
  G.beamOnWriter = P.beam;
  if (seen) {
    const near = Math.hypot(W.x - G.x, W.y - G.y) <= GUARD.near;
    const vis = P.beam ? (W.moving ? MODES[W.mode].vis : 0.35) * (W.painting ? 1.3 : 1) : W.visible;
    G.suspicion = Math.min(1, G.suspicion + vis * (near ? 3 : 0.9) * (P.beam ? GUARD.beamBoost : 1) * D.suspicion * DT * 2);
    if (G.suspicion > 0.02) { G.target = { x: W.x, y: W.y }; }
    G.lostFor = 0;
  } else {
    G.suspicion = Math.max(0, G.suspicion - (G.state === 'alarm' ? 0 : 0.12 * DT));
    if (G.state === 'alarm') G.lostFor += DT;
  }
  // perception: noise
  if (W.noise > 0 && G.state !== 'alarm') {
    let r = W.noise; if (!clearSight(g, G.x, G.y, W.x, W.y)) r *= 0.5;
    if (Math.hypot(W.x - G.x, W.y - G.y) <= r) { G.suspicion = Math.max(G.suspicion, 0.4); G.target = { x: W.x, y: W.y }; }
  }
  // perception: fresh paint in view
  if (G.state === 'ruhig') for (const s of mission.spots) {
    const S = state.spots[s.id];
    const PS = S.progress > 0 && !G.seenSpots.includes(s.id) ? perceive(state, G, s.face.x + 0.5, s.face.y + 0.5, D, true) : null;
    if (PS?.seen) {
      G.seenSpots.push(s.id); G.suspicion = Math.max(G.suspicion, PS.beam ? 0.6 : 0.45); G.target = { x: s.x + 0.5, y: s.y + 0.5 };
      state.events.push({ t: state.t, type: 'farbe-gesehen', guard: G.id, spot: s.id });
    }
  }

  // state transitions
  if (G.suspicion >= 1 && G.state !== 'alarm') { G.state = 'alarm'; G.alarmFor = 0; state.alarms++; G.path = null; G.repath = GUARD.react * 0.5; state.events.push({ t: state.t, type: 'alarm', guard: G.id }); }
  else if (G.state === 'ruhig' && G.suspicion >= 0.35 && G.target) { G.state = 'misstrauisch'; G.path = findPath(g, G, G.target); G.lookFor = GUARD.look; state.events.push({ t: state.t, type: 'misstrauisch', guard: G.id }); }
  if (G.state === 'alarm' && G.lostFor > D.search) { G.state = 'misstrauisch'; G.suspicion = 0.6; G.path = G.target ? findPath(g, G, G.target) : null; G.lookFor = GUARD.look * 2; G.lostFor = 0; }

  // movement
  if (G.state === 'alarm') {
    G.repath -= DT; G.alarmFor = (G.alarmFor ?? 0) + DT;
    if (G.repath <= 0) { G.path = findPath(g, G, seen ? W : (G.target ?? W)); G.repath = 0.5; }
    if (G.alarmFor > GUARD.react * 0.5) move(G, GUARD.chase); // a moment of surprise before the chase
    if (G.alarmFor >= GUARD.react && Math.hypot(W.x - G.x, W.y - G.y) < GUARD.catch) end(state, 'erwischt');
    return;
  }
  if (G.state === 'misstrauisch') {
    if (G.path?.length) { move(G, GUARD.walk * 1.2); return; }
    G.lookFor -= DT; G.facing += DT * 1.6; // look around
    if (G.lookFor <= 0) { G.state = 'ruhig'; G.suspicion = Math.min(G.suspicion, 0.2); G.target = null; G.path = findPath(g, G, G.route[G.wp]); }
    return;
  }
  // calm: follow the route
  if (G.stationary) { if (G.path?.length) move(G, GUARD.walk); return; }
  if (G.path?.length) { move(G, GUARD.walk); return; }
  const wp = G.route[G.wp];
  if (Math.hypot(wp.x - G.x, wp.y - G.y) > 0.3) { G.path = findPath(g, G, wp); if (!G.path) G.wp = (G.wp + 1) % G.route.length; return; }
  G.wait -= DT;
  if (G.wait <= 0) { G.wp = (G.wp + 1) % G.route.length; G.wait = G.route[G.wp].wait ?? 0; G.path = findPath(g, G, G.route[G.wp]); }
}

function move(G, speed) {
  if (!G.path?.length) return;
  const tgt = G.path[0], dx = tgt.x - G.x, dy = tgt.y - G.y, d = Math.hypot(dx, dy), v = speed * DT;
  if (d > 1e-6) G.facing = Math.atan2(dy, dx);
  if (d <= v) { G.x = tgt.x; G.y = tgt.y; G.path.shift(); } else { G.x += (dx / d) * v; G.y += (dy / d) * v; }
}

/** Direction of a guard's torch beam: swings a little while patrolling, sweeps wider while searching. */
export function beamDir(state, G) {
  const ph = (G.id.length * 1.7) % 6.28;
  if (G.state === 'misstrauisch') return G.facing + Math.sin(state.t * 2.2 + ph) * 0.45;
  if (G.state === 'ruhig' && !G.stationary) return G.facing + Math.sin(state.t * 0.9 + ph) * 0.15;
  return G.facing;
}

/**
 * What does guard G perceive at (x, y)? seen: inside the view cone (range grows with light) or inside the torch beam;
 * beam: inside the torch beam, which lights the point fully. Hidden writers are never seen; objects (fresh paint) are.
 */
export function perceive(state, G, x, y, D = DIFFICULTY[state.difficulty], isObject = false) {
  const g = state._grid, dx = x - G.x, dy = y - G.y, d = Math.hypot(dx, dy);
  if (d < 0.5) return { seen: true, beam: false };
  if (!isObject && state.writer.hidden) return { seen: false, beam: false };
  const ang = Math.atan2(dy, dx), off = (dir) => Math.abs(Math.atan2(Math.sin(ang - dir), Math.cos(ang - dir)));
  const inBeam = off(beamDir(state, G)) <= GUARD.beamHalf && d <= GUARD.beamRange * D.sight;
  const light = lightAt(g, x, y);
  const inCone = off(G.facing) <= GUARD.half && d <= GUARD.range * D.sight * (0.45 + 0.75 * light) + (G.lamp ? GUARD.lampRange : 0);
  if (!inBeam && !inCone) return { seen: false, beam: false };
  if (!clearSight(g, G.x, G.y, x, y)) return { seen: false, beam: false };
  return { seen: true, beam: inBeam };
}
/** Does guard G see the point (x, y)? */
export const sees = (state, G, x, y, D, isObject = false) => perceive(state, G, x, y, D, isObject).seen;

/** Cone and beam geometry for display (same numbers as the rule). */
export function viewCone(state, G) {
  const D = DIFFICULTY[state.difficulty];
  return { x: G.x, y: G.y, facing: G.facing, half: GUARD.half, near: GUARD.near, range: GUARD.range * D.sight * 1.2 + (G.lamp ? GUARD.lampRange : 0),
    beam: { dir: beamDir(state, G), half: GUARD.beamHalf, range: GUARD.beamRange * D.sight } };
}

export function objectivesStatus(state, mission) {
  const out = {};
  for (const o of mission.objectives) {
    if (o.type === 'paint') out[o.id] = state.spots[o.spot].done && state.spots[o.spot].format === o.format;
    else if (o.type === 'paint-all') out[o.id] = o.spots.every((s) => state.spots[s].done && state.spots[s].format === o.format);
    else if (o.type === 'no-alarm') out[o.id] = state.alarms === 0;
  }
  return out;
}

function end(state, reason) {
  state.phase = 'ende';
  state.result = reason;
  state.writer.painting = null;
  state.events.push({ t: state.t, type: 'ende', reason });
  return state;
}

/** Called by the escape sequence. */
export function resolveEscape(state, escaped) { return end(state, escaped ? 'entkommen' : 'erwischt'); }

export const RESULT_TEXT = {
  erfolg: 'Geschafft. Du bist raus.',
  entkommen: 'Entkommen. Die Arbeiten bleiben, aber die Nacht war zu laut.',
  erwischt: 'Erwischt. Mission gescheitert.',
  gefahr: 'Das Gleis war befahren. Mission gescheitert – dort hat niemand etwas verloren.',
  morgen: 'Es wird hell. Mission gescheitert.',
};

/** Stars count objectives and staying unseen, never how the work looks. */
export function stars(state, mission) {
  if (!['erfolg', 'entkommen'].includes(state.result)) return 0;
  if (state.result === 'entkommen') return 1;
  const st = objectivesStatus(state, mission);
  return 1 + (st.tags ? 1 : 0) + (st.leise ? 1 : 0);
}

/** Current phase shown to the player (design §3). */
export function phaseOf(state, mission) {
  if (state.phase === 'flucht') return 'Flucht';
  if (state.phase === 'ende') return 'Auswertung';
  const W = state.writer, area = state._grid.areaOf[Math.floor(W.y) * state._grid.w + Math.floor(W.x)];
  if (W.painting) return 'Malen';
  if (objectivesStatus(state, mission).haupt) return 'Rückzug';
  if (area === 'A') return 'Gelände erkunden';
  if (area === 'B') return 'Gelände betreten';
  return 'Abchecken';
}

function hashSeed(s) { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

export { CELL, typeAt };
