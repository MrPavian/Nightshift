// Escape sequence (docs/GAME_DESIGN_01.md §4.7): the writer runs forward on a fixed route over wasteland and
// through an alley – never across live tracks. Three lanes; jump low fences, duck under pipes, change lane at debris.
// Stamina and the distance to the pursuer are shown; a mistake costs distance, no lives, no pickups. Deterministic.
import { DT } from './sim.js';

export const ESCAPE = {
  entspannt: { pursuer: 4.9, gap: 14 },
  normal: { pursuer: 5.3, gap: 11 },
  hart: { pursuer: 5.7, gap: 8 },
};
const RUN = { speed: 6.4, jump: 0.6, duck: 0.7, stumble: 0.7, tire: 0.008, hit: 0.12, window: 0.35 };

export const OBSTACLES = {
  zaun: { label: 'niedriger Zaun', action: 'springen' },
  rohr: { label: 'Rohr', action: 'ducken' },
  schutt: { label: 'Schuttberg', action: 'ausweichen' },
};

function rng(seed) { let h = 2166136261; for (const c of String(seed)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function createEscape(mission, difficulty = 'normal', seed = 1) {
  const E = ESCAPE[difficulty] ?? ESCAPE.normal, rand = rng(`${mission.escape.seedBase}|${difficulty}|${seed}`), length = mission.escape.length;
  const obstacles = [];
  for (let at = 28; at < length - 15; at += 13 + rand() * 10 + (difficulty === 'entspannt' ? 6 : 0)) {
    const r = rand(), kind = r < 0.38 ? 'zaun' : r < 0.7 ? 'rohr' : 'schutt';
    if (kind === 'schutt') { const open = Math.floor(rand() * 3); obstacles.push({ id: obstacles.length, at, kind, lanes: [0, 1, 2].filter((l) => l !== open) }); }
    else obstacles.push({ id: obstacles.length, at, kind, lanes: [0, 1, 2] });
  }
  return { difficulty, length, distance: 0, lane: 1, air: 0, duck: 0, stumble: 0, stamina: 1, gap: E.gap, gapStart: E.gap, pursuer: E.pursuer, obstacles, hits: [], cleared: [], over: false, escaped: null, t: 0 };
}

export function escapeCommand(s, action) {
  if (s.over) return;
  if (action === 'links') s.lane = Math.max(0, s.lane - 1);
  else if (action === 'rechts') s.lane = Math.min(2, s.lane + 1);
  else if (action === 'springen' && s.air <= 0 && s.duck <= 0) s.air = RUN.jump;
  else if (action === 'ducken' && s.air <= 0) s.duck = RUN.duck;
}

export const runnerSpeed = (s) => RUN.speed * (0.72 + 0.28 * s.stamina) * (s.stumble > 0 ? 0.45 : 1);

export function escapeStep(s) {
  if (s.over) return s;
  s.t += DT;
  const v = runnerSpeed(s);
  s.distance += v * DT;
  s.gap -= (s.pursuer - v) * DT;
  s.stamina = Math.max(0, s.stamina - RUN.tire * DT);
  s.air = Math.max(0, s.air - DT); s.duck = Math.max(0, s.duck - DT); s.stumble = Math.max(0, s.stumble - DT);
  for (const o of s.obstacles) {
    if (s.hits.includes(o.id) || s.cleared.includes(o.id)) continue;
    if (Math.abs(o.at - s.distance) > RUN.window) { if (o.at < s.distance - RUN.window) s.cleared.push(o.id); continue; }
    const blocked = o.lanes.includes(s.lane) && !((o.kind === 'zaun' && s.air > 0) || (o.kind === 'rohr' && s.duck > 0));
    if (blocked) { s.hits.push(o.id); s.stamina = Math.max(0, s.stamina - RUN.hit); s.stumble = RUN.stumble; }
  }
  if (s.gap <= 0) { s.gap = 0; s.over = true; s.escaped = false; }
  else if (s.distance >= s.length) { s.over = true; s.escaped = true; }
  return s;
}

/** The ideal action for the next obstacle – used by the automatic browser check and by tests. */
export function autopilot(s, { mistakes = 0 } = {}) {
  const next = s.obstacles.find((o) => o.at > s.distance && !s.hits.includes(o.id) && !s.cleared.includes(o.id));
  if (!next || next.at - s.distance > 1.2) return null;
  if (mistakes > 0 && s.hits.length < mistakes) return null; // deliberately run into the first obstacles
  if (next.kind === 'schutt') { const open = [0, 1, 2].find((l) => !next.lanes.includes(l)); return open < s.lane ? 'links' : open > s.lane ? 'rechts' : null; }
  if (next.kind === 'zaun' && s.air <= 0 && next.at - s.distance < 0.9) return 'springen';
  if (next.kind === 'rohr' && s.duck <= 0 && next.at - s.distance < 0.9) return 'ducken';
  return null;
}
