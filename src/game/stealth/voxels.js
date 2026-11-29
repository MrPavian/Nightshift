// Voxel models for the stealth game (docs/GAME_DESIGN_01.md §6: fine, detailed voxels; dark, realistic look).
// Every model is generated here from code – no external models or textures. Pure: returns plain arrays,
// the scene turns them into Three.js geometry. Units: metres; y is up; models stand on y = 0.

const hash = (x, y, z, s = 0) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1442695041) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const pack = ([r, g, b]) => (Math.max(0, Math.min(255, r | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, b | 0));
/** Darken/lighten a colour by a factor and add grime noise. */
export const tint = (c, f) => { const [r, g, b] = rgb(c); return pack([r * f, g * f, b * f]); };
const grime = (c, x, y, z, amount = 0.18, seed = 0) => tint(c, 1 - amount / 2 + hash(x, y, z, seed) * amount);

/**
 * Meshes a voxel field. fill(x, y, z) returns a colour (0xRRGGBB) or null.
 * Only faces between a filled and an empty cell are emitted. Returns arrays for a BufferGeometry.
 */
export function meshVoxels(fill, nx, ny, nz, size, offset = [0, 0, 0]) {
  const filled = new Int32Array(nx * ny * nz).fill(-1);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const c = fill(x, y, z); if (c != null) filled[(z * ny + y) * nx + x] = c; }
  const at = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? -1 : filled[(z * ny + y) * nx + x]);
  const pos = [], nor = [], col = [];
  const FACES = [
    [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
    [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
    [[0, 0, 1], [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]], [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]],
  ];
  const shade = [0.86, 0.86, 1, 0.55, 0.93, 0.93]; // baked face shading keeps the voxel edges readable in the dark
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const c = at(x, y, z); if (c < 0) continue;
    const [r, g, b] = rgb(c);
    FACES.forEach(([n, q], fi) => {
      if (at(x + n[0], y + n[1], z + n[2]) >= 0) return;
      const v = q.map(([a, bb, cc]) => [(x + a) * size + offset[0], (y + bb) * size + offset[1], (z + cc) * size + offset[2]]);
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...v[i]); nor.push(...n); col.push((r / 255) * shade[fi], (g / 255) * shade[fi], (b / 255) * shade[fi]); }
    });
  }
  return { positions: new Float32Array(pos), normals: new Float32Array(nor), colors: new Float32Array(col), triangles: pos.length / 9 };
}

const V = 0.125; // standard voxel size; small things use V/2

// ---------- models ----------
/** Commuter-style passenger car (fictional livery). Length along x. */
export function wagon(len = 9, seed = 0) {
  const nx = Math.round(len / V), nz = Math.round(2.8 / V), ny = Math.round(3.9 / V);
  const body = 0x8d9094, stripe = 0x6e2a26, glass = 0x15191d, frame = 0x2b2e31, roof = 0x5d6062, bogie = 0x1c1d1f, rust = 0x6b4a33;
  const doors = [0.18, 0.82].map((f) => Math.round(f * nx));
  const fill = (x, y, z) => {
    const yy = y * V, zEdge = Math.min(z, nz - 1 - z), xEdge = Math.min(x, nx - 1 - x);
    if (yy < 0.9) { // bogies and wheels under the car
      const nearBogie = Math.abs(x - Math.round(nx * 0.15)) < 14 || Math.abs(x - Math.round(nx * 0.85)) < 14;
      if (!nearBogie) return yy > 0.7 && zEdge > 3 ? frame : null;
      if (yy < 0.75 && (zEdge === 2 || zEdge === 3) && ((x % 10) < 6)) return grime(0x2a2a2a, x, y, z, 0.2);
      return zEdge > 4 && yy > 0.35 ? grime(bogie, x, y, z) : null;
    }
    const top = yy - 0.9, h = 3.9 - 0.9;
    if (top > h - 0.3 && zEdge < (top - (h - 0.3)) / V) return null; // rounded roof edge
    const inner = zEdge > 0 && xEdge > 0 && y < ny - 1;
    if (inner && zEdge > 1 && xEdge > 1) return null; // hollow inside
    if (y === ny - 1 || top > h - 0.3) { if (xEdge > 3 && xEdge % 22 < 4 && Math.abs(z - nz / 2) < 3 && y === ny - 1) return 0x3a3d40; return grime(roof, x, y, z, 0.25, seed); }
    if (xEdge === 0) return top > 1.3 && top < 2.3 && zEdge > 4 && zEdge < nz / 2 - 2 ? glass : grime(body, x, y, z, 0.2, seed);
    // side walls (z faces)
    if (doors.some((d) => Math.abs(x - d) < 6)) {
      if (doors.some((d) => Math.abs(x - d) === 6 || x === d)) return frame;
      if (top > 1.2 && top < 2.2) return glass;
      return grime(0x7d8084, x, y, z, 0.2, seed);
    }
    if (top > 1.3 && top < 2.3) return x % 24 === 0 ? frame : glass;            // window band
    if (top > 1.15 && top <= 1.3) return frame;
    if (top > 0.25 && top < 0.45) return grime(stripe, x, y, z, 0.25, seed);     // faded stripe
    const r = hash(x, y, z, seed + 7);
    if (top < 0.25 && r < 0.35) return grime(rust, x, y, z, 0.3);               // rust along the sill
    return grime(body, x, y, z, 0.16 + (top < 0.6 ? 0.12 : 0), seed);
  };
  return { mesh: meshVoxels(fill, nx, ny, nz, V), size: [nx * V, ny * V, nz * V], paintFace: { y0: 0.95, y1: 3.6, x0: 0.2, x1: len - 0.2 } };
}

