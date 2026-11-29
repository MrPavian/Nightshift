// Escape sequence view: camera behind the runner, three lanes over wasteland and through an alley (never across live
// tracks). Obstacles from the escape state; the pursuer is drawn at the current distance. Reads state only.
import * as THREE from 'three';
import * as VX from '../src/game/stealth/voxels.js';

const LANE = 1.7;
const geo = (m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3)); g.setAttribute('color', new THREE.BufferAttribute(m.colors, 3)); return g; };
const vmat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });

export function createEscapeView(host, esc) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070b');
  scene.fog = new THREE.Fog('#0a0f16', 8, 46);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 120);
  scene.add(new THREE.HemisphereLight('#5a6f96', '#1a140e', 1.1));

  // route: wasteland, then an alley between walls; lamps every 24 m
  const len = esc.length + 40;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(LANE * 5, len), new THREE.MeshStandardMaterial({ color: '#2b2a27', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -len / 2 + 10); ground.receiveShadow = true; scene.add(ground);
  for (const x of [-LANE / 2, LANE / 2]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.05, len), new THREE.MeshBasicMaterial({ color: '#4a4842' })); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.01, -len / 2 + 10); scene.add(l); }
  const wallMat = new THREE.MeshStandardMaterial({ color: '#3a2a24', roughness: 1 });
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5, len * 0.6), wallMat);
    w.position.set(side * (LANE * 2.2), 2.5, -len * 0.55); w.receiveShadow = true; scene.add(w);
  }
  for (let z = 0; z < esc.length; z += 24) {
    const side = (z / 24) % 2 ? 1 : -1;
    const lamp = new THREE.PointLight('#ffae5c', 70, 18, 1.6); lamp.position.set(side * LANE * 2, 4.2, -z); scene.add(lamp);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe6b0' })); bulb.position.copy(lamp.position); scene.add(bulb);
  }
  // obstacles
  const obs = [];
  for (const o of esc.obstacles) {
    const grp = new THREE.Group();
    for (const lane of o.lanes) {
      let m;
      if (o.kind === 'zaun') { m = new THREE.Mesh(geo(VX.fenceCell('zaun')), vmat()); m.scale.set(LANE, 0.32, 3); m.position.set(lane * LANE - LANE * 1.5, 0, 0); }
      else if (o.kind === 'rohr') { m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, LANE, 10), new THREE.MeshStandardMaterial({ color: '#6a6f70', metalness: 0.6, roughness: 0.4 })); m.rotation.z = Math.PI / 2; m.position.set((lane - 1) * LANE, 1.25, 0); }
      else { m = new THREE.Mesh(geo(VX.container(LANE * 0.9, 0.9, 0x4a4540, o.id).mesh), vmat()); m.scale.y = 0.55; m.position.set((lane - 1) * LANE - LANE * 0.45, 0, -0.45); }
      m.castShadow = true; grp.add(m);
    }
    grp.position.z = -o.at; scene.add(grp); obs.push(grp);
  }
  const runner = new THREE.Mesh(geo(VX.figure('writer').mesh), vmat()); runner.rotation.y = Math.PI / 2; scene.add(runner);
  const pursuer = new THREE.Mesh(geo(VX.figure('guard').mesh), vmat()); pursuer.rotation.y = Math.PI / 2; scene.add(pursuer);
  const torch = new THREE.SpotLight('#e6eeff', 80, 22, 0.35, 0.6, 1.5); scene.add(torch, torch.target);

  function resize() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();
  let laneX = 0, t0 = performance.now();
  function update(s) {
    const t = (performance.now() - t0) / 1000;
    laneX += ((s.lane - 1) * LANE - laneX) * 0.25;
    const jumpH = s.air > 0 ? Math.sin((1 - s.air / 0.6) * Math.PI) * 1.0 : 0;
    runner.position.set(laneX, jumpH + (s.air > 0 ? 0 : Math.abs(Math.sin(t * 13)) * 0.06), -s.distance);
    runner.scale.y = s.duck > 0 ? 0.55 : 1;
    runner.rotation.z = s.stumble > 0 ? 0.25 : 0;
    pursuer.position.set(laneX * 0.5, Math.abs(Math.sin(t * 12)) * 0.05, -s.distance + s.gap + 0.8);
    torch.position.set(pursuer.position.x, 1.3, pursuer.position.z); torch.target.position.set(laneX, 0.5, -s.distance - 4);
    camera.position.set(laneX * 0.6, 3.1, -s.distance + 6.2); camera.lookAt(laneX * 0.8, 1.1, -s.distance - 6);
    renderer.render(scene, camera);
  }
  return { update, dispose: () => { renderer.dispose(); host.innerHTML = ''; } };
}
