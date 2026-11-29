// Stealth mission „Depot Nord“ (docs/GAME_DESIGN_01.md): grid, light, paths, sight, guards, painting,
// difficulty, quick save, escape sequence, end conditions. All deterministic.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEPOT_NORD as M } from '../src/game/stealth/missions/depot-nord.js';
import { buildGrid, typeAt, lightAt, clearSight, walkable } from '../src/game/stealth/grid.js';
import { findPath } from '../src/game/stealth/path.js';
import { createGame, step, command, canPaint, sees, perceive, beamDir, viewCone, objectivesStatus, stars, save, restore, phaseOf, paintSeconds, resolveEscape, DIFFICULTY } from '../src/game/stealth/sim.js';
import { createEscape, escapeStep, escapeCommand, autopilot, OBSTACLES } from '../src/game/stealth/escape.js';

const run = (s, sec, pred = () => false) => { for (let i = 0; i < sec * 20 && s.phase === 'mission' && !pred(); i++) step(s, M); return s; };
const guard = (s, id) => s.guards.find((g) => g.id === id);

test('mission data: valid grid, four areas, all spots, items, guards and the exit are on walkable cells', () => {
  const g = buildGrid(M);
  assert.equal(g.cells.length, 48 * 32);
  assert.deepEqual(M.areas.map((a) => a.id), ['A', 'B', 'C', 'D']);
  for (const p of [M.start, ...M.items, ...M.spots, ...M.guards.flatMap((x) => x.route)]) assert.ok(walkable(g, p.x, p.y), JSON.stringify(p));
  for (const s of M.spots) assert.ok(['waggon', 'wand', 'container'].includes(typeAt(g, s.face.x, s.face.y)), `${s.id} faces a surface`);
  assert.ok(g.cells.includes('ausgang') && g.cells.includes('gefahr'));
  assert.equal(M.objectives.filter((o) => o.main).length, 1);
});

test('light: floodlights are bright, wagons cast shadows, the street outside is dark', () => {
  const g = buildGrid(M);
  assert.ok(lightAt(g, 19.5, 10.5) > 0.8, 'under the floodlight');
  assert.ok(lightAt(g, 19.5, 6) < 0.3, 'behind a wagon row, away from the light');
  assert.ok(lightAt(g, 40, 30) < 0.2, 'street');
  assert.ok(lightAt(g, 30.5, 19.5) < 0.5, 'the main spot lies in half shadow');
  assert.equal(clearSight(g, 19.5, 10.5, 19.5, 15.5), false, 'wagons block sight');
  assert.equal(clearSight(g, 20.5, 23.5, 20.5, 25.5), true, 'fences do not block sight');
});

test('paths: avoid the live track, gate needs the key, low wall needs the ladder', () => {
  const g = buildGrid(M);
  const p = findPath(g, { x: 5.5, y: 4.5 }, { x: 40.5, y: 3.5 });
  assert.ok(p && p.every((q) => typeAt(g, q.x, q.y) !== 'gefahr'));
  assert.equal(findPath(g, { x: 5.5, y: 4.5 }, { x: 5.5, y: 1.5 }), null, 'never a path onto the live track');
  const viaGate = (items) => findPath(g, { x: 9.5, y: 25.5 }, { x: 9.5, y: 23.5 }, items)?.length ?? Infinity;
  assert.ok(viaGate({}) > 10 && viaGate({ schluessel: true }) <= 2, 'the key opens the short way');
  const viaWall = (items) => findPath(g, { x: 27.5, y: 25.5 }, { x: 27.5, y: 23.5 }, items)?.length ?? Infinity;
  assert.ok(viaWall({}) > 10 && viaWall({ leiter: true }) <= 2, 'the ladder opens the wall');
});