/** Corrugated shipping container. */
export function container(w = 4, d = 2, colour = 0x6b3326, seed = 0) {
  const nx = Math.round(w / V), nz = Math.round(d / V), ny = Math.round(2.6 / V);
  const fill = (x, y, z) => {
    const xEdge = Math.min(x, nx - 1 - x), zEdge = Math.min(z, nz - 1 - z);
    if (xEdge > 0 && zEdge > 0 && y > 0 && y < ny - 1) return null;
    const rib = (x % 4 < 2 && zEdge === 0) || (z % 4 < 2 && xEdge === 0) ? 0.85 : 1;
    if (xEdge === 0 && zEdge === 0) return 0x2c2a28;
    return grime(tint(colour, rib), x, y, z, 0.3, seed);
  };
  return { mesh: meshVoxels(fill, nx, ny, nz, V), size: [nx * V, ny * V, nz * V] };
}

/** Workshop hall: concrete base, brick upper wall, roller door, high windows. */
export function hall(w = 7, d = 10, h = 6.5) {
  const S = 0.25, nx = Math.round(w / S), nz = Math.round(d / S), ny = Math.round(h / S);
  const fill = (x, y, z) => {
    const xEdge = Math.min(x, nx - 1 - x), zEdge = Math.min(z, nz - 1 - z);
    if (xEdge > 0 && zEdge > 0 && y < ny - 1) return null;
    if (y === ny - 1) return grime(0x3b3c3e, x, y, z, 0.2);
    if (x === 0 && Math.abs(z - nz / 2) < 6 && y < 14) return y % 2 ? 0x4c5156 : 0x41454a; // roller door facing west
    if (y > 16 && y < 20 && (xEdge === 0 || zEdge === 0) && (x + z) % 5 !== 0) return 0x16191c; // high windows
    if (y < 4) return grime(0x6d6b66, x, y, z, 0.2);
    return grime((y + (x + z) % 2) % 2 ? 0x5a3a30 : 0x63403a, x, y, z, 0.2);
  };
  return { mesh: meshVoxels(fill, nx, ny, nz, S), size: [w, h, d] };
}

/** Guard hut with a lit window. */
export function hut(w = 2, d = 2) {
  const nx = Math.round(w / V), nz = Math.round(d / V), ny = Math.round(2.7 / V);
  const fill = (x, y, z) => {
    const xEdge = Math.min(x, nx - 1 - x), zEdge = Math.min(z, nz - 1 - z);
    if (y >= ny - 2) return grime(0x2f3134, x, y, z);
    if (xEdge > 0 && zEdge > 0) return null;
    if (y > 9 && y < 16 && xEdge > 2 && zEdge === 0 && z === nz - 1) return 0xffc979; // lit window (south)
    if (x === 0 && zEdge > 4 && zEdge < 9 && y < 16) return 0x3b2f27; // door
    return grime(0x7a7f73, x, y, z, 0.2);
  };
  return { mesh: meshVoxels(fill, nx, ny, nz, V), size: [w, 2.7, d] };
}

/** Floodlight mast or street lamp. Head at the top. */
export function mast(height = 9, flood = true) {
  const S = V / 2, nx = flood ? 14 : 8, nz = nx, ny = Math.round(height / S);
  const c = nx / 2;
  const fill = (x, y, z) => {
    const pole = Math.abs(x - c) <= 1 && Math.abs(z - c) <= 1;
    if (y < ny - 8) return pole ? grime(0x3a3b3c, x, y, z, 0.15) : null;
    if (flood) { if (y < ny - 3 && pole) return 0x3a3b3c; return y >= ny - 3 && Math.abs(z - c) <= 2 ? (y === ny - 3 ? 0xfff1c0 : 0x2b2b2b) : null; }
    return y >= ny - 3 && Math.abs(x - c) <= 3 && Math.abs(z - c) <= 2 ? (y === ny - 3 ? 0xffe0a0 : 0x2b2b2b) : pole ? 0x3a3b3c : null;
  };
  return { mesh: meshVoxels(fill, nx, ny, nz, S, [-nx * S / 2, 0, -nz * S / 2]), size: [nx * S, height, nz * S] };
}

