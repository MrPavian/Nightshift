// Grid map for stealth missions (docs/GAME_DESIGN_01.md §6). Built from rectangles in mission data.
// Cell types are game rules only. Pure; no DOM.

export const CELL = {
  frei: { walk: true, sight: true },
  schotter: { walk: true, sight: true, noise: 1.3 }, // track bed: louder to walk on
  wand: { walk: false, sight: false },             // building, wall
  waggon: { walk: false, sight: false },           // parked wagon
  container: { walk: false, sight: false },
  zaun: { walk: false, sight: true },              // fence: blocks movement, not sight
  tor: { walk: false, sight: true, needs: 'schluessel' }, // gate: passable with the key of this level
  mauer: { walk: false, sight: false, needs: 'leiter' },  // low wall: passable with the ladder
  versteck: { walk: true, sight: true, hide: true },      // hiding spot: invisible while still
  gefahr: { walk: true, sight: true, deadly: true },      // live track: deadly, never part of a path
  ausgang: { walk: true, sight: true, exit: true },
};

export function buildGrid(mission) {
  const { w, h } = mission.size;
  const cells = new Array(w * h).fill('frei');
  for (const r of mission.rects) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (x >= 0 && y >= 0 && x < w && y < h) cells[y * w + x] = r.type;
  for (const c of mission.cells ?? []) cells[c.y * w + c.x] = c.type;
  for (const t of cells) if (!CELL[t]) throw new Error(`Unbekannter Feldtyp: ${t}`);
  const grid = { w, h, cells, light: new Float32Array(w * h), areaOf: new Array(w * h).fill(null) };
  for (const a of mission.areas ?? []) for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) if (x < w && y < h) grid.areaOf[y * w + x] = a.id;
  computeLight(grid, mission.lights ?? [], mission.ambient ?? 0.12);
  return grid;
}

export const inside = (g, x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h;
export const typeAt = (g, x, y) => { x = Math.floor(x); y = Math.floor(y); return inside(g, x, y) ? g.cells[y * g.w + x] : 'wand'; };
export const cellOf = (g, x, y) => CELL[typeAt(g, x, y)];
export const lightAt = (g, x, y) => (inside(g, Math.floor(x), Math.floor(y)) ? g.light[Math.floor(y) * g.w + Math.floor(x)] : 0);

/** Walkable for a writer with the given items (gates need the key, low walls the ladder). */
export function walkable(g, x, y, items = {}) {
  const c = cellOf(g, x, y);
  if (c.walk) return true;
  return !!(c.needs && items[c.needs]);
}

/** Cells along a line (Bresenham), excluding the start, including the end. */
export function line(x0, y0, x1, y1) {
  const out = [];
  let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy, x = x0, y = y0;
  while (!(x === x1 && y === y1)) { const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; } out.push([x, y]); }
  return out;
}

/** Line of sight between two cells; blocked by cells that block sight (the end cell itself does not block). */
export function clearSight(g, x0, y0, x1, y1) {
  const pts = line(Math.floor(x0), Math.floor(y0), Math.floor(x1), Math.floor(y1));
  for (let i = 0; i < pts.length - 1; i++) if (!cellOf(g, pts[i][0], pts[i][1]).sight) return false;
  return true;
}

function computeLight(g, lights, ambient) {
  g.light.fill(ambient);
  for (const L of lights) {
    const r = L.radius, x0 = Math.max(0, Math.floor(L.x - r)), x1 = Math.min(g.w - 1, Math.ceil(L.x + r)), y0 = Math.max(0, Math.floor(L.y - r)), y1 = Math.min(g.h - 1, Math.ceil(L.y + r));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const d = Math.hypot(x + 0.5 - L.x, y + 0.5 - L.y);
      if (d > r) continue;
      if (!clearSight(g, L.x, L.y, x, y)) continue; // shadow behind wagons, walls, containers
      const v = (L.intensity ?? 1) * (1 - (d / r) ** 2);
      g.light[y * g.w + x] = Math.min(1, Math.max(g.light[y * g.w + x], ambient + v));
    }
  }
}