test('sight: cone, range, light, line of sight and hiding', () => {
  const s = createGame(M, { difficulty: 'normal' });
  const G = guard(s, 'gleise');
  Object.assign(G, { x: 10.5, y: 10.5, facing: 0 });
  assert.equal(sees(s, G, 14.5, 10.5), true, 'in front');
  assert.equal(sees(s, G, 6.5, 10.5), false, 'behind');
  assert.equal(sees(s, G, 10.5, 15.5), false, 'through a wagon');
  Object.assign(G, { x: 15.5, y: 10.5, facing: 0 });
  assert.equal(sees(s, G, 23.5, 10.5), true, 'far, but in the floodlight');
  Object.assign(G, { x: 2.5, y: 4.5, facing: 0, stationary: true });
  const off = { x: 2.5 + 7 * Math.cos(0.5), y: 4.5 + 7 * Math.sin(0.5) }; // 7 m away, 29° off the torch axis
  assert.equal(sees(s, G, off.x, off.y), false, 'in the dark and outside the torch beam: too far');
  s.writer.hidden = true;
  Object.assign(G, { x: 10.5, y: 10.5, facing: 0, stationary: false });
  assert.equal(sees(s, G, 14.5, 10.5), false, 'hidden writers are not seen');
  assert.equal(sees(s, G, 14.5, 10.5, undefined, true), true, 'objects (fresh paint) are');
});

test('torch beam: narrow and long, lights the writer even in the dark, raises suspicion faster, reveals fresh paint', () => {
  const s = createGame(M, { difficulty: 'normal' });
  const G = guard(s, 'gleise');
  Object.assign(G, { x: 2.5, y: 4.5, facing: 0, stationary: true, state: 'ruhig' });
  assert.equal(beamDir(s, G), 0);
  const p = perceive(s, G, 11.5, 4.5); // 9 m straight ahead in the dark
  assert.deepEqual(p, { seen: true, beam: true });
  assert.equal(perceive(s, G, 14.5, 4.5).seen, false, 'beyond the beam range');
  const c = viewCone(s, G);
  assert.ok(c.beam.range > c.range * 0.7 && c.beam.half < c.half / 2, 'beam is long and narrow');
  // suspicion grows faster in the beam than in the plain cone at the same distance
  const t1 = createGame(M, { difficulty: 'normal' }), t2 = createGame(M, { difficulty: 'normal' });
  for (const [t, ang] of [[t1, 0], [t2, 0.55]]) {
    for (const g of t.guards) Object.assign(g, { x: 45.5, y: 30.5, route: [{ x: 45.5, y: 30.5 }], stationary: true, sweep: null, path: null });
    const g = guard(t, 'gleise'); Object.assign(g, { x: 19.5, y: 10.5, facing: ang });
    Object.assign(t.writer, { x: 23.5, y: 10.5 });
    for (let i = 0; i < 4; i++) step(t, M);
  }
  assert.ok(guard(t1, 'gleise').suspicion > guard(t2, 'gleise').suspicion * 1.5, 'beam > cone');
  // patrolling guards swing the torch, searching guards sweep it wider
  const q = createGame(M, { difficulty: 'normal' }); const g = guard(q, 'gleise');
  const dirs = []; for (let i = 0; i < 80; i++) { q.t = i * 0.1; dirs.push(beamDir(q, g) - g.facing); }
  assert.ok(Math.max(...dirs) > 0.1 && Math.min(...dirs) < -0.1);
  g.state = 'misstrauisch'; const wide = []; for (let i = 0; i < 80; i++) { q.t = i * 0.1; wide.push(beamDir(q, g) - g.facing); }
  assert.ok(Math.max(...wide) > Math.max(...dirs));
});

test('guards patrol, notice noise, become suspicious, raise the alarm and catch after a moment to react', () => {
  const s = createGame(M, { difficulty: 'normal' });
  const start = guard(s, 'gleise').x;
  run(s, 10);
  assert.notEqual(guard(s, 'gleise').x, start, 'patrolling');
  assert.ok(s.guards.every((g) => g.state === 'ruhig'));
  // running loudly right next to the fence guard
  const t = createGame(M, { difficulty: 'normal' });
  Object.assign(t.writer, { x: 20.5, y: 25.5 });
  Object.assign(guard(t, 'zaun'), { x: 20.5, y: 23.5, path: null, wait: 99 });
  command(t, M, { type: 'mode', mode: 'rennen' });
  command(t, M, { type: 'moveTo', x: 24.5, y: 25.5 });
  run(t, 3);
  assert.ok(['misstrauisch', 'alarm'].includes(guard(t, 'zaun').state));
  run(t, 0.5, () => guard(t, 'zaun').state === 'alarm');
  if (guard(t, 'zaun').state === 'alarm') {
    assert.equal(t.alarms, 1);
    assert.equal(t.phase, 'mission', 'a moment to react');
    run(t, 10);
    assert.equal(t.result, 'erwischt');
  }
});

