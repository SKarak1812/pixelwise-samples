import * as THREE from 'three';
import { RoomEnvironment } from './RoomEnvironment.js';

/* A porcelain molar crown on a champagne ring.
   state.far   1 → small and far (preloader), 0 → in place
   state.orbit 0…1 the camera circles the crown and comes down onto its biting surface (hero scroll)
   state.shade a colour the crown eases to
   Drag to turn it. */
export function createCrown(host, opts = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let r;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  if (!r.getContext()) return null;
  let pr = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.5 : 2);
  r.setPixelRatio(pr); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.9;
  r.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(r.domElement);
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 80);

  // the crown: a rounded-box body, four cusps, fissures, a tapered margin
  const geo = new THREE.SphereGeometry(1, 200, 150);
  const p = geo.attributes.position, v = new THREE.Vector3();
  const cusps = [[0.46, 0.40, 0.26], [-0.46, 0.40, 0.22], [0.46, -0.40, 0.22], [-0.46, -0.40, 0.20]];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const y0 = v.y, th = Math.atan2(v.z, v.x);
    const prof = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y0), 4)), 0.25);
    const sq = 1 / Math.pow(Math.pow(Math.abs(Math.cos(th)), 3) + Math.pow(Math.abs(Math.sin(th)), 3), 1 / 3);
    let rr = prof * sq; if (y0 < 0) rr *= 1 - 0.24 * y0 * y0;
    let x = rr * Math.cos(th) * 1.1, z = rr * Math.sin(th) * 0.95, y = y0 * 0.72;
    const w = THREE.MathUtils.smoothstep(y0, 0.35, 1.0);
    if (w > 0) {
      let lift = 0; for (const [cx, cz, a] of cusps) lift += a * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / 0.07);
      y += w * (lift - 0.14 * Math.exp(-(x * x) / 0.01) - 0.10 * Math.exp(-(z * z) / 0.01));
    }
    p.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#F1E7D6'), roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.4, sheenColor: new THREE.Color('#fff7ea'), transmission: 0.08, thickness: 0.6, ior: 1.5 });
  const crown = new THREE.Mesh(geo, mat); crown.position.y = -0.2;
  const gold = new THREE.MeshStandardMaterial({ color: '#C9A66B', metalness: 0.92, roughness: 0.24 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.028, 24, 180), gold); ring.rotation.x = Math.PI / 2; ring.position.y = -1.05;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.008, 12, 180), gold); ring2.rotation.x = Math.PI / 2; ring2.position.y = -1.05;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.35, 96), new THREE.MeshStandardMaterial({ color: '#174D4A', roughness: 0.9, transparent: true, opacity: 0.5 }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = -1.06;
  const group = new THREE.Group(); group.add(crown, ring, ring2, disc); scene.add(group);
  // motes of porcelain dust in the light
  const N = innerWidth < 760 ? 60 : 120, motes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({ color: '#F2E3C4' }), N);
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const mp = Array.from({ length: N }, () => ({ x: (rnd() - 0.5) * 7, y: (rnd() - 0.5) * 4, z: (rnd() - 0.5) * 5, ph: rnd() * 6.28 }));
  scene.add(motes); const d = new THREE.Object3D();
  const key = new THREE.DirectionalLight('#fff6e8', 1.5); key.position.set(3, 4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight('#9FD3C7', 0.9); rim.position.set(-4, 2, -3); scene.add(rim);

  // drag to turn
  let yaw = 0.4, vy = 0, drag = false, lx = 0, idle = 9;
  host.addEventListener('pointerdown', (e) => { if (e.button) return; drag = true; lx = e.clientX; host.setPointerCapture?.(e.pointerId); idle = 0; });
  host.addEventListener('pointermove', (e) => { if (!drag) return; vy = (e.clientX - lx) * 0.01; yaw += vy; lx = e.clientX; });
  const up = () => { drag = false; }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  const look = new THREE.Vector2(); addEventListener('pointermove', (e) => look.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)));

  const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(host); size();
  let seen = true; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(host);
  const state = { far: opts.far ?? 0, orbit: 0, shade: '#F1E7D6', offsetX: 0, offsetY: 0, dist: 5.4 };
  const target = new THREE.Color();
  let last = performance.now(), t = 0, ema = 16;
  r.setAnimationLoop((now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!seen) return;
    ema += (dt * 1000 - ema) * 0.05;
    if (ema > 28 && pr > 0.9) { pr = Math.max(0.9, pr - 0.25); r.setPixelRatio(pr); size(); ema = 18; }
    t += reduce ? 0 : dt;
    if (!drag) { idle += dt; yaw += vy; vy *= 0.93; if (idle > 2 && !reduce) yaw += dt * 0.35; }
    const o = state.orbit, e = o * o * (3 - 2 * o);
    group.rotation.y = yaw + e * Math.PI * 2;
    crown.position.y = -0.2 + (reduce ? 0 : Math.sin(t * 0.9) * 0.04);
    target.set(state.shade); mat.color.lerp(target, 0.08);
    // camera: from the side, round and down onto the biting surface
    const far = state.far * state.far;
    const dist = state.dist * (1 + far * 4) * (1 - 0.72 * Math.pow(e, 1.3));
    const elev = 0.45 + e * 0.95;   // radians above the horizon
    cam.position.set(state.offsetX * (1 - e) + look.x * 0.15 * (1 - e), Math.sin(elev) * dist + state.offsetY * (1 - e) + look.y * 0.1, Math.cos(elev) * dist);
    cam.lookAt(state.offsetX * (1 - e), -0.3 + state.offsetY * (1 - e) + e * 0.6, 0);
    ring2.scale.setScalar(1 + e * 1.6); ring2.material.opacity = 1;
    mp.forEach((m, i) => { d.position.set(m.x + Math.sin(t * 0.2 + m.ph) * 0.2, m.y + Math.sin(t * 0.15 + m.ph * 2) * 0.3, m.z); d.scale.setScalar(state.far > 0.5 ? 0 : 1); d.updateMatrix(); motes.setMatrixAt(i, d.matrix); });
    motes.instanceMatrix.needsUpdate = true;
    r.render(scene, cam);
  });
  r.domElement.addEventListener('webglcontextlost', (ev) => ev.preventDefault());
  return state;
}
