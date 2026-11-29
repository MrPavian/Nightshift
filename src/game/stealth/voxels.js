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
/**
 * Commuter-style passenger car (fictional livery). Length along x; the car body sits inside a margin of
 * 2 voxels at each end (buffers, coupler, end ladder) and 1 voxel at each side (grab rails), so the model's
 * outer size is slightly larger than the body. Faded stripe, grime streaks under windows, rust along the sill,
 * roof vents, end windows, a fictional number plate (no real operator or numbering).
 */
export function wagon(len = 9, seed = 0) {
  const bx = Math.round(len / V), bz = Math.round(2.8 / V), ny = Math.round(3.9 / V);
  const MX = 2, MZ = 1, nx = bx + 2 * MX, nz = bz + 2 * MZ;
  const body = 0x8d9094, stripe = 0x6e2a26, glass = 0x15191d, frame = 0x2b2e31, roof = 0x5d6062, bogie = 0x1c1d1f, rust = 0x6b4a33, steel = 0x4b4e50;
  const doors = [0.18, 0.82].map((f) => Math.round(f * bx));
  const plateAt = Math.round(bx * 0.06);
  const fill = (X, y, Z) => {
    const x = X - MX, z = Z - MZ, yy = y * V;
    const outX = x < 0 || x >= bx, outZ = z < 0 || z >= bz;
    if (outX && outZ) return null;
    if (outX) { // ends: buffers, coupler, ladder rungs
      const e = x < 0 ? -x : x - bx + 1, zc = Math.abs(z - bz / 2 + 0.5);
      if (yy > 0.8 && yy < 1.05 && Math.abs(zc - bz * 0.3) < 1.5) return e === 2 ? 0x9a9c9e : steel; // buffers
      if (yy > 0.75 && yy < 0.95 && zc < 1.5) return 0x2a2a2a;                                         // coupler
      if (e === 1 && Math.abs(zc - bz * 0.18) < 0.6 && yy > 1.0 && yy < 3.6) return steel;            // ladder rails
      if (e === 1 && zc < bz * 0.18 && yy > 1.0 && yy < 3.6 && y % 3 === 0) return steel;             // ladder rungs
      return null;
    }
    if (outZ) { // sides: vertical grab rails next to doors
      if (doors.some((d) => Math.abs(x - d) === 8) && yy > 1.0 && yy < 2.6) return 0x9fa3a6;
      return null;
    }
    const zEdge = Math.min(z, bz - 1 - z), xEdge = Math.min(x, bx - 1 - x);
    if (yy < 0.9) { // bogies and wheels under the car
      const nearBogie = Math.abs(x - Math.round(bx * 0.15)) < 14 || Math.abs(x - Math.round(bx * 0.85)) < 14;
      if (!nearBogie) return yy > 0.7 && zEdge > 3 ? frame : null;
      if (yy < 0.75 && (zEdge === 2 || zEdge === 3) && ((x % 10) < 6)) return grime(0x2a2a2a, x, y, z, 0.2);
      if (yy > 0.4 && yy < 0.55 && zEdge === 4) return 0x3f3a33; // spring
      return zEdge > 4 && yy > 0.35 ? grime(bogie, x, y, z) : null;
    }
    const top = yy - 0.9, h = 3.9 - 0.9;
    if (top > h - 0.3 && zEdge < (top - (h - 0.3)) / V) return null; // rounded roof edge
    if (zEdge > 1 && xEdge > 1 && y < ny - 1) return null;            // hollow inside
    if (y === ny - 1 || top > h - 0.3) {
      if (xEdge > 3 && xEdge % 22 < 4 && Math.abs(z - bz / 2) < 3 && y === ny - 1) return 0x3a3d40; // roof vents
      if (y === ny - 1 && hash(x, 0, z, seed + 3) < 0.05) return 0x3d3022;                           // dirt on the roof
      return grime(roof, x, y, z, 0.25, seed);
    }
    if (xEdge === 0) { // car ends
      if (top > 1.3 && top < 2.3 && zEdge > 4 && zEdge < bz / 2 - 2) return glass;
      if (top > 0.45 && top < 0.6 && zEdge > 3 && zEdge < 6) return 0xd9c27a; // marker lights (off)
      return grime(body, x, y, z, 0.2, seed);
    }
    // side walls
    if (doors.some((d) => Math.abs(x - d) < 6)) {
      if (doors.some((d) => Math.abs(x - d) === 6 || x === d)) return frame;
      if (top > 1.2 && top < 2.2) return glass;
      return grime(0x7d8084, x, y, z, 0.2, seed);
    }
    if (xEdge > 1 && Math.abs(x - plateAt) < 4 && top > 2.45 && top < 2.65) { // fictional number plate
      if (top > 2.5 && top < 2.6 && (x + y) % 3 !== 0 && Math.abs(x - plateAt) < 3) return 0x1b1b1b;
      return 0xe4e0d2;
    }
    if (top > 1.3 && top < 2.3) return x % 24 === 0 ? frame : glass;        // window band
    if (top > 1.15 && top <= 1.3) return frame;
    if (top > 0.25 && top < 0.45) return grime(stripe, x, y, z, 0.3, seed); // faded stripe
    const col = hash(x, 0, 0, seed + 11);
    if (top <= 1.15 && col < 0.18 && hash(x, y, 0, seed + 5) < 0.8 - top * 0.4) return grime(tint(body, 0.62), x, y, z, 0.2); // grime streaks under windows
    const r = hash(Math.floor(x / 3), Math.floor(y / 2), z, seed + 7);
    if (top < 0.3 && r < 0.45) return grime(rust, x, y, z, 0.35);          // rust along the sill
    if (r > 0.985) return grime(rust, x, y, z, 0.3);                        // scattered rust spots
    return grime(body, x, y, z, 0.16 + (top < 0.6 ? 0.12 : 0), seed);
  };
  return { mesh: meshVoxels(fill, nx, ny, nz, V, [-MX * V, 0, -MZ * V]), size: [bx * V, ny * V, bz * V], paintFace: { y0: 0.95, y1: 3.6, x0: 0.2, x1: len - 0.2 } };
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

// ---------- detailed, animated figures ----------
/**
 * Builds a voxel part from a shape function in metres. box: [x0, x1, y0, y1, z0, z1] (metres, pivot at 0);
 * shape(x, y, z) → colour or null, sampled at voxel centres.
 */
function part(box, S, shape) {
  const [x0, x1, y0, y1, z0, z1] = box;
  const nx = Math.round((x1 - x0) / S), ny = Math.round((y1 - y0) / S), nz = Math.round((z1 - z0) / S);
  return meshVoxels((i, j, k) => shape(x0 + (i + 0.5) * S, y0 + (j + 0.5) * S, z0 + (k + 0.5) * S, i, j, k), nx, ny, nz, S, [x0, y0, z0]);
}
const inEll = (x, y, z, cx, cy, cz, rx, ry, rz) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1;

/**
 * Detailed figure in parts for animation (facing +x, standing on y = 0, ~1.76 m).
 * Returns { torso, legL, legR, armL, armR, pivots } – legs pivot at the hip, arms at the shoulder.
 * kind: 'writer' (hoodie with hood up, backpack, cargo trousers, can in the right hand)
 *       'guard'  (dark security jacket with reflective band, cap with brim, torch in the right hand)
 */
export function figureParts(kind = 'writer') {
  const S = 0.035, W = kind === 'writer';
  const jacket = W ? 0x2d3b30 : 0x1d2532, jacketDark = tint(jacket, 0.75), trousers = W ? 0x2a2c30 : 0x1a1d22, skin = 0xa8775a, skinShade = 0x8a5f46;
  const shoe = W ? 0x3a3a3a : 0x111111, sole = 0xbdb6a8, band = 0xc9d2c2;
  const hipY = 0.88, shoulderY = 1.38, legZ = 0.085, armZ = 0.2;
  const torso = part([-0.16, 0.16, 0.84, 1.78, -0.21, 0.21], S, (x, y, z) => {
    // head
    if (y > 1.44) {
      const head = inEll(x, y, z, 0.01, 1.6, 0, 0.1, 0.13, 0.095);
      if (W) {
        const hood = inEll(x, y, z, -0.015, 1.61, 0, 0.125, 0.155, 0.12) && !(x > 0.06 && y < 1.69 && y > 1.5 && Math.abs(z) < 0.075);
        if (head && x > 0.06 && y < 1.69 && y > 1.5) {
          if (y > 1.6 && y < 1.63 && Math.abs(Math.abs(z) - 0.04) < 0.018 && x > 0.09) return 0x1a1410; // eyes
          if (y < 1.55 && x > 0.09) return 0x2b2622; // scarf over mouth and nose
          return y > 1.63 ? skinShade : skin;
        }
        if (hood) return grime(jacketDark, Math.round(x / S), Math.round(y / S), Math.round(z / S), 0.12);
        return null;
      }
      if (y > 1.71 && inEll(x, y, z, 0.0, 1.71, 0, 0.11, 0.06, 0.1)) return 0x13171d; // cap
      if (y > 1.7 && y < 1.73 && x > 0 && x < 0.17 && Math.abs(z) < 0.08) return 0x13171d; // brim
      if (head) { if (y > 1.6 && y < 1.63 && Math.abs(Math.abs(z) - 0.04) < 0.018 && x > 0.09) return 0x1a1410; return x > 0.06 ? skin : skinShade; }
      return null;
    }
    if (y > 1.4) return Math.abs(x) < 0.05 && Math.abs(z) < 0.05 ? (W ? jacketDark : skinShade) : null; // neck / collar
    // body
    const body = Math.abs(x) <= 0.1 && Math.abs(z) <= 0.17 - Math.max(0, y - 1.32) * 0.6;
    if (body) {
      if (W && x > 0.08 && Math.abs(z) < 0.01 && y < 1.36) return 0x15181b;                 // zip
      if (W && x > 0.08 && y < 1.08 && y > 0.96 && Math.abs(z) < 0.1) return jacketDark;     // front pocket
      if (!W && y > 1.16 && y < 1.2) return band;                                             // reflective band
      if (y < 0.94) return W ? jacketDark : 0x101318;                                         // waistband / belt
      return grime(jacket, Math.round(x / S), Math.round(y / S), Math.round(z / S), 0.1);
    }
    if (W && x < -0.1 && x > -0.24 && Math.abs(z) < 0.14 && y > 1.0 && y < 1.36) { // backpack
      if (Math.abs(z) > 0.125 || y > 1.34) return 0x2a231d;
      return y > 1.17 && y < 1.2 ? 0x1e1915 : 0x3b3027;
    }
    return null;
  });
  const leg = (side) => part([-0.1, 0.18, -hipY, 0.04, -0.08, 0.08], S, (x, y, z) => {
    const yy = y + hipY; // height above ground
    if (yy < 0.1) { if (x > -0.07 && x < (yy < 0.03 ? 0.16 : 0.14) && Math.abs(z) < 0.06) return yy < 0.03 ? sole : shoe; return null; }
    if (Math.abs(x) < 0.065 && Math.abs(z) < 0.065) {
      if (W && yy > 0.42 && yy < 0.58 && side * z > 0.03) return tint(trousers, 0.82); // cargo pocket
      return grime(trousers, Math.round(x / S), Math.round(y / S), Math.round(z / S), 0.1);
    }
    return null;
  });
  const arm = (side) => part([-0.08, 0.14, -0.6, 0.04, -0.06, 0.06], S, (x, y, z) => {
    if (y < -0.5) { // hand
      if (Math.abs(x) < 0.045 && Math.abs(z) < 0.04) return skin;
      if (side > 0 && y < -0.47) {
        if (W && x > 0.0 && x < 0.08 && Math.abs(z) < 0.035 && y > -0.6 && y < -0.47) return 0xb8b8b8; // spray can
        if (!W && x > -0.02 && x < 0.13 && Math.abs(z) < 0.025) return x > 0.11 ? 0xfff3c8 : 0x2a2a2a; // torch
      }
      return null;
    }
    if (Math.abs(x) < 0.05 && Math.abs(z) < 0.048) return y > -0.06 ? tint(jacket, 0.9) : grime(jacket, Math.round(x / S), Math.round(y / S), Math.round(z / S), 0.1);
    return null;
  });
  return {
    torso, legL: leg(-1), legR: leg(1), armL: arm(-1), armR: arm(1),
    pivots: { legL: [0, hipY, -legZ], legR: [0, hipY, legZ], armL: [0, shoulderY, -armZ], armR: [0, shoulderY, armZ] },
  };
}

// ---------- small props (decoration only; walkable cells stay walkable, so props are low and flat) ----------
const prop = (box, S, shape) => part(box, S, shape);
/** Wooden pallet, 1.2 × 0.8 m, 0.15 m high. */
export const pallet = () => prop([-0.6, 0.6, 0, 0.15, -0.4, 0.4], 0.05, (x, y, z) => {
  if (y < 0.05) return Math.abs(z) > 0.3 || Math.abs(z) < 0.05 ? grime(0x6b5034, x * 20, y * 20, z * 20, 0.25) : null;
  if (y < 0.1) return Math.abs(x) > 0.5 || Math.abs(x) < 0.05 ? 0x5a4229 : null;
  return Math.round((z + 0.4) / 0.05) % 3 !== 2 ? grime(0x7a5c3b, x * 20, y * 20, z * 20, 0.3) : null;
});
/** Old tyre lying flat. */
export const tyre = () => prop([-0.35, 0.35, 0, 0.2, -0.35, 0.35], 0.05, (x, y, z) => { const r = Math.hypot(x, z); return r < 0.34 && r > 0.18 ? (y > 0.15 ? 0x1c1c1c : 0x151515) : null; });
/** Black rubbish bag. */
export const bag = (seed = 0) => prop([-0.25, 0.25, 0, 0.45, -0.25, 0.25], 0.05, (x, y, z) => (inEll(x, y, z, 0, 0.2, 0, 0.24, 0.21, 0.22) || (y > 0.36 && Math.hypot(x, z) < 0.05) ? grime(0x18191b, x * 20 + seed, y * 20, z * 20, 0.3) : null));
/** Weed tuft. */
export const weed = (seed = 0) => prop([-0.2, 0.2, 0, 0.35, -0.2, 0.2], 0.04, (x, y, z, i, j, k) => {
  const blade = hash(i, 0, k, seed) < 0.22; if (!blade) return null;
  const hgt = 0.12 + hash(i, 1, k, seed) * 0.22; if (y > hgt) return null;
  return y > hgt - 0.06 && hash(i, 2, k, seed) < 0.3 ? 0x8a7b3a : grime(0x3f5226, i, j, k, 0.35, seed);
});
/** Concrete cable duct segment along x, 1 m long. */
export const duct = () => prop([0, 2, 0, 0.2, -0.2, 0.2], 0.1, (x, y, z) => (y > 0.1 ? (Math.round(x / 0.1) % 10 === 0 ? 0x3b3b3a : grime(0x6a6864, x * 10, y * 10, z * 10, 0.25)) : grime(0x5a5854, x * 10, y * 10, z * 10, 0.2)));
/** Track signal (lights off), about 4 m high. */
export const signal = () => prop([-0.25, 0.25, 0, 4.2, -0.25, 0.25], 0.05, (x, y, z) => {
  if (y < 3.3) return Math.abs(x) < 0.06 && Math.abs(z) < 0.06 ? 0x3a3b3c : (y < 0.15 && Math.abs(x) < 0.2 && Math.abs(z) < 0.2 ? 0x5a5854 : null);
  if (Math.abs(z) < 0.2 && x > -0.12 && x < 0.08) { if (x > 0.03 && Math.abs(z) < 0.07 && (Math.abs(y - 3.55) < 0.06 || Math.abs(y - 3.85) < 0.06)) return Math.abs(y - 3.55) < 0.06 ? 0x3a1210 : 0x123a18; return 0x1c1c1c; }
  return null;
});
/** Scattered ballast stones and litter over a cell (1 m²), seeded. Sparse on purpose: the ground mesh already carries the gravel colour. */
export const debris = (seed = 0, kind = 'schotter') => prop([0, 1, 0, 0.05, 0, 1], 0.05, (x, y, z, i, j, k) => {
  const r = hash(i, j, k, seed);
  if (kind === 'schotter') return r < 0.045 ? grime(r < 0.015 ? 0x6a655e : 0x56524c, i, j, k, 0.3) : null;
  if (r < 0.012) return [0xbdb6a0, 0x8a2a20, 0x3a5a8a][Math.floor(r * 250) % 3]; // paper, can, wrapper
  return r < 0.03 ? 0x4a473f : null;
});
