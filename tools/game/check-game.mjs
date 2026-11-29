// Browser check for the game prototype (spiel/index.html): scene and fonts load, a short night is played
// automatically (?selftest&auto), works land on wall textures, the morning shows the photos; no overflow on a phone.
import { startServer, chrome } from '../lib/headless.mjs';

const { server, port } = await startServer(process.cwd());
const base = `http://127.0.0.1:${port}/spiel/index.html`;
const fails = [];
const state = (dom) => JSON.parse((dom.match(/data-selftest="([^"]*)"/)?.[1] ?? '{}').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
try {
  const st = state(await chrome(['--virtual-time-budget=30000', '--window-size=1280,900', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--dump-dom', `${base}?selftest&auto&name=Ruhr`], { timeout: 180000 }));
  if (!st.ready || st.errors?.length) fails.push(`not ready or errors ${JSON.stringify(st.errors)}`);
  if (st.walls !== 6) fails.push(`${st.walls} walls`);
  if (st.works !== 3) fails.push(`${st.works} works painted, expected 3`);
  if (!(st.textureSet >= 3)) fails.push(`wall textures updated: ${st.textureSet}`);
  if (!st.over || st.photos !== 3) fails.push(`morning: over=${st.over}, photos=${st.photos}`);
  if (!(st.attention > 0 && st.cans === 20 - 3 - 7 - 1)) fails.push(`budget: cans=${st.cans}, attention=${st.attention}`);
  const phone = state(await chrome(['--virtual-time-budget=20000', '--window-size=390,844', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--dump-dom', `${base}?selftest&mode=bombing`], { timeout: 180000 }));
  if (!phone.ready || phone.errors?.length) fails.push(`phone: not ready ${JSON.stringify(phone.errors)}`);
  if (phone.overflow > 0) fails.push(`phone: horizontal overflow ${phone.overflow}px`);
  const bad = state(await chrome(['--virtual-time-budget=20000', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--dump-dom', `${base}?selftest&name=Caf%C3%A9`], { timeout: 180000 }));
  if (bad.nameError == null || !/Nicht unterstützt/.test(bad.nameError)) fails.push('unsupported writer name not reported');
} finally { server.close(); }
console.log(fails.length ? `GAME-FAIL\n  ${fails.join('\n  ')}` : 'GAME-PASS night played (throw-up, piece, tag), textures and photos, phone layout, name check');
process.exitCode = fails.length ? 1 : 0;
