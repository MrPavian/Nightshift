// Browser check for „Depot Nord“ (mission/index.html): planning page, a full automatic run (?auto: quiet route,
// piece painted on the wagon texture, result with photo), the escape sequence (?flucht&autoflucht) and the phone layout.
import { startServer, chrome } from '../lib/headless.mjs';

const { server, port } = await startServer(process.cwd());
const base = `http://127.0.0.1:${port}/mission/index.html`;
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const fails = [];
const state = (dom) => JSON.parse((dom.match(/data-selftest="([^"]*)"/)?.[1] ?? '{}').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
try {
  const plan = state(await chrome([...GL, '--virtual-time-budget=20000', '--window-size=390,844', '--dump-dom', `${base}?selftest`], { timeout: 180000 }));
  if (!plan.ready || plan.errors?.length || plan.phase !== 'planung') fails.push(`planning: ${JSON.stringify(plan)}`);
  const run = state(await chrome([...GL, '--virtual-time-budget=60000', '--window-size=1280,800', '--dump-dom', `${base}?selftest&auto`], { timeout: 300000 }));
  if (!run.ready || run.errors?.length) fails.push(`run: not ready ${JSON.stringify(run.errors)}`);
  if (!run.paintedTexture) fails.push('run: piece not drawn on the wagon');
  if (run.phase !== 'ende' || !['erfolg', 'entkommen'].includes(run.result)) fails.push(`run: result ${run.phase}/${run.result}`);
  if (!(run.stars >= 1) || run.photos !== 1) fails.push(`run: stars ${run.stars}, photos ${run.photos}`);
  const esc = state(await chrome([...GL, '--virtual-time-budget=90000', '--window-size=1280,800', '--dump-dom', `${base}?selftest&flucht&autoflucht`], { timeout: 300000 }));
  if (esc.errors?.length) fails.push(`escape: errors ${JSON.stringify(esc.errors)}`);
  if (!esc.escape || esc.escape.escaped !== true || esc.result !== 'entkommen') fails.push(`escape: ${JSON.stringify(esc.escape)} ${esc.result}`);
} finally { server.close(); }
console.log(fails.length ? `MISSION-FAIL\n  ${fails.join('\n  ')}` : 'MISSION-PASS planning, quiet run with painted piece and photo, escape sequence');
process.exitCode = fails.length ? 1 : 0;
