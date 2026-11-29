// Academy lowercase reference sheets a–z (owner hand-over 29.11.2026): files, data and honest status.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const data = JSON.parse(readFileSync('data/academy/lowercase-reference.v1.json', 'utf8'));
const upper = JSON.parse(readFileSync('data/academy/uppercase-reference.v1.json', 'utf8'));
const manifest = JSON.parse(readFileSync('assets/design/reference/academy-lowercase/manifest.json', 'utf8'));
const LETTERS = [...'abcdefghijklmnopqrstuvwxyz'];

test('all 26 lowercase sheets exist, unchanged against the manifest, with thumbnail and practice word', () => {
  assert.deepEqual(Object.keys(data.letters), LETTERS);
  assert.deepEqual(Object.keys(manifest).sort(), LETTERS);
  for (const c of LETTERS) {
    const L = data.letters[c];
    assert.ok(existsSync(L.image) && existsSync(L.thumb), `${c} files`);
    assert.equal(createHash('sha256').update(readFileSync(L.image)).digest('hex'), manifest[c].receivedWebpSha256, `${c} unchanged`);
    assert.deepEqual(manifest[c].size, [1536, 1024], c);
    assert.match(L.practiceWord, /^[a-zäöüß]+$/, c);
    assert.ok(L.practiceWord.includes(c) || c === 'd' || c === 'e', `${c}: practice word ${L.practiceWord}`);
  }
});

test('every note names a panel, a known kind, the problem and the fix', () => {
  for (const i of [...data.general.map((g) => ({ ...g, panel: g.panels[0] })), ...LETTERS.flatMap((c) => data.letters[c].issues)]) {
    assert.ok(Number.isInteger(i.panel) && i.panel >= 0 && i.panel <= 9, JSON.stringify(i));
    assert.ok(upper.kinds.includes(i.kind), i.kind);
    assert.ok(i.issue && i.correction);
  }
});

test('status stays honest: draft, first AI look only, owner decision on the l recorded', () => {
  assert.equal(data.status, 'Entwurf');
  assert.match(data.review.by, /KI/);
  assert.match(data.review.method, /keine vollständige Prüfung/);
  assert.match(data.review.method, /Keine Prüfung durch Menschen/);
  assert.match(data.letters.l.ownerNote, /gewollt/);
  assert.equal(data.letters.l.issues.length, 0, 'the l form is an owner decision, not an error');
});
