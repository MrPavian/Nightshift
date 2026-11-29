// Game prototype 0.1: one night at a fictional street corner (docs/GAME_PROTOTYPE_PLAN_01.md).
// Pure, deterministic state logic: time, paint, attention, wall slots, photos and points. No DOM, no rendering.
// Attention is an abstract game mechanic, not a model of real-world risk or a how-to.

export const GAME_VERSION = 'nightshift-game/0.1.0';

/** Formats painted in the game. Bombing is a mode (a kind of night), not a format. */
export const FORMATS = {
  tag: { label: 'Tag', minutes: 10, cans: 1, attention: 5, points: 1 },
  throwup: { label: 'Throw-up', minutes: 35, cans: 3, attention: 12, points: 3 },
  piece: { label: 'Piece', minutes: 120, cans: 7, attention: 24, points: 8 },
};

export const MODES = {
  nacht: { label: 'Normale Nacht', start: 22 * 60, end: 29 * 60, cans: 20, formats: ['tag', 'throwup', 'piece'], text: 'Von 22 bis 5 Uhr. Alle Formate, 20 Dosen.' },
  bombing: { label: 'Bombing-Nacht', start: 24 * 60, end: 27 * 60, cans: 14, formats: ['tag', 'throwup'], text: 'Drei Stunden, nur Tags und Throw-ups. Möglichst viele Wände.' },
};

// Fictional street corner. x/z/rot place the wall in the scene (fronts face the isometric camera); w/h in metres; busy 0 (quiet) … 1 (busy corner).
export const WALLS = [
  { id: 'ziegel', label: 'Ziegelwand an der Seitenstraße', kind: 'ziegel', w: 9, h: 4, x: -6.5, z: -8, rot: 0, busy: 0.2 },
  { id: 'rolltor', label: 'Rolltor der Werkstatt', kind: 'rolltor', w: 5, h: 3.2, x: 2, z: -8, rot: 0, busy: 0.5 },
  { id: 'eckhaus', label: 'Giebel am Eckhaus', kind: 'putz', w: 7, h: 6, x: 9, z: -8, rot: 0, busy: 0.75 },
  { id: 'pfeiler', label: 'Brückenpfeiler', kind: 'beton', w: 3, h: 5, x: -12, z: 1, rot: Math.PI / 2, busy: 0.1 },
  { id: 'container', label: 'Container am Bauplatz', kind: 'container', w: 6, h: 2.6, x: -4, z: 3, rot: 0, busy: 0.35 },
  { id: 'bauzaun', label: 'Bauzaun an der Hauptstraße', kind: 'holz', w: 8, h: 2.4, x: 6, z: 3, rot: 0, busy: 0.9 },
]

/** Slots per wall: one main area (throw-up or piece) and tags around it. Pieces need a wall at least 6 m wide. */
export const wallSlots = (wall) => ({ main: 1, tags: wall.w >= 6 ? 3 : 2, pieceOk: wall.w >= 6 && wall.h >= 2.4 });

export function createNight(mode = 'nacht') {
  const M = MODES[mode];
  if (!M) throw new Error(`Unbekannter Modus: ${mode}`);
  return { version: GAME_VERSION, mode, time: M.start, cans: M.cans, attention: 0, works: [], over: false, endReason: null };
}

export const attentionFor = (wall, format) => Math.round(FORMATS[format].attention * (0.5 + wall.busy));

export function clock(minutes) {
  const h = Math.floor(minutes / 60) % 24, m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Can this format be painted on this wall now? Returns {ok, reason} with a German reason. */
export function canPaint(state, wallId, format) {
  const M = MODES[state.mode], F = FORMATS[format], wall = WALLS.find((w) => w.id === wallId);
  if (state.over) return { ok: false, reason: 'Die Nacht ist vorbei.' };
  if (!wall) return { ok: false, reason: 'Unbekannte Wand.' };
  if (!F || !M.formats.includes(format)) return { ok: false, reason: `${F?.label ?? format} gibt es in der ${M.label} nicht.` };
  const slots = wallSlots(wall), here = state.works.filter((w) => w.wallId === wallId);
  if (format === 'piece' && !slots.pieceOk) return { ok: false, reason: 'Für ein Piece ist die Wand zu klein.' };
  if (format === 'tag' && here.filter((w) => w.format === 'tag').length >= slots.tags) return { ok: false, reason: 'Hier ist kein Platz mehr für Tags.' };
  if (format !== 'tag' && here.some((w) => w.format !== 'tag')) return { ok: false, reason: 'Die große Fläche ist schon bemalt.' };
  if (state.cans < F.cans) return { ok: false, reason: `Zu wenig Farbe: ${F.cans} Dosen nötig, ${state.cans} übrig.` };
  if (state.time + F.minutes > M.end) return { ok: false, reason: `Zu wenig Zeit: dauert ${F.minutes} Minuten.` };
  return { ok: true, reason: null };
}

/** Paints a work. Returns a new state; the input state is not changed. art: {proposalId, fontId, paletteId, seed}. */
export function paint(state, wallId, format, art = {}) {
  const check = canPaint(state, wallId, format);
  if (!check.ok) throw new Error(check.reason);
  const wall = WALLS.find((w) => w.id === wallId), F = FORMATS[format], M = MODES[state.mode];
  const here = state.works.filter((w) => w.wallId === wallId && w.format === format);
  const work = { id: `w${state.works.length + 1}`, wallId, format, slot: format === 'tag' ? here.length : 0, at: state.time, ...art };
  const next = { ...state, time: state.time + F.minutes, cans: state.cans - F.cans, attention: Math.min(100, state.attention + attentionFor(wall, format)), works: [...state.works, work] };
  return settle(next, M);
}

function settle(s, M) {
  if (s.attention >= 100) return { ...s, over: true, endReason: 'aufmerksamkeit' };
  if (s.time >= M.end) return { ...s, over: true, endReason: 'morgen' };
  const any = WALLS.some((w) => M.formats.some((f) => canPaint(s, w.id, f).ok));
  if (!any) return { ...s, over: true, endReason: s.cans < Math.min(...M.formats.map((f) => FORMATS[f].cans)) ? 'farbe' : 'zeit' };
  return s;
}

/** Ends the night early by the player's choice. */
export const endNight = (state) => (state.over ? state : { ...state, over: true, endReason: 'heimweg' });

export const END_TEXT = {
  morgen: 'Es wird hell. Die Nacht ist vorbei.',
  aufmerksamkeit: 'Zu viel Aufmerksamkeit. Du brichst die Nacht ab.',
  farbe: 'Die Farbe ist alle.',
  zeit: 'Für keine weitere Arbeit reicht die Zeit.',
  heimweg: 'Du gehst nach Hause.',
};

/**
 * Points count quantity, variety and visibility – never style or quality.
 */
export function score(state) {
  const base = state.works.reduce((a, w) => a + FORMATS[w.format].points, 0);
  const visibility = Math.round(state.works.reduce((a, w) => a + FORMATS[w.format].points * WALLS.find((x) => x.id === w.wallId).busy, 0));
  const walls = new Set(state.works.map((w) => w.wallId)).size;
  const variety = new Set(state.works.map((w) => w.format)).size;
  const spread = state.mode === 'bombing' ? walls * 2 : walls;
  return { total: base + visibility + spread + (variety > 1 ? variety * 2 : 0), base, visibility, walls, variety, spread, works: state.works.length };
}
