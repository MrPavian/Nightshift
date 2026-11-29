// Academy reference gallery: owner-approved draft sheets (uppercase A–Z, lowercase a–z) with documented corrections.
// Routing: #A … #Z and #a … #z show one sheet; #hinweise, #klein or empty shows the overview.
const [upper, lower] = await Promise.all(['uppercase', 'lowercase'].map(async (k) => (await fetch(`../data/academy/${k}-reference.v1.json`)).json()));
const SETS = [
  { key: 'gross', name: 'Großbuchstaben', range: 'A–Z', data: upper },
  { key: 'klein', name: 'Kleinbuchstaben', range: 'a–z', data: lower },
];
const setOf = (c) => SETS.find((s) => c in s.data.letters);
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const panelName = (p) => (p === 0 ? 'Kopfzeile' : `Feld ${p}`);
const issueItem = (i, panels) => `<li><span class="kind">${esc(i.kind)}</span><strong>${esc(panels)}:</strong> ${esc(i.issue)}<span class="fix">${esc(i.correction)}</span></li>`;
const count = (n, partial) => (partial && n === 0 ? 'noch nicht geprüft' : n === 1 ? '1 Korrektur' : `${n} Korrekturen`);

for (const S of SETS) {
  const partial = S.key === 'klein';
  $(`grid-${S.key}`).innerHTML = Object.entries(S.data.letters).map(([c, L]) => `<li><a class="card" href="#${c}"><img src="../${L.thumb}" alt="Lernblatt ${c}, Vorschau" width="480" height="320" loading="lazy"><span><b>${c}</b><small>${count(L.issues.length, partial)}</small></span></a></li>`).join('');
}
$('general').innerHTML = upper.general.map((g) => issueItem(g, g.panels.map(panelName).join(', '))).join('');
$('general-klein').innerHTML = lower.general.map((g) => issueItem(g, g.panels.map(panelName).join(', '))).join('');

function show() {
  const c = decodeURIComponent(location.hash.slice(1));
  const S = setOf(c), L = S?.data.letters[c];
  $('grid-view').hidden = !!L; $('detail-view').hidden = !L;
  if (!L) {
    document.title = 'Letter Construction Academy (Entwurf)';
    if (c === 'hinweise' || c === 'klein' || c === 'gross') $(c).scrollIntoView();
    return;
  }
  const keys = Object.keys(S.data.letters), i = keys.indexOf(c);
  document.title = `Lernblatt ${c} (Entwurf) – Academy`;
  $('d-title').textContent = `Lernblatt ${c}`;
  $('d-set').textContent = `${S.name} ${S.range}`;
  $('d-img').src = `../${L.image}`; $('d-img').alt = `Lernblatt ${c} mit neun Feldern (Entwurf, Texte ungeprüft)`;
  $('d-full').href = `../${L.image}`;
  const none = S.key === 'klein'
    ? '<li>Noch keine blattspezifischen Hinweise erfasst. Das Blatt ist noch nicht vollständig geprüft.</li>'
    : '<li>Keine blattspezifischen Korrekturen gefunden.</li>';
  $('d-issues').innerHTML = L.issues.length ? L.issues.map((x) => issueItem(x, panelName(x.panel))).join('') : none;
  $('d-owner').hidden = !L.ownerNote; $('d-owner').textContent = L.ownerNote ?? '';
  $('d-general-klein').hidden = S.key !== 'klein';
  $('d-word').textContent = L.practiceWord;
  $('back').href = `#${S.key}`; $('back').textContent = `Alle ${S.name}`;
  for (const [id, j] of [['prev', i - 1], ['next', i + 1]]) {
    const ok = j >= 0 && j < keys.length, a = $(id);
    a.href = ok ? `#${keys[j]}` : '#'; a.setAttribute('aria-disabled', String(!ok));
    a.textContent = `${id === 'prev' ? 'Vorheriger' : 'Nächster'}${ok ? `: ${keys[j]}` : ''}`;
  }
  $('d-title').setAttribute('tabindex', '-1'); $('d-title').focus({ preventScroll: false });
}
document.addEventListener('keydown', (e) => {
  if ($('detail-view').hidden || e.target.closest('input,textarea')) return;
  const c = location.hash.slice(1), S = setOf(c);
  if (!S) return;
  const keys = Object.keys(S.data.letters), i = keys.indexOf(c);
  if (e.key === 'ArrowLeft' && i > 0) location.hash = keys[i - 1];
  if (e.key === 'ArrowRight' && i < keys.length - 1) location.hash = keys[i + 1];
  if (e.key === 'Escape') location.hash = S.key;
});
addEventListener('hashchange', show);
show();
document.documentElement.dataset.ready = 'true';