test('fleeing during an alarm switches to the escape sequence; the escape decides the result', () => {
  const s = createGame(M, { difficulty: 'normal' });
  assert.match(command(s, M, { type: 'flee' }).reason, /Niemand verfolgt/);
  const G = guard(s, 'zaun'); G.state = 'alarm'; G.alarmFor = 0;
  assert.equal(command(s, M, { type: 'flee' }).ok, true);
  assert.equal(s.phase, 'flucht');
  step(s, M); assert.equal(s.t, 0, 'the mission waits during the escape');
  resolveEscape(s, true);
  assert.equal(s.result, 'entkommen');
});

test('painting: near the surface, right size, costs cans once, keeps progress when interrupted, draft is faster', () => {
  const s = createGame(M, { difficulty: 'normal', loadout: { draft: 'piece' } });
  assert.match(canPaint(s, M, 'p1', 'piece').reason, /näher/);
  Object.assign(s.writer, { x: 8.5, y: 9.5 });
  assert.match(canPaint(s, M, 't1', 'piece').reason, /zu klein/);
  Object.assign(s.writer, { x: 30.5, y: 19.5 });
  for (const g of s.guards) Object.assign(g, { x: 45.5, y: 30.5, path: null, route: [{ x: 45.5, y: 30.5 }], stationary: true, sweep: null, facing: 0 });
  const cans = s.cans;
  assert.equal(command(s, M, { type: 'paint', spot: 'p1', format: 'piece' }).ok, true);
  assert.equal(s.cans, cans - 7);
  run(s, 5);
  command(s, M, { type: 'stopPaint' });
  const p = s.spots.p1.progress;
  assert.ok(p > 0.1 && p < 1);
  assert.match(canPaint(s, M, 'p1', 'tag').reason, /schon ein Piece/);
  command(s, M, { type: 'paint', spot: 'p1', format: 'piece' });
  assert.equal(s.cans, cans - 7, 'continuing costs nothing extra');
  run(s, 60, () => s.spots.p1.done);
  assert.equal(s.spots.p1.done, true);
  assert.ok(paintSeconds(s, 'piece') < paintSeconds({ ...s, draft: null }, 'piece'));
  assert.equal(objectivesStatus(s, M).haupt, true);
  assert.equal(phaseOf(s, M), 'Rückzug');
});

test('difficulty: time pressure, paint time and suspicion scale; relaxed has no dawn', () => {
  assert.ok(DIFFICULTY.hart.realSeconds < DIFFICULTY.normal.realSeconds);
  assert.equal(DIFFICULTY.entspannt.realSeconds, null);
  const n = createGame(M, { difficulty: 'normal' });
  for (const g of n.guards) Object.assign(g, { x: 45.5, y: 30.5, path: null, route: [{ x: 45.5, y: 30.5 }], stationary: true, sweep: null });
  run(n, 1000);
  assert.equal(n.result, 'morgen');
  const e = createGame(M, { difficulty: 'entspannt' });
  run(e, 1200);
  assert.equal(e.phase, 'mission', 'no dawn on relaxed');
  assert.ok(e.clock < M.clock.end);
});

test('stepping onto the live track ends the mission at once', () => {
  const s = createGame(M, { difficulty: 'entspannt' });
  Object.assign(s.writer, { x: 5.5, y: 3.5 });
  assert.equal(command(s, M, { type: 'step', dx: 0, dy: -1 }).ok, true);
  run(s, 2);
  assert.equal(s.result, 'gefahr');
  assert.equal(stars(s, M), 0);
});

test('the key is picked up in the wasteland and opens the gate', () => {
  const s = createGame(M, { difficulty: 'entspannt' });
  for (const g of s.guards) Object.assign(g, { x: 45.5, y: 30.5, path: null, route: [{ x: 45.5, y: 30.5 }], stationary: true, sweep: null });
  command(s, M, { type: 'mode', mode: 'gehen' });
  command(s, M, { type: 'moveTo', x: 32.5, y: 26.5 });
  run(s, 30, () => s.items.schluessel);
  assert.equal(s.items.schluessel, true);
  assert.equal(command(s, M, { type: 'moveTo', x: 9.5, y: 23.5 }).ok, true);
  assert.ok(s.writer.path.some((p) => typeAt(s._grid, p.x, p.y) === 'tor'), 'the way leads through the gate');
});

