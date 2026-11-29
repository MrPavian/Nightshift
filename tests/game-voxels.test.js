// Voxel models for „Depot Nord“ (docs/GAME_DESIGN_01.md §6): meshing, detailed figures, wagons, props, budgets.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as VX from '../src/game/stealth/voxels.js';

test('meshing emits only outer faces: one voxel 12 triangles, two touching voxels 20', () => {
  assert.equal(VX.meshVoxels(() => 0xffffff, 1, 1, 1, 1).triangles, 12);
  assert.equal(VX.meshVoxels(() => 0xffffff, 2, 1, 1, 1).triangles, 20);
  assert.equal(VX.meshVoxels(() => null, 3, 3, 3, 1).triangles, 0);
  const m = VX.meshVoxels(() => 0x804020, 1, 1, 1, 0.5, [1, 2, 3]);
  const xs = [], ys = []; for (let i = 0; i < m.positions.length; i += 3) { xs.push(m.positions[i]); ys.push(m.positions[i + 1]); }
  assert.deepEqual([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], [1, 1.5, 2, 2.5]);
  assert.ok(m.colors.every((c) => c >= 0 && c <= 1));
});

test('figures: five animated parts with pivots, about 1.75 m tall, writer and guard differ', () => {
  for (const kind of ['writer', 'guard']) {
    const P = VX.figureParts(kind);
    for (const n of ['torso', 'legL', 'legR', 'armL', 'armR']) assert.ok(P[n].triangles > 100, `${kind} ${n}`);
    let top = 0; for (let i = 1; i < P.torso.positions.length; i += 3) top = Math.max(top, P.torso.positions[i]);
    assert.ok(top > 1.65 && top < 1.85, `${kind} height ${top}`);
    assert.ok(P.pivots.legL[1] > 0.8 && P.pivots.armL[1] > 1.3);
    assert.ok(P.pivots.legL[2] < 0 && P.pivots.legR[2] > 0, 'left and right legs');
  }
  assert.notDeepEqual(Array.from(VX.figureParts('writer').torso.colors.slice(0, 30)), Array.from(VX.figureParts('guard').torso.colors.slice(0, 30)));
});

test('wagon: body size as requested, details outside the body, deterministic, within the triangle budget', () => {
  const a = VX.wagon(9, 3), b = VX.wagon(9, 3), c = VX.wagon(9, 4);
  assert.deepEqual(a.size, [9, 3.875, 2.75]);
  assert.deepEqual(Array.from(a.mesh.positions.slice(0, 90)), Array.from(b.mesh.positions.slice(0, 90)));
  assert.notDeepEqual(Array.from(a.mesh.colors), Array.from(c.mesh.colors), 'seed changes grime and rust');
  let minX = Infinity, maxX = -Infinity; for (let i = 0; i < a.mesh.positions.length; i += 3) { minX = Math.min(minX, a.mesh.positions[i]); maxX = Math.max(maxX, a.mesh.positions[i]); }
  assert.ok(minX < 0 && maxX > 9, 'buffers and ladders stick out at the ends');
  assert.ok(a.mesh.triangles < 40000, `${a.mesh.triangles} triangles`);
});

test('props stay low on walkable ground and cheap enough to scatter', () => {
  const budget = { pallet: [VX.pallet(), 0.2, 4000], tyre: [VX.tyre(), 0.25, 2000], bag: [VX.bag(1), 0.5, 1500], weed: [VX.weed(1), 0.4, 2000], duct: [VX.duct(), 0.25, 1000], stones: [VX.debris(1), 0.1, 400], litter: [VX.debris(2, 'brache'), 0.1, 400] };
  for (const [name, [m, maxH, maxTri]] of Object.entries(budget)) {
    let top = 0; for (let i = 1; i < m.positions.length; i += 3) top = Math.max(top, m.positions[i]);
    assert.ok(top <= maxH + 1e-6, `${name} height ${top}`);
    assert.ok(m.triangles > 0 && m.triangles <= maxTri, `${name} ${m.triangles} triangles`);
  }
  assert.ok(VX.signal().triangles < 4000);
});
