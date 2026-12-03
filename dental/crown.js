import * as THREE from 'three';
import { OrbitControls } from './vendor/addons/OrbitControls.js';
import { RoomEnvironment } from './vendor/addons/RoomEnvironment.js';

const host = document.getElementById('viewer');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
host.prepend(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
camera.position.set(0, 2.5, 4.7);

// Molar crown: a rounded-box body (superellipse), four cusps on the biting surface and a tapered margin.
const geo = new THREE.SphereGeometry(1, 192, 144);
const p = geo.attributes.position, v = new THREE.Vector3();
const cusps = [[0.46, 0.40, 0.26], [-0.46, 0.40, 0.22], [0.46, -0.40, 0.22], [-0.46, -0.40, 0.20]];
const se = (a, n) => Math.sign(a) * Math.pow(Math.abs(a), n);
for (let i = 0; i < p.count; i++) {
  v.fromBufferAttribute(p, i);
  const y0 = v.y, th = Math.atan2(v.z, v.x);
  const prof = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y0), 4)), 0.25);
  const sq = 1 / Math.pow(Math.pow(Math.abs(Math.cos(th)), 3) + Math.pow(Math.abs(Math.sin(th)), 3), 1 / 3);
  let r = prof * sq;
  if (y0 < 0) r *= 1 - 0.24 * y0 * y0;
  let x = r * Math.cos(th) * 1.1, z = r * Math.sin(th) * 0.95, y = y0 * 0.72;
  const w = THREE.MathUtils.smoothstep(y0, 0.35, 1.0);
  if (w > 0) {
    let lift = 0;
    for (const [cx, cz, a] of cusps) lift += a * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / 0.07);
    const fissure = 0.14 * Math.exp(-(x * x) / 0.01) + 0.10 * Math.exp(-(z * z) / 0.01);
    y += w * (lift - fissure);
  }
  p.setXYZ(i, x, y, z);
}
geo.computeVertexNormals();

const mat = new THREE.MeshPhysicalMaterial({
  color: new THREE.Color('#F1E7D6'), roughness: 0.28, metalness: 0,
  clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color('#fff7ea'),
  transmission: 0.08, thickness: 0.6, ior: 1.5
});
const crown = new THREE.Mesh(geo, mat);
crown.position.y = -0.2;

// Champagne pedestal ring
const ring = new THREE.Mesh(
  new THREE.TorusGeometry(1.35, 0.03, 24, 160),
  new THREE.MeshStandardMaterial({ color: '#C6A667', metalness: 0.9, roughness: 0.25 })
);
ring.rotation.x = Math.PI / 2; ring.position.y = -1.05;
const disc = new THREE.Mesh(
  new THREE.CircleGeometry(1.35, 96),
  new THREE.MeshStandardMaterial({ color: '#174D4A', roughness: 0.9, transparent: true, opacity: 0.55 })
);
disc.rotation.x = -Math.PI / 2; disc.position.y = -1.06;

const group = new THREE.Group();
group.add(crown, ring, disc);
scene.add(group);

const key = new THREE.DirectionalLight('#fff6e8', 1.4); key.position.set(3, 4, 3); scene.add(key);
const rim = new THREE.DirectionalLight('#9FD3C7', 0.8); rim.position.set(-4, 2, -3); scene.add(rim);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.enablePan = false;
controls.minDistance = 3.4; controls.maxDistance = 8;
controls.target.set(0, -0.3, 0);
controls.autoRotate = !reduce; controls.autoRotateSpeed = 1.6;
controls.addEventListener('start', () => { controls.autoRotate = false; });

// Shade changes ease the crown to the new colour.
const target = new THREE.Color('#F1E7D6');
addEventListener('shade', e => target.set(e.detail));

// Entrance: the crown rises onto its ring once.
let t0 = performance.now();
function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host); resize();

renderer.setAnimationLoop(now => {
  const k = reduce ? 1 : Math.min(1, (now - t0) / 1400);
  const ease = 1 - Math.pow(1 - k, 3);
  crown.position.y = -0.2 + (1 - ease) * -1.0;
  crown.scale.setScalar(0.85 + 0.15 * ease);
  mat.color.lerp(target, 0.08);
  controls.update();
  renderer.render(scene, camera);
});