test('a quiet, well-timed run succeeds with stars for objectives only; quick save restores the exact state', () => {
  // wait on the street, slip in through the dark gap, paint in rounds and hide in the dark corner while guards pass
  const s = createGame(M, { difficulty: 'normal', seed: 1, loadout: { draft: 'piece' } });
  const go = (t, x, y, mode = 'schleichen') => { command(t, M, { type: 'mode', mode }); command(t, M, { type: 'moveTo', x, y }); run(t, 120, () => !t.writer.path); };
  const danger = (t) => Math.abs(guard(t, 'zaun').x - 30.5) < 11 || (guard(t, 'gleise').y > 19 && Math.abs(guard(t, 'gleise').x - 30.5) < 11);
  go(s, 46.5, 30.5, 'gehen');
  run(s, 400, () => guard(s, 'zaun').x < 24 && guard(s, 'zaun').wp === 0 && guard(s, 'gleise').wp === 5 && guard(s, 'gleise').x < 30);
  go(s, 34.5, 19.5, 'gehen');
  run(s, 0.2); assert.equal(s.writer.hidden, true, 'the dark corner hides');
  const snap = save(s);
  for (let k = 0; k < 20 && !s.spots.p1.done && s.phase === 'mission'; k++) {
    run(s, 200, () => !danger(s));
    go(s, 30.5, 19.5);
    assert.equal(command(s, M, { type: 'paint', spot: 'p1', format: 'piece' }).ok, true);
    run(s, 60, () => s.spots.p1.done || danger(s));
    command(s, M, { type: 'stopPaint' });
    if (!s.spots.p1.done) go(s, 34.5, 19.5);
  }
  assert.equal(s.spots.p1.done, true);
  assert.equal(s.alarms, 0);
  // restore: same moves → same state
  const r = restore(M, snap);
  run(r, 200, () => !danger(r)); go(r, 30.5, 19.5);
  const r0 = restore(M, snap);
  run(r0, 200, () => !danger(r0)); go(r0, 30.5, 19.5);
  assert.deepEqual(save(r).writer, save(r0).writer);
  assert.equal(r.t.toFixed(2), r0.t.toFixed(2));
  // retreat
  go(s, 34.5, 19.5); run(s, 200, () => guard(s, 'zaun').x < 22 && guard(s, 'zaun').wp === 0);
  go(s, 46.5, 30.5, 'gehen'); go(s, 0.5, 30.5, 'gehen'); run(s, 60);
  assert.equal(s.result, 'erfolg');
  assert.equal(stars(s, M), 2, 'main objective and no alarm; the tags are missing');
});

test('escape: deterministic, obstacles need the right action, forgiving on relaxed, strict on hard', () => {
  const a = createEscape(M, 'normal', 1), b = createEscape(M, 'normal', 1);
  assert.deepEqual(a.obstacles, b.obstacles);
  assert.ok(a.obstacles.every((o) => OBSTACLES[o.kind] && o.lanes.length >= 1 && o.lanes.length <= 3));
  assert.ok(a.obstacles.filter((o) => o.kind === 'schutt').every((o) => o.lanes.length === 2), 'debris always leaves one lane open');
  const play = (d, mistakes) => { const s = createEscape(M, d, 1); while (!s.over) { const x = autopilot(s, { mistakes }); if (x) escapeCommand(s, x); escapeStep(s); } return s; };
  for (const d of ['entspannt', 'normal', 'hart']) assert.equal(play(d, 0).escaped, true, `${d}: clean run escapes`);
  assert.equal(play('entspannt', 5).escaped, true);
  assert.equal(play('normal', 2).escaped, true);
  assert.equal(play('normal', 7).escaped, false);
  assert.equal(play('hart', 3).escaped, false);
  const s = createEscape(M, 'normal', 1);
  escapeCommand(s, 'links'); escapeCommand(s, 'links'); assert.equal(s.lane, 0);
  escapeCommand(s, 'springen'); escapeCommand(s, 'ducken'); assert.ok(s.air > 0 && s.duck === 0, 'no ducking mid-air');
});
