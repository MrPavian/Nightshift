// Stealth mission „Depot Nord“ (docs/GAME_DESIGN_01.md): grid, light, paths, sight, guards, painting,
// difficulty, quick save, escape sequence, end conditions. All deterministic.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEPOT_NORD as M } from '../src/game/stealth/missions/depot-nord.js';
import { buildGrid, typeAt, lightAt, clearSight, walkable } from '../src/game/stealth/grid.js';
import { findPath } from '../src/game/stealth/path.js';
import { createGame, step, command, canPaint, sees, objectivesStatus, stars, save, restore, phaseOf, paintSeconds, resolveEscape, DIFFICULTY } from '../src/game/stealth/sim.js';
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
  Object.assign(G, { x: 2.5, y: 4.5, facing: 0 });
  assert.equal(sees(s, G, 9.5, 4.5), false, 'same distance in the dark is too far');
  s.writer.hidden = true;
  Object.assign(G, { x: 10.5, y: 10.5, facing: 0 });
  assert.equal(sees(s, G, 14.5, 10.5), false, 'hidden writers are not seen');
  assert.equal(sees(s, G, 14.5, 10.5, undefined, true), true, 'objects (fresh paint) are');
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
  const s = createGame(M, { difficulty: 'normal', seed: 1, loadout: { leiter: true, draft: 'piece' } });
  command(s, M, { type: 'mode', mode: 'gehen' });
  command(s, M, { type: 'moveTo', x: 27.5, y: 28.5 }); run(s, 60, () => !s.writer.path);
  command(s, M, { type: 'mode', mode: 'schleichen' });
  run(s, 300, () => guard(s, 'gleise').wp === 5 && guard(s, 'zaun').x > 38);
  const snap = save(s);
  command(s, M, { type: 'moveTo', x: 30.5, y: 19.5 }); run(s, 60, () => !s.writer.path);
  assert.equal(command(s, M, { type: 'paint', spot: 'p1', format: 'piece' }).ok, true);
  run(s, 60, () => s.spots.p1.done);
  assert.equal(s.spots.p1.done, true);
  // restore: same moves → same state
  const r = restore(M, snap);
  command(r, M, { type: 'moveTo', x: 30.5, y: 19.5 }); run(r, 60, () => !r.writer.path);
  command(r, M, { type: 'paint', spot: 'p1', format: 'piece' });
  run(r, 60, () => r.spots.p1.done);
  assert.deepEqual(save(r).writer, save(s).writer);
  assert.equal(r.t.toFixed(2), s.t.toFixed(2));
  // retreat
  run(s, 120, () => guard(s, 'zaun').x > 38);
  command(s, M, { type: 'mode', mode: 'rennen' });
  command(s, M, { type: 'moveTo', x: 0.5, y: 30.5 }); run(s, 120);
  assert.equal(s.result, 'erfolg');
  assert.ok(stars(s, M) >= 1 && stars(s, M) <= 3);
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
