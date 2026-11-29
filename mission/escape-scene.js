// Escape sequence view: camera behind the runner, three lanes over wasteland and through an alley (never across live
// tracks). Obstacles from the escape state; the pursuer is drawn at the current distance. Reads state only.
import * as THREE from 'three';
import * as VX from '../src/game/stealth/voxels.js';
import { makeRig, animateRig } from './scene.js';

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
  // route: first a wasteland with a construction fence, then an alley between houses with lit windows
  const fenceStart = 0, alleyStart = Math.round(esc.length * 0.4);
  const fenceMesh = geo(VX.fenceCell('zaun'));
  for (const side of [-1, 1]) for (let z = fenceStart; z < alleyStart; z += 1) {
    const f = new THREE.Mesh(fenceMesh, vmat()); f.rotation.y = Math.PI / 2; f.position.set(side * LANE * 2.4, 0, -z); scene.add(f);
  }
  const houseMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1 });
  let hz = alleyStart, hi = 0;
  while (hz < len) {
    const depth = 7 + ((hi * 37) % 5), height = 7 + ((hi * 53) % 8);
    for (const side of [-1, 1]) {
      const house = new THREE.Mesh(new THREE.BoxGeometry(4, height, depth), houseMat(['#3a2a24', '#2f2f33', '#3b3328', '#2a2e2b'][(hi + (side > 0 ? 1 : 0)) % 4]));
      house.position.set(side * (LANE * 2.2 + 2), height / 2, -hz - depth / 2); house.receiveShadow = true; scene.add(house);
      for (let wy = 2.2; wy < height - 1; wy += 2.6) for (let wz = 1; wz < depth - 1; wz += 2.2) { // windows, some lit
        const lit = ((hi * 7 + Math.round(wy) * 3 + Math.round(wz) * 5 + (side > 0 ? 11 : 0)) % 9) < 2;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), new THREE.MeshBasicMaterial({ color: lit ? '#ffcf8a' : '#0d1014' }));
        win.position.set(side * (LANE * 2.2 + 0.01) , wy, -hz - wz - 0.5); win.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(win);
      }
    }
    for (const side of [-1, 1]) if (hi % 2 === 0) { // bins against the walls
      const bin = new THREE.Mesh(geo(VX.container(0.9, 0.7, side > 0 ? 0x2f4a2f : 0x2d2d33, hi).mesh), vmat()); bin.scale.set(1, 0.48, 1); bin.position.set(side * (LANE * 2.2 - 0.6) - 0.45, 0, -hz - 2); scene.add(bin);
    }
    hz += depth + 0.3; hi++;
  }
  // city glow on the horizon
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(200, 40), new THREE.ShaderMaterial({ uniforms: {}, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'varying vec2 vUv; void main(){ float a = smoothstep(0.75, 0.0, vUv.y) * 0.55; gl_FragColor = vec4(vec3(0.55, 0.32, 0.16) * a, a); }' }));
  glow.position.set(0, 14, -len - 20); scene.add(glow);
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
  const runRig = makeRig('writer'), runner = runRig.group; runner.rotation.y = Math.PI / 2; scene.add(runner);
  const purRig = makeRig('guard'), pursuer = purRig.group; pursuer.rotation.y = Math.PI / 2; scene.add(pursuer);
  const torch = new THREE.SpotLight('#e6eeff', 80, 22, 0.35, 0.6, 1.5); scene.add(torch, torch.target);

  function resize() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();
  let laneX = 0, t0 = performance.now();
  function update(s) {
    const t = (performance.now() - t0) / 1000;
    laneX += ((s.lane - 1) * LANE - laneX) * 0.25;
    const jumpH = s.air > 0 ? Math.sin((1 - s.air / 0.6) * Math.PI) * 1.0 : 0;
    runner.position.set(laneX, jumpH, -s.distance);
    animateRig(runRig, { moving: true, speed: 4.5, crouch: s.duck > 0 ? 1 : 0 }, 1 / 60);
    animateRig(purRig, { moving: true, speed: 4, alert: true }, 1 / 60);
    runner.rotation.z = s.stumble > 0 ? 0.25 : 0;
    pursuer.position.set(laneX * 0.5, 0, -s.distance + s.gap + 0.8);
    torch.position.set(pursuer.position.x, 1.3, pursuer.position.z); torch.target.position.set(laneX, 0.5, -s.distance - 4);
    camera.position.set(laneX * 0.6, 3.1, -s.distance + 6.2); camera.lookAt(laneX * 0.8, 1.1, -s.distance - 6);
    renderer.render(scene, camera);
  }
  return { update, dispose: () => { renderer.dispose(); host.innerHTML = ''; } };
}
