// Smoke test for the Academy gallery (academy/index.html) in headless Chrome:
// overview with 26 + 26 cards and the general notes, plus detail views for upper- and lowercase.
import { readFileSync } from 'node:fs';
import { startServer, chrome } from '../lib/headless.mjs';

const data = JSON.parse(readFileSync('data/academy/uppercase-reference.v1.json', 'utf8'));
const lower = JSON.parse(readFileSync('data/academy/lowercase-reference.v1.json', 'utf8'));
const { server, port } = await startServer(process.cwd());
const base = `http://127.0.0.1:${port}/academy/index.html`;
const fails = [];
try {
  const grid = await chrome(['--virtual-time-budget=8000', '--window-size=390,844', '--dump-dom', base]);
  if (!grid.includes('data-ready="true"')) fails.push('overview did not finish rendering');
  const cards = (grid.match(/class="card"/g) ?? []).length;
  if (cards !== 52) fails.push(`overview shows ${cards} cards, expected 52`);
  const klein = grid.split('id="grid-klein"')[1]?.split('</ol>')[0] ?? '';
  if ((klein.match(/class="card"/g) ?? []).length !== 26) fails.push('lowercase grid does not show 26 cards');
  if ((grid.match(/class="fix"/g) ?? []).length !== data.general.length + lower.general.length) fails.push('general notes incomplete');
  for (const c of ['A', 'N', 'Z', 'a', 'l', 'z']) {
    const set = c in data.letters ? data : lower;
    const dom = await chrome(['--virtual-time-budget=8000', '--window-size=1280,900', '--dump-dom', `${base}#${c}`]);
    const issues = dom.split('id="d-issues"')[1]?.split('</ol>')[0] ?? '';
    const n = (issues.match(/<li>/g) ?? []).length;
    if (n !== (set.letters[c].issues.length || 1)) fails.push(`${c}: ${n} corrections shown, expected ${set.letters[c].issues.length}`);
    if (!dom.includes(`>Lernblatt ${c}<`)) fails.push(`${c}: title missing`);
    if (!dom.includes(`src="../${set.letters[c].image}"`)) fails.push(`${c}: sheet image missing`);
    if (set.letters[c].ownerNote && !dom.includes(set.letters[c].ownerNote)) fails.push(`${c}: owner note missing`);
    if (c === 'z' && !/id="next"[^>]*aria-disabled="true"/.test(dom) && !/aria-disabled="true"[^>]*id="next"/.test(dom)) fails.push('z: next should be disabled at the end of the lowercase set');
    if (!dom.includes(`>${set.letters[c].practiceWord}<`)) fails.push(`${c}: practice word missing`);
  }
} finally { server.close(); }
console.log(fails.length ? `ACADEMY-GALLERY-FAIL\n  ${fails.join('\n  ')}` : 'ACADEMY-GALLERY-PASS 52 cards, detail views A/N/Z/a/l/z');
process.exitCode = fails.length ? 1 : 0;
