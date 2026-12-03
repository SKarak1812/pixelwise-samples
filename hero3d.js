import * as THREE from 'three';
import { OrbitControls } from './vendor/addons/OrbitControls.js';
import { RoomEnvironment } from './vendor/addons/RoomEnvironment.js';
// The PixelWise mark as 3D glass-and-gold pixels. Drag to turn it.
const host = document.getElementById('mark');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = THREE.ACESFilmicToneMapping;
host.appendChild(r.domElement);
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60); cam.position.set(4.5, 3.2, 8);
const blue = new THREE.MeshPhysicalMaterial({ color: '#3D5BE0', roughness: 0.15, metalness: 0.1, clearcoat: 1, transmission: 0.35, thickness: 1 });
const gold = new THREE.MeshPhysicalMaterial({ color: '#D4A84B', roughness: 0.25, metalness: 1 });
const map = [[1, 2, 1], [2, 1, 0], [0, 1, 2]]; // 1 blue, 2 gold, 0 empty
const g = new THREE.Group(), cubes = [];
const box = new THREE.BoxGeometry(0.9, 0.9, 0.9);
map.forEach((row, j) => row.forEach((c, i) => {
  if (!c) return;
  const m = new THREE.Mesh(box, c === 1 ? blue : gold);
  m.position.set((i - 1) * 1.05, (1 - j) * 1.05, 0);
  m.userData.phase = i * 0.7 + j * 1.1; cubes.push(m); g.add(m);
}));
scene.add(g);
const key = new THREE.DirectionalLight('#fff1dc', 2); key.position.set(4, 6, 5); scene.add(key);
const c = new OrbitControls(cam, r.domElement); c.enableDamping = true; c.enablePan = false; c.enableZoom = false;
c.autoRotate = !reduce; c.autoRotateSpeed = 1.4; c.addEventListener('start', () => (c.autoRotate = false));
const size = () => { const w = host.clientWidth, h = host.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
new ResizeObserver(size).observe(host); size();
r.setAnimationLoop(t => {
  const s = reduce ? 0 : t / 1000;
  cubes.forEach(m => { m.position.z = 0.25 * Math.sin(s * 1.2 + m.userData.phase); m.rotation.x = 0.15 * Math.sin(s + m.userData.phase); });
  c.update(); r.render(scene, cam);
});
