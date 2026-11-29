// Game prototype 0.1: night logic (time, paint, attention, wall slots, end reasons, points).
import test from 'node:test';
import assert from 'node:assert/strict';
import { WALLS, FORMATS, MODES, createNight, canPaint, paint, endNight, score, clock, attentionFor, wallSlots, END_TEXT } from '../src/game/night.js';

const wall = (id) => WALLS.find((w) => w.id === id);

test('a night starts with the mode budget and nothing painted', () => {
  const s = createNight('nacht');
  assert.equal(s.time, MODES.nacht.start); assert.equal(s.cans, 20); assert.equal(s.attention, 0); assert.deepEqual(s.works, []);
  assert.equal(clock(s.time), '22:00'); assert.equal(clock(MODES.nacht.end), '05:00');
  assert.throws(() => createNight('tag'), /Unbekannter Modus/);
});

test('walls: unique ids, fictional German labels, fronts face the isometric camera', () => {
  assert.equal(new Set(WALLS.map((w) => w.id)).size, WALLS.length);
  for (const w of WALLS) {
    assert.ok(w.busy >= 0 && w.busy <= 1 && w.w > 0 && w.h > 0, w.id);
    assert.ok(Math.sin(w.rot) >= -1e-9 && Math.cos(w.rot) >= -1e-9, `${w.id}: front faces the camera`);
  }
  assert.ok(WALLS.some((w) => wallSlots(w).pieceOk) && WALLS.some((w) => !wallSlots(w).pieceOk));
});

test('painting costs time, paint and attention, and never mutates the previous state', () => {
  const s0 = createNight('nacht');
  const s1 = paint(s0, 'ziegel', 'throwup', { proposalId: 'p1-1' });
  assert.equal(s0.works.length, 0, 'input unchanged');
  assert.equal(s1.time, s0.time + FORMATS.throwup.minutes);
  assert.equal(s1.cans, s0.cans - FORMATS.throwup.cans);
  assert.equal(s1.attention, attentionFor(wall('ziegel'), 'throwup'));
  assert.deepEqual(s1.works[0], { id: 'w1', wallId: 'ziegel', format: 'throwup', slot: 0, at: s0.time, proposalId: 'p1-1' });
});

test('busy walls draw more attention than quiet ones', () => {
  assert.ok(attentionFor(wall('bauzaun'), 'piece') > attentionFor(wall('pfeiler'), 'piece'));
  for (const f of Object.keys(FORMATS)) assert.ok(attentionFor(wall('pfeiler'), f) > 0);
});

test('wall slots: one main area, a few tags, pieces only on large walls', () => {
  let s = createNight('nacht');
  assert.match(canPaint(s, 'pfeiler', 'piece').reason, /zu klein/);
  s = paint(s, 'ziegel', 'piece');
  assert.match(canPaint(s, 'ziegel', 'throwup').reason, /schon bemalt/);
  for (let i = 0; i < wallSlots(wall('ziegel')).tags; i++) s = paint(s, 'ziegel', 'tag');
  assert.match(canPaint(s, 'ziegel', 'tag').reason, /kein Platz/);
  assert.deepEqual(s.works.filter((w) => w.format === 'tag').map((w) => w.slot), [0, 1, 2]);
  assert.throws(() => paint(s, 'ziegel', 'tag'), /kein Platz/);
});

test('bombing night: short, no pieces, smaller budget', () => {
  const s = createNight('bombing');
  assert.equal(MODES.bombing.end - MODES.bombing.start, 180);
  assert.match(canPaint(s, 'ziegel', 'piece').reason, /gibt es in der Bombing-Nacht nicht/);
  assert.ok(canPaint(s, 'ziegel', 'tag').ok);
});

test('the night ends: by attention, by morning, by paint, or by choice', () => {
  // attention: pieces and throw-ups on the busiest walls
  let s = createNight('nacht');
  for (const [id, f] of [['eckhaus', 'piece'], ['bauzaun', 'piece'], ['rolltor', 'throwup'], ['container', 'throwup']]) if (!s.over && canPaint(s, id, f).ok) s = paint(s, id, f);
  let guard = 0;
  while (!s.over && guard++ < 50) { const w = WALLS.find((x) => canPaint(s, x.id, 'tag').ok); if (!w) break; s = paint(s, w.id, 'tag'); }
  assert.ok(s.over, 'night ended');
  assert.ok(['aufmerksamkeit', 'farbe', 'morgen', 'zeit'].includes(s.endReason), s.endReason);
  assert.ok(s.attention <= 100 && s.cans >= 0 && s.time <= MODES.nacht.end);
  assert.match(canPaint(s, 'pfeiler', 'tag').reason, /vorbei/);
  // morning: quiet tags only until time runs out
  let q = createNight('bombing');
  guard = 0;
  while (!q.over && guard++ < 50) { const w = WALLS.find((x) => canPaint(q, x.id, 'tag').ok); q = paint(q, w.id, 'tag'); }
  assert.ok(q.over && END_TEXT[q.endReason]);
  // by choice
  const h = endNight(createNight('nacht'));
  assert.equal(h.endReason, 'heimweg'); assert.equal(endNight(h), h);
});

test('points count quantity, visibility, spread and variety only', () => {
  let s = createNight('nacht');
  assert.equal(score(s).total, 0);
  s = paint(s, 'pfeiler', 'tag');
  const one = score(s);
  assert.deepEqual([one.works, one.walls, one.variety], [1, 1, 1]);
  const quiet = paint(createNight('nacht'), 'pfeiler', 'throwup'), busy = paint(createNight('nacht'), 'bauzaun', 'throwup');
  assert.ok(score(busy).visibility > score(quiet).visibility, 'busy walls are more visible');
  const mixed = paint(s, 'ziegel', 'throwup');
  assert.ok(score(mixed).total > score(s).total + FORMATS.throwup.points, 'variety and spread add points');
  assert.deepEqual(Object.keys(score(s)).sort(), ['base', 'spread', 'total', 'variety', 'visibility', 'walls', 'works']);
});