/** People. kind: 'writer' (hoodie, backpack, can) or 'guard' (jacket, cap, torch). Facing +x. */
export function figure(kind = 'writer') {
  const S = V / 2, nx = 8, nz = 10, ny = 28; // ~1.75 m
  const writer = kind === 'writer';
  const jacket = writer ? 0x2c3a2e : 0x1f2733, trousers = writer ? 0x24272b : 0x1b1e23, skin = 0xb98c6e, cap = writer ? 0x1d2a20 : 0x14181e, bag = 0x3a2f26;
  const fill = (x, y, z) => {
    const cz = z - nz / 2 + 0.5, cx = x - nx / 2 + 0.5;
    if (y < 2) return Math.abs(cz) > 1 && Math.abs(cz) < 4 && Math.abs(cx) < 3 ? 0x121212 : null; // shoes
    if (y < 13) return Math.abs(cz) > 0.5 && Math.abs(cz) < 3.6 && Math.abs(cx) < 2 ? trousers : null; // legs
    if (y < 22) {
      if (Math.abs(cx) < 2.5 && Math.abs(cz) < 3.5) return grime(jacket, x, y, z, 0.15);
      if (Math.abs(cz) >= 3.5 && Math.abs(cz) < 5 && Math.abs(cx) < 1.5 && y > 13) return jacket; // arms
      if (writer && cx <= -2.5 && cx > -4.5 && Math.abs(cz) < 2.5 && y > 14) return bag; // backpack
      if (!writer && cx >= 2.5 && cx < 4 && cz > 3 && y > 15 && y < 18) return 0xd8d8c8; // torch
      return null;
    }
    if (y < 27) return Math.abs(cx) < 2 && Math.abs(cz) < 2 ? (writer && y > 23 && cx < 1 ? cap : skin) : null; // head (hood)
    return Math.abs(cx) < 2.5 && Math.abs(cz) < 2.5 ? cap : null;
  };
  return { mesh: meshVoxels(fill, nx, ny, nz, S, [-nx * S / 2, 0, -nz * S / 2]), size: [nx * S, ny * S, nz * S] };
}

/** Ground tile set: one mesh for the whole map. cellType(x, y) from the grid; 1 cell = 1 m. */
export function ground(grid, typeAt) {
  const S = 0.25, per = 4, nx = grid.w * per, nz = grid.h * per, ny = 2;
  const fill = (x, y, z) => {
    const cx = Math.floor(x / per), cz = Math.floor(z / per), t = typeAt(grid, cx, cz);
    const sx = x % per, sz = z % per;
    if (y === 1) { // raised details: rails and sleepers on tracks
      if (t === 'schotter' || t === 'gefahr' || t === 'waggon') {
        if (sz === 1 || sz === 2) return null;
        if ((z % 8 === 1 || z % 8 === 6) && (t === 'gefahr' || cz % 5 !== 0)) return t === 'gefahr' ? 0x8f8a80 : 0x55504a; // rails (live track polished)
        return null;
      }
      return null;
    }
    if (t === 'schotter' || t === 'waggon') return grime(z % 8 === 0 || z % 8 === 7 ? 0x3b2f27 : 0x4a4744, x, y, z, 0.35);
    if (t === 'gefahr') return grime(z % 8 === 0 || z % 8 === 7 ? 0x3b2f27 : 0x47443f, x, y, z, 0.3);
    if (t === 'ausgang' || cz >= 29) return grime(0x2a2b2d, x, y, z, 0.12); // street asphalt
    if (cz >= 25) return grime(hash(cx, 0, cz) < 0.3 ? 0x3b3a2c : 0x35332e, x, y, z, 0.3); // wasteland
    return grime(0x3d3e3f, x, y, z, 0.25); // yard concrete
  };
  return meshVoxels(fill, nx, ny, nz, S, [0, -S, 0]);
}

/** Fence or wall segment along x for one cell (1 m). kind: zaun | tor | mauer. */
export function fenceCell(kind) {
  const S = V / 2, nx = 16, nz = 2, ny = kind === 'mauer' ? 20 : 32;
  const fill = (x, y, z) => {
    if (kind === 'mauer') return grime((y + (x >> 2)) % 2 ? 0x5a514a : 0x51483f, x, y, z, 0.2);
    const post = x === 0 || x === nx - 1;
    if (post) return kind === 'tor' ? 0x5a5f63 : 0x45484a;
    if (kind === 'tor') return y % 6 === 0 || x % 4 === 0 ? 0x5a5f63 : null;
    return (x + y) % 3 === 0 || (x - y + 99) % 3 === 0 ? (y > ny - 3 ? 0x6a6d6f : 0x4d5052) : null; // wire mesh
  };
  return meshVoxels(fill, nx, ny, nz, S);
}
