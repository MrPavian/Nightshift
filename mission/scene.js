// Three.js world for the stealth mission: voxel models, dark realistic lighting, haze, bloom, light shafts,
// guard view cones and markers. Reads the simulation state; never changes it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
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
    const cone = new THREE.Mesh(new THREE.ConeGeometry(L.radius * 0.8, height, 48, 12, true), shaftMaterial(flood ? 0.16 : 0.11));
    cone.position.copy(W(L.x, L.y, height / 2)); scene.add(cone); shafts.push({ cone, spot, base: spot.intensity, flicker: L.id === 'werkstatt' });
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
    // old, faded traces on both sides: abstract strokes and buffed patches – no letters, no names
    for (const side of [-1, 1]) {
      const tex = new THREE.CanvasTexture(wear(r.w, 2.2, seed * 7 + (side > 0 ? 1 : 0))); tex.colorSpace = THREE.SRGBColorSpace;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(r.w - 0.4, 2.2), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9, depthWrite: false }));
      pl.position.set(r.x + r.w / 2, 1.05 + 1.1, r.y + r.h / 2 + side * (w.size[2] / 2 + 0.015)); pl.rotation.y = side > 0 ? 0 : Math.PI;
      pl.receiveShadow = true; scene.add(pl);
    }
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
  // terrain details: ballast and litter per cell, weeds, pallets, tyres, bags, cable duct, signals (decoration only)
  {
    const hsh = (x, y, k) => { let h = (x * 73856093) ^ (y * 19349663) ^ (k * 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const placeInst = (mesh, cells, rot = true) => {
      if (!cells.length) return;
      const inst = new THREE.InstancedMesh(geo(mesh), vmat(), cells.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      cells.forEach(([x, y, r, h = 0], i) => { e.set(0, rot ? r * Math.PI * 2 : 0, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, h, y), q, new THREE.Vector3(1, 1, 1)); inst.setMatrixAt(i, m4); });
      inst.castShadow = true; inst.receiveShadow = true; scene.add(inst);
    };
    const ballast = [[], [], []], litter = [], weeds = [[], []], pallets = [], tyres = [], bags = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      const t = typeAt(g, x, y), r = hsh(x, y, 1);
      if (t === 'schotter' || t === 'gefahr') ballast[Math.floor(r * 3)].push([x, y, 0]);
      if ((t === 'frei' || t === 'versteck') && y >= 25 && r < 0.3) litter.push([x, y, 0]);
      if ((t === 'schotter' && r > 0.9) || (t === 'frei' && y >= 25 && r > 0.75) || (t === 'frei' && y < 25 && r > 0.94)) weeds[r > 0.97 ? 1 : 0].push([x + 0.5, y + 0.5, hsh(x, y, 2)]);
      if (t === 'frei' && y >= 26 && hsh(x, y, 3) > 0.985) pallets.push([x + 0.5, y + 0.5, hsh(x, y, 4)]);
      if (t === 'frei' && y >= 25 && hsh(x, y, 5) > 0.99) tyres.push([x + 0.5, y + 0.5, 0]);
      if ((t === 'frei' || t === 'versteck') && hsh(x, y, 6) > 0.992) bags.push([x + 0.5, y + 0.5, hsh(x, y, 7)]);
    }
    ballast.forEach((c, i) => placeInst(VX.debris(i + 1, 'schotter'), c, false));
    placeInst(VX.debris(9, 'brache'), litter, false);
    weeds.forEach((c, i) => placeInst(VX.weed(i + 3), c));
    placeInst(VX.pallet(), pallets); placeInst(VX.tyre(), tyres); placeInst(VX.bag(2), bags);
    placeInst(VX.duct(), Array.from({ length: 23 }, (_, i) => [i * 2 + 1, 3.75, 0]), false); // cable duct along the yard edge
    for (const [x, y] of [[1.5, 4.3], [46.5, 4.3], [38.6, 10.8]]) { const sg = new THREE.Mesh(geo(VX.signal()), vmat()); sg.position.set(x, 0, y); sg.castShadow = true; scene.add(sg); }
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
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.32, transparent: true, roughness: 0.75, depthWrite: false }));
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
  const rings = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 48), new THREE.MeshBasicMaterial({ color: '#e8eef6', transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return { mesh: m, life: 0, max: 1 }; });
  let noiseT = 0;
  const writerRig = makeRig('writer', { glow: '#1a2228' }), writer = writerRig.group; scene.add(writer);
  // the player must always find their writer: faint fill light that travels along, and a ring on the ground
  const fill = new THREE.PointLight('#b4c8e6', 28, 3.6, 1.4); fill.position.set(0.6, 2.2, 0.6); writer.add(fill);
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 32), new THREE.MeshBasicMaterial({ color: '#d6f34a', transparent: true, opacity: 0.55, depthWrite: false }));
  marker.rotation.x = -Math.PI / 2; marker.position.y = 0.04; writer.add(marker);
  const guards = {};
  for (const G of state.guards) {
    const rig = makeRig('guard'), grp = rig.group;
    const torch = new THREE.SpotLight('#dfe8ff', G.lamp ? 160 : 90, 15, 0.3, 0.45, 1.5); torch.position.set(0.15, 1.15, 0); torch.target.position.set(6, 0.2, 0); grp.add(torch, torch.target);
    const beamMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#fff1b8', transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide }));
    const bubble = makeBubble(); bubble.position.set(0, 2.75, 0); grp.add(bubble);
    scene.add(beamMesh);
    const coneMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#cfd8e3', transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }));
    const nearMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#cfd8e3', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }));
    const icon = makeIcon(); icon.position.set(0, 2.3, 0); grp.add(icon);
    scene.add(grp, coneMesh, nearMesh);
    guards[G.id] = { grp, rig, coneMesh, nearMesh, beamMesh, bubble, icon, torch, last: [G.x, G.y], lastState: G.state, says: 0, sayT: 0 };
  }
  const pathLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: '#d6f34a', dashSize: 0.3, gapSize: 0.2, transparent: true, opacity: 0.8 }));
  scene.add(pathLine);

  // post-processing: bloom halos around lamps
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  if (quality === 'hoch') { // ambient occlusion darkens corners, joints and the ground under wagons
    const ao = new GTAOPass(scene, camera, 256, 256);
    ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, scale: 1.1 });
    ao.blendIntensity = 0.85;
    composer.addPass(ao);
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.5, 0.72);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grain = new ShaderPass(GRAIN); composer.addPass(grain); // film grain and vignette, after tone mapping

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
    const dtFrame = Math.min(0.1, clock.getDelta()), t = clock.elapsedTime;
    // camera
    const ang = Math.PI / 4 + view.rot * Math.PI / 2;
    if (view.follow) view.target.lerp(W(s.writer.x, s.writer.y), 0.12);
    camera.position.set(view.target.x + Math.cos(ang) * 40, 34, view.target.z + Math.sin(ang) * 40);
    camera.lookAt(view.target);
    // writer
    writer.position.copy(W(s.writer.x, s.writer.y));
    const wp = s.writer.path?.[0];
    if (wp) writer.rotation.y = -Math.atan2(wp.y - s.writer.y, wp.x - s.writer.x);
    const spd = { schleichen: 1.3, gehen: 2.4, rennen: 4.6 }[s.writer.mode];
    marker.material.opacity = s.writer.hidden ? 0.25 : 0.55;
    // noise rings: as large as the radius in which guards hear the writer
    noiseT -= dtFrame;
    if (s.writer.noise > 0.05 && noiseT <= 0) { const r = rings.find((x) => x.life <= 0) ?? rings[0]; r.life = 0.7; r.max = s.writer.noise; r.mesh.position.set(s.writer.x, 0.06, s.writer.y); noiseT = s.writer.mode === 'rennen' ? 0.28 : 0.45; }
    for (const r of rings) { if (r.life <= 0) { r.mesh.visible = false; continue; } r.life -= dtFrame; const k = 1 - r.life / 0.7; r.mesh.visible = true; r.mesh.scale.setScalar(Math.max(0.05, k * r.max)); r.mesh.material.opacity = 0.5 * (1 - k); }
    if (s.writer.painting) { const sp = mission.spots.find((x) => x.id === s.writer.painting.spot); writer.rotation.y = -Math.atan2(sp.face.y - sp.y, sp.face.x - sp.x); }
    animateRig(writerRig, { moving: s.writer.moving, speed: spd, crouch: !s.writer.painting && (s.writer.mode === 'schleichen' || s.writer.hidden) ? 1 : 0, painting: !!s.writer.painting }, dtFrame);
    // guards
    for (const G of s.guards) {
      const o = guards[G.id];
      const moved = Math.hypot(G.x - o.last[0], G.y - o.last[1]); o.last = [G.x, G.y];
      o.grp.position.copy(W(G.x, G.y)); o.grp.rotation.y = -G.facing;
      animateRig(o.rig, { moving: moved > 1e-4, speed: G.state === 'alarm' ? 3.9 : 1.5, alert: G.state !== 'ruhig' }, dtFrame);
      const c = viewCone(s, G), col = G.state === 'alarm' ? '#ff4a3d' : G.state === 'misstrauisch' ? '#ffd23f' : '#cfd8e3';
      o.coneMesh.visible = o.nearMesh.visible = o.beamMesh.visible = cones;
      if (cones) { setFan(o.coneMesh.geometry, c.x, c.y, c.facing, c.half, c.range); setFan(o.nearMesh.geometry, c.x, c.y, c.facing, c.half, c.near); setFan(o.beamMesh.geometry, c.x, c.y, c.beam.dir, c.beam.half, c.beam.range, 0.07); o.coneMesh.material.color.set(col); o.nearMesh.material.color.set(col); }
      drawIcon(o.icon, G.state);
      // the torch light points exactly where the rule's beam points
      const off = c.beam.dir - G.facing; o.torch.target.position.set(Math.cos(off) * 6, 0.2, Math.sin(off) * 6); o.torch.distance = c.beam.range + 2;
      o.torch.color.set(G.state === 'alarm' ? '#ffd9d0' : '#dfe8ff');
      // speech bubbles when the state changes
      if (G.state !== o.lastState) {
        const lines = G.state === 'misstrauisch' ? (o.lastState === 'alarm' ? ['Wohin verschwunden?', 'Weg …'] : ['Hallo?', 'Wer ist da?', 'Hm?', 'Was war das?']) : G.state === 'alarm' ? ['Stehen bleiben!', 'Da ist jemand!', 'Hey, Sie da!'] : ['Nichts.', 'Wohl eine Katze.', 'Bilde ich mir ein.'];
        setBubble(o.bubble, lines[o.says++ % lines.length]); o.sayT = 2.6; o.lastState = G.state;
      }
      if (o.sayT > 0) { o.sayT -= dtFrame; o.bubble.visible = o.sayT > 0; }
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
    // one workshop lamp flickers now and then
    for (const sh of shafts) if (sh.flicker) { const f = Math.sin(t * 23) > 0.93 || (Math.sin(t * 1.3) > 0.97 && Math.sin(t * 41) > 0) ? 0.25 : 1; sh.spot.intensity = sh.base * f; sh.cone.material.uniforms.strength.value = (sh.cone.userData.s ??= sh.cone.material.uniforms.strength.value) * f; }
    grain.uniforms.time.value = t;
    composer.render();
  }

  function setArt(spotId, svg) {
    return new Promise((resolve) => { const img = new Image(); img.onload = () => { decals[spotId].img = img; decals[spotId].progress = -1; resolve(); }; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
  }

  return {
    renderer, update, pick, setArt, resize, quality,
    dispose: () => { renderer.dispose(); composer.dispose?.(); host.innerHTML = ''; },
    rotate: (d) => { view.rot = (view.rot + d + 4) % 4; },
    zoom: (f) => { view.zoom = Math.min(2.5, Math.max(0.5, view.zoom * f)); resize(); },
    pan: (dx, dy) => { view.follow = false; const a = Math.PI / 4 + view.rot * Math.PI / 2; view.target.x += (-Math.sin(a) * dx - Math.cos(a) * dy) * 0.03 / view.zoom; view.target.z += (Math.cos(a) * dx - Math.sin(a) * dy) * 0.03 / view.zoom; },
    follow: () => { view.follow = true; },
    stats: () => ({ triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, decals: Object.fromEntries(Object.entries(decals).map(([k, d]) => [k, { img: !!d.img, progress: +d.progress.toFixed(2), pos: d.plane.position.toArray().map((v) => +v.toFixed(2)), rot: +d.plane.rotation.y.toFixed(2) }])) }),
  };
}

function setFan(geom, x, y, facing, half, range, lift = 0.06) {
  const n = 18, pts = [lift];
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

/** Animated voxel figure: torso plus legs and arms on pivots. */
export function makeRig(kind, { glow = null } = {}) {
  const P = VX.figureParts(kind), g = new THREE.Group(), body = new THREE.Group();
  const mat = vmat(glow ? { emissive: glow, emissiveIntensity: 1 } : {});
  const mk = (m) => { const mesh = new THREE.Mesh(geo(m), mat); mesh.castShadow = true; mesh.receiveShadow = true; return mesh; };
  body.add(mk(P.torso));
  const limbs = {};
  for (const n of ['legL', 'legR', 'armL', 'armR']) { const piv = new THREE.Group(); piv.position.set(...P.pivots[n]); piv.add(mk(P[n])); body.add(piv); limbs[n] = piv; }
  g.add(body);
  return { group: g, body, limbs, phase: 0 };
}
/** state: { moving, speed (m/s), crouch (0..1), painting, alert } */
export function animateRig(rig, st, dt) {
  const L = rig.limbs;
  rig.phase += dt * (st.moving ? 2.2 + st.speed * 1.6 : 0);
  const sw = st.moving ? Math.min(0.85, 0.25 + st.speed * 0.13) : 0, s = Math.sin(rig.phase);
  L.legL.rotation.z = s * sw; L.legR.rotation.z = -s * sw;
  L.armL.rotation.z = -s * sw * 0.8; L.armR.rotation.z = s * sw * 0.8;
  const c = st.crouch ?? 0;
  rig.body.position.y = -c * 0.22 + (st.moving ? Math.abs(Math.cos(rig.phase)) * 0.03 * (1 + st.speed * 0.2) : 0);
  rig.body.rotation.z = -c * 0.14 - (st.moving ? Math.min(0.18, st.speed * 0.035) : 0);
  if (c > 0) { L.legL.rotation.z += c * 0.45; L.legR.rotation.z += c * 0.45; }
  if (st.painting) { // right arm up to the wall, small circular motion
    L.armR.rotation.z = -1.35 + Math.sin(performance.now() / 160) * 0.18;
    L.armR.rotation.x = Math.cos(performance.now() / 160) * 0.15;
    L.armL.rotation.z = -0.3;
  } else L.armR.rotation.x = 0;
  if (st.alert) { L.armR.rotation.z = -1.1; } // guard points the torch
}

/** Faded wear on a wagon side: buffed grey patches and a few abstract old strokes (no lettering). */
function wear(w, h, seed) {
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(w * 64), height: Math.round(h * 64) });
  const x = c.getContext('2d');
  let r = seed * 9301 + 49297; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 2 + Math.floor(rnd() * 3); i++) { // buffed patches: slightly different grey, soft edges
    const px = rnd() * c.width * 0.8, pw = c.width * (0.1 + rnd() * 0.25), py = c.height * (0.05 + rnd() * 0.4), ph = c.height * (0.25 + rnd() * 0.4);
    x.fillStyle = `rgba(${150 + rnd() * 30},${152 + rnd() * 30},${150 + rnd() * 25},${0.18 + rnd() * 0.12})`;
    x.filter = 'blur(3px)'; x.fillRect(px, py, pw, ph); x.filter = 'none';
  }
  const cols = ['120,40,36', '40,52,90', '30,30,30', '170,170,165', '90,70,40'];
  for (let i = 0; i < 2 + Math.floor(rnd() * 4); i++) { // abstract strokes, ghosted after cleaning
    x.strokeStyle = `rgba(${cols[Math.floor(rnd() * cols.length)]},${0.12 + rnd() * 0.18})`; x.lineWidth = 2 + rnd() * 6; x.lineCap = 'round';
    x.beginPath(); let px = rnd() * c.width, py = c.height * (0.2 + rnd() * 0.6); x.moveTo(px, py);
    for (let k = 0; k < 3 + Math.floor(rnd() * 4); k++) { const nx = px + (rnd() - 0.3) * 120, ny = py + (rnd() - 0.5) * 60; x.quadraticCurveTo(px + (rnd() - 0.5) * 80, py + (rnd() - 0.5) * 80, nx, ny); px = nx; py = ny; }
    x.stroke();
  }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(40,30,20,${rnd() * 0.12})`; x.fillRect(rnd() * c.width, c.height * (0.6 + rnd() * 0.4), 1 + rnd() * 2, 4 + rnd() * 30); } // dirt runs
  return c;
}

/** Light shaft in the haze: fades with height and towards the cone edge; additive, no depth writes. */
function shaftMaterial(strength) {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color('#ffb066') }, strength: { value: strength } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 color; uniform float strength; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float fall = mix(0.3, 1.0, vUv.y) * smoothstep(0.0, 0.12, vUv.y); gl_FragColor = vec4(color * strength * edge * fall, 1.0); }',
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
}
const GRAIN = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, amount: { value: 0.045 }, vignette: { value: 0.55 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; uniform float time; uniform float amount; uniform float vignette; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time * 7.13) * 43758.5453); } void main(){ vec4 c = texture2D(tDiffuse, vUv); c.rgb += (h(vUv * 1000.0) - 0.5) * amount; float d = distance(vUv, vec2(0.5)); c.rgb *= mix(1.0, smoothstep(0.85, 0.25, d), vignette); gl_FragColor = c; }',
};

function makeBubble() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 64 });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false, transparent: true }));
  sprite.scale.set(2.4, 0.6, 1); sprite.visible = false; sprite.userData = { canvas }; sprite.renderOrder = 10;
  return sprite;
}
function setBubble(sprite, text) {
  const { canvas } = sprite.userData, ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 64); ctx.font = '600 26px system-ui, sans-serif';
  const w = Math.min(248, ctx.measureText(text).width + 28);
  ctx.fillStyle = 'rgba(14,16,20,.88)'; ctx.strokeStyle = 'rgba(236,232,222,.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect((256 - w) / 2, 6, w, 46, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ece8de'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 128, 30);
  sprite.material.map.needsUpdate = true; sprite.visible = true;
}
