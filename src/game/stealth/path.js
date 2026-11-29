// A* path finding on the mission grid (8 directions, no corner cutting). Deadly cells are never part of a path.
import { walkable, cellOf, inside } from './grid.js';

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

export function findPath(g, from, to, items = {}, { maxNodes = 6000 } = {}) {
  const sx = Math.floor(from.x), sy = Math.floor(from.y), tx = Math.floor(to.x), ty = Math.floor(to.y);
  const ok = (x, y) => inside(g, x, y) && walkable(g, x, y, items) && !cellOf(g, x, y).deadly;
  if (!ok(tx, ty)) return null;
  if (sx === tx && sy === ty) return [{ x: tx + 0.5, y: ty + 0.5 }];
  const key = (x, y) => y * g.w + x;
  const gScore = new Map([[key(sx, sy), 0]]), came = new Map();
  const open = [{ x: sx, y: sy, f: Math.hypot(tx - sx, ty - sy) }];
  const closed = new Set();
  let n = 0;
  while (open.length && n++ < maxNodes) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f || (open[i].f === open[bi].f && key(open[i].x, open[i].y) < key(open[bi].x, open[bi].y))) bi = i;
    const cur = open.splice(bi, 1)[0], ck = key(cur.x, cur.y);
    if (cur.x === tx && cur.y === ty) {
      const out = []; let k = ck;
      while (k !== key(sx, sy)) { out.push({ x: (k % g.w) + 0.5, y: Math.floor(k / g.w) + 0.5 }); k = came.get(k); }
      return out.reverse();
    }
    if (closed.has(ck)) continue;
    closed.add(ck);
    for (const [dx, dy, cost] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!ok(nx, ny)) continue;
      if (dx && dy && (!ok(cur.x + dx, cur.y) || !ok(cur.x, cur.y + dy))) continue; // no corner cutting
      const nk = key(nx, ny), tentative = gScore.get(ck) + cost * (cellOf(g, nx, ny).noise ?? 1) ** 0.25;
      if (tentative < (gScore.get(nk) ?? Infinity)) { gScore.set(nk, tentative); came.set(nk, ck); open.push({ x: nx, y: ny, f: tentative + Math.hypot(tx - nx, ty - ny) }); }
    }
  }
  return null;
}
