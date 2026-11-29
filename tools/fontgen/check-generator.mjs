// Browser check for the font generator (generator/index.html): fonts load with matching hashes, every
// format renders four proposals on a phone without horizontal overflow, unsupported input is reported.
import { startServer, chrome } from '../lib/headless.mjs';

const { server, port } = await startServer(process.cwd());
const base = `http://127.0.0.1:${port}/generator/index.html`;
const fails = [];
const state = (dom) => JSON.parse((dom.match(/data-selftest="([^"]*)"/)?.[1] ?? '{}').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
try {
  for (const format of ['tag', 'throwup', 'piece', 'bombing']) {
    const dom = await chrome(['--virtual-time-budget=10000', '--window-size=390,900', '--dump-dom', `${base}#format=${format}&word=Nightshift&seed=2`]);
    const st = state(dom);
    if (!st.ready || st.errors?.length) fails.push(`${format}: not ready ${JSON.stringify(st.errors)}`);
    if (st.hashMismatch?.length) fails.push(`font hash mismatch: ${st.hashMismatch.join(', ')}`);
    if (st.format !== format || st.proposals !== 4) fails.push(`${format}: ${st.proposals} proposals`);
    if (st.overflow > 0) fails.push(`${format}: horizontal overflow ${st.overflow}px at 390px`);
    if ((dom.match(/<svg [^>]*data-format="/g) ?? []).length !== 4) fails.push(`${format}: 4 artworks expected`);
    if ((dom.match(/data-dl="json"/g) ?? []).length !== 4) fails.push(`${format}: export buttons missing`);
  }
  const bad = state(await chrome(['--virtual-time-budget=10000', '--dump-dom', `${base}#format=piece&word=Caf%C3%A9`]));
  if (bad.proposals !== 0 || !/Nicht unterstützt/.test(bad.error ?? '')) fails.push('unsupported character not reported');
  const long = state(await chrome(['--virtual-time-budget=10000', '--dump-dom', `${base}#format=tag&word=abcdefghijklmnop`]));
  if (long.proposals !== 0 || !/Höchstens/.test(long.error ?? '')) fails.push('too long word not reported');
} finally { server.close(); }
console.log(fails.length ? `FONTGEN-FAIL\n  ${fails.join('\n  ')}` : 'FONTGEN-PASS 4 formats × 4 proposals, fonts verified, input errors reported');
process.exitCode = fails.length ? 1 : 0;
