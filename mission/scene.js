// Three.js world for the stealth mission: voxel models, dark realistic lighting, haze, bloom, light shafts,
// guard view cones and markers. Reads the simulation state; never changes it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as VX from '../src/game/stealth/voxels.js';
import { typeAt } from '../src/game/stealth/grid.js';
import { viewCone } from '../src/game/stealth/sim.js';

const geo = (m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3)); g.setAttribute('color', new THREE.BufferAttribute(m.colors, 3)); return g; };
const vmat = (opts = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.05, ...opts });
// grid (x, y) → world (x, 0, z): 1 cell = 1 m
const W = (x, y, h = 0) => new THREE.Vector3(x, h, y);

export function createWorld(host, mission, state, { quality = 'hoch' } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(quality === 'hoch' ? 2 : 1, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#06080c');
  scene.fog = new THREE.FogExp2('#0a0f16', 0.018);

  // camera: isometric, rotatable in 90° steps
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 400);
  const view = { rot: 0, zoom: 1, target: new THREE.Vector3(state.writer.x, 0, state.writer.y), follow: true };

  // light: cold moon, dim sky, warm sodium floodlights with hard shadows
  scene.add(new THREE.HemisphereLight('#4a5d80', '#1a140e', 0.7));
  const moon = new THREE.DirectionalLight('#9bb2e2', 0.9);
  moon.position.set(-30, 60, -20); moon.target.position.set(24, 0, 16);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 });
  moon.shadow.bias = -0.0005;
  scene.add(moon, moon.target);

  const shafts = [];
  for (const L of mission.lights) {
    const flood = L.kind === 'flutlicht', height = flood ? 9 : 4.2;
    const m = new THREE.Mesh(geo(VX.mast(height, flood).mesh), vmat());
    m.position.copy(W(L.x, L.y)); m.castShadow = true; scene.add(m);
    const spot = new THREE.SpotLight(flood ? '#ffab52' : '#ffc27a', flood ? 900 : 260, L.radius * 2.6, flood ? 0.95 : 1.15, 0.55, 2);
    spot.position.copy(W(L.x, L.y, height)); spot.target.position.copy(W(L.x, L.y)); spot.castShadow = quality === 'hoch' || flood;
    spot.shadow.mapSize.set(flood ? 1024 : 512, flood ? 1024 : 512); spot.shadow.bias = -0.0008;
    scene.add(spot, spot.target);
    // visible light shaft in the haze
    const cone = new THREE.Mesh(new THREE.ConeGeometry(L.radius * 0.75, height, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#ffb066', transparent: true, opacity: flood ? 0.07 : 0.05, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    cone.position.copy(W(L.x, L.y, height / 2)); scene.add(cone); shafts.push(cone);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(flood ? 0.35 : 0.22, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff0c8' }));
    glow.position.copy(W(L.x, L.y, height - 0.15)); scene.add(glow);
  }

  // ground and static props
  const g = state._grid;
  const groundMesh = new THREE.Mesh(geo(VX.ground(g, typeAt)), vmat({ roughness: 1 }));
  groundMesh.receiveShadow = true; scene.add(groundMesh);
  // wet patches reflect the light
  for (const [x, y, r] of [[18, 22.5, 1.4], [33, 23, 1.1], [7, 27.5, 1.6], [24, 16, 0.9], [37, 12, 1.2]]) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshStandardMaterial({ color: '#0b0d10', roughness: 0.06, metalness: 0.6 }));
    p.rotation.x = -Math.PI / 2; p.position.copy(W(x, y, 0.02)); p.receiveShadow = true; scene.add(p);
  }
  const statics = [];
  const add = (mesh, x, y, opts = {}) => { const m = new THREE.Mesh(geo(mesh), vmat(opts)); m.position.copy(W(x, y)); m.castShadow = true; m.receiveShadow = true; scene.add(m); statics.push(m); return m; };
  // wagons from rects
  let seed = 1;
  const decals = {};
  for (const r of mission.rects.filter((x) => x.type === 'waggon')) {
    const w = VX.wagon(r.w, seed++);
    add(w.mesh, r.x, r.y + r.h / 2 - w.size[2] / 2);
  }
  for (const r of mission.rects.filter((x) => x.type === 'container')) add(VX.container(r.w, r.h, r.x > 30 ? 0x2f4a5a : 0x6b3326, r.x).mesh, r.x, r.y);
  for (const r of mission.rects.filter((x) => x.type === 'wand' && x.w < 48)) {
    if (r.w >= 5) add(VX.hall(r.w, r.h).mesh, r.x, r.y);
    else add(VX.hut(r.w, r.h).mesh, r.x, r.y);
  }
  // fences: instanced per kind
  const fenceKinds = { zaun: [], tor: [], mauer: [] };
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const t = typeAt(g, x, y); if (fenceKinds[t]) fenceKinds[t].push([x, y]); }
  const gates = [];
  for (const [kind, cells] of Object.entries(fenceKinds)) {
    if (!cells.length) continue;
    const inst = new THREE.InstancedMesh(geo(VX.fenceCell(kind)), vmat(), cells.length);
    const m4 = new THREE.Matrix4();
    cells.forEach(([x, y], i) => { m4.makeTranslation(x, 0, y + 0.45); inst.setMatrixAt(i, m4); });
    inst.castShadow = true; inst.receiveShadow = true; scene.add(inst);
    if (kind === 'tor') gates.push(inst);
  }
  // north boundary wall and live-track warning lights
  const wallM = new THREE.Mesh(new THREE.BoxGeometry(48, 2.4, 0.5), new THREE.MeshStandardMaterial({ color: '#26231f', roughness: 1 }));
  wallM.position.set(24, 1.2, 0.3); wallM.receiveShadow = true; scene.add(wallM);
  for (let x = 4; x < 48; x += 11) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3b2f' })); s.position.set(x, 1.6, 0.6); scene.add(s); }

  // paint surfaces: decal planes (high-resolution texture on the voxel face)
  for (const s of mission.spots) {
    const t = typeAt(g, s.face.x, s.face.y);
    const width = s.size === 'gross' ? (t === 'waggon' ? 7.2 : 5.5) : 2.6, height = s.size === 'gross' ? 2.3 : 1.2;
    const dx = s.x - s.face.x, dy = s.y - s.face.y; // normal points from the surface to the writer
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(width * 160), height: Math.round(height * 160) });
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.32, transparent: true, roughness: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    // surface position: the face of the object (rect) that holds the surface cell, on the writer's side
    const rect = mission.rects.filter((r) => s.face.x >= r.x && s.face.x < r.x + r.w && s.face.y >= r.y && s.face.y < r.y + r.h).pop();
    const wagonFace = t === 'waggon';
    const cz = rect.y + rect.h / 2;
    const surfY = dy > 0 ? (wagonFace ? cz + 1.41 : rect.y + rect.h + 0.02) : dy < 0 ? (wagonFace ? cz - 1.41 : rect.y - 0.02) : s.y + 0.5;
    const surfX = dx > 0 ? rect.x + rect.w + 0.02 : dx < 0 ? rect.x - 0.02 : s.x + 0.5;
    const baseY = wagonFace ? 1.05 + height / 2 + 0.05 : 0.3 + height / 2;
    plane.position.copy(W(surfX, surfY, baseY));
    if (dy !== 0) plane.rotation.y = dy > 0 ? 0 : Math.PI; else plane.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
    plane.receiveShadow = true; scene.add(plane);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.45, 24), new THREE.MeshBasicMaterial({ color: s.objective === 'haupt' ? '#d6f34a' : '#9fb4c8', transparent: true, opacity: 0.8, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(W(s.x + 0.5, s.y + 0.5, 0.05)); scene.add(ring);
    decals[s.id] = { canvas, tex, plane, ring, ctx: canvas.getContext('2d'), img: null, progress: -1 };
  }
  // items and exit
  const items = {};
  for (const it of mission.items) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.12), new THREE.MeshStandardMaterial({ color: '#c9b16a', emissive: '#5a4a10', metalness: 0.8, roughness: 0.3 })); m.position.copy(W(it.x, it.y, 0.3)); scene.add(m); items[it.id] = m; }
  const exitM = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), new THREE.MeshBasicMaterial({ color: '#d6f34a', transparent: true, opacity: 0.12, depthWrite: false }));
  exitM.rotation.x = -Math.PI / 2; exitM.position.copy(W(1, 30.5, 0.04)); scene.add(exitM);

  // actors
  const writer = new THREE.Group(); { const m = new THREE.Mesh(geo(VX.figure('writer').mesh), vmat()); m.castShadow = true; writer.add(m); } scene.add(writer);
  const guards = {};
  for (const G of state.guards) {
    const grp = new THREE.Group(); const m = new THREE.Mesh(geo(VX.figure('guard').mesh), vmat()); m.castShadow = true; grp.add(m);
    const torch = new THREE.SpotLight('#dfe8ff', G.lamp ? 120 : 45, 14, 0.42, 0.6, 1.6); torch.position.set(0.15, 1.15, 0); torch.target.position.set(4, 0.2, 0); grp.add(torch, torch.target);
    const coneMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#cfd8e3', transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }));
    const nearMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#cfd8e3', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
    const icon = makeIcon(); icon.position.set(0, 2.3, 0); grp.add(icon);
    scene.add(grp, coneMesh, nearMesh);
    guards[G.id] = { grp, coneMesh, nearMesh, icon, torch };
  }
  const pathLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: '#d6f34a', dashSize: 0.3, gapSize: 0.2, transparent: true, opacity: 0.8 }));
  scene.add(pathLine);

  // post-processing: bloom halos around lamps
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.5, 0.72);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function resize() {
    const w = host.clientWidth, h = host.clientHeight || w * 0.6;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    const aspect = w / h, s = (aspect < 1 ? 9 / aspect : 13) / view.zoom;
    Object.assign(camera, { left: -s * aspect, right: s * aspect, top: s, bottom: -s });
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  const raycaster = new THREE.Raycaster(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function pick(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), camera);
    const hitGuard = Object.entries(guards).find(([, o]) => raycaster.intersectObject(o.grp, true).length);
    const p = new THREE.Vector3(); raycaster.ray.intersectPlane(groundPlane, p);
    return { x: p.x, y: p.z, guard: hitGuard?.[0] ?? null };
  }

  const clock = new THREE.Clock();
  let showCones = true;
  function update(s, { cones = showCones, path = null } = {}) {
    showCones = cones;
    const t = clock.getElapsedTime();
    // camera
    const ang = Math.PI / 4 + view.rot * Math.PI / 2;
    if (view.follow) view.target.lerp(W(s.writer.x, s.writer.y), 0.12);
    camera.position.set(view.target.x + Math.cos(ang) * 40, 34, view.target.z + Math.sin(ang) * 40);
    camera.lookAt(view.target);
    // writer
    writer.position.copy(W(s.writer.x, s.writer.y));
    const wp = s.writer.path?.[0];
    if (wp) writer.rotation.y = -Math.atan2(wp.y - s.writer.y, wp.x - s.writer.x);
    writer.children[0].scale.y = s.writer.mode === 'schleichen' ? 0.82 : 1;
    writer.children[0].position.y = s.writer.moving ? Math.abs(Math.sin(t * (s.writer.mode === 'rennen' ? 14 : 8))) * 0.05 : 0;
    // guards
    for (const G of s.guards) {
      const o = guards[G.id];
      o.grp.position.copy(W(G.x, G.y)); o.grp.rotation.y = -G.facing;
      const c = viewCone(s, G), col = G.state === 'alarm' ? '#ff4a3d' : G.state === 'misstrauisch' ? '#ffd23f' : '#cfd8e3';
      o.coneMesh.visible = o.nearMesh.visible = cones;
      if (cones) { setFan(o.coneMesh.geometry, c.x, c.y, c.facing, c.half, c.range); setFan(o.nearMesh.geometry, c.x, c.y, c.facing, c.half, c.near); o.coneMesh.material.color.set(col); o.nearMesh.material.color.set(col); }
      drawIcon(o.icon, G.state);
      o.torch.color.set(G.state === 'alarm' ? '#ffd9d0' : '#dfe8ff');
    }
    // decals: redraw when progress changes
    for (const [id, d] of Object.entries(decals)) {
      const S = s.spots[id]; d.ring.visible = !S.done;
      d.ring.material.opacity = 0.45 + Math.sin(t * 3) * 0.25;
      if (!d.img || Math.abs(S.progress - d.progress) < 0.004) continue;
      d.progress = S.progress;
      const { ctx, canvas } = d; ctx.clearRect(0, 0, canvas.width, canvas.height);
      const sc = Math.min(canvas.width / d.img.width, canvas.height / d.img.height) * 0.96, w = d.img.width * sc, h = d.img.height * sc, x = (canvas.width - w) / 2, y = (canvas.height - h) / 2;
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w * S.progress, h); ctx.clip(); ctx.globalAlpha = 0.93; ctx.drawImage(d.img, x, y, w, h); ctx.restore();
      d.tex.needsUpdate = true;
    }
    for (const it of mission.items) { const m = items[it.id]; m.visible = !s.pickups.find((p) => p.id === it.id).taken; m.rotation.y = t; }
    // planned path
    if (path?.length) { const pts = [W(s.writer.x, s.writer.y, 0.06), ...path.map((p) => W(p.x, p.y, 0.06))]; pathLine.geometry.setFromPoints(pts); pathLine.computeLineDistances(); pathLine.visible = true; } else pathLine.visible = false;
    composer.render();
  }

  function setArt(spotId, svg) {
    return new Promise((resolve) => { const img = new Image(); img.onload = () => { decals[spotId].img = img; decals[spotId].progress = -1; resolve(); }; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
  }

  return {
    renderer, update, pick, setArt, resize,
    rotate: (d) => { view.rot = (view.rot + d + 4) % 4; },
    zoom: (f) => { view.zoom = Math.min(2.5, Math.max(0.5, view.zoom * f)); resize(); },
    pan: (dx, dy) => { view.follow = false; const a = Math.PI / 4 + view.rot * Math.PI / 2; view.target.x += (-Math.sin(a) * dx - Math.cos(a) * dy) * 0.03 / view.zoom; view.target.z += (Math.cos(a) * dx - Math.sin(a) * dy) * 0.03 / view.zoom; },
    follow: () => { view.follow = true; },
    stats: () => ({ triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, decals: Object.fromEntries(Object.entries(decals).map(([k, d]) => [k, { img: !!d.img, progress: +d.progress.toFixed(2), pos: d.plane.position.toArray().map((v) => +v.toFixed(2)), rot: +d.plane.rotation.y.toFixed(2) }])) }),
  };
}

function setFan(geom, x, y, facing, half, range) {
  const n = 18, pts = [0.06];
  const pos = [];
  for (let i = 0; i < n; i++) {
    const a0 = facing - half + (2 * half * i) / n, a1 = facing - half + (2 * half * (i + 1)) / n;
    pos.push(x, pts[0], y, x + Math.cos(a0) * range, pts[0], y + Math.sin(a0) * range, x + Math.cos(a1) * range, pts[0], y + Math.sin(a1) * range);
  }
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.computeBoundingSphere();
}

function makeIcon() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false, transparent: true }));
  sprite.scale.set(0.7, 0.7, 1); sprite.userData = { canvas, state: null };
  return sprite;
}
function drawIcon(sprite, state) {
  if (sprite.userData.state === state) return;
  sprite.userData.state = state;
  const ctx = sprite.userData.canvas.getContext('2d'); ctx.clearRect(0, 0, 64, 64);
  sprite.visible = state !== 'ruhig';
  if (state === 'ruhig') return;
  ctx.fillStyle = state === 'alarm' ? '#ff4a3d' : '#ffd23f';
  ctx.beginPath(); ctx.arc(32, 32, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111'; ctx.font = 'bold 40px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(state === 'alarm' ? '!' : '?', 32, 34);
  sprite.material.map.needsUpdate = true;
}
