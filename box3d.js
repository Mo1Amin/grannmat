// Grannlådan in 3D for the Grannmat site. Loaded only when its section comes near the viewport.
// The models are the real CAD parts (build123d), exported light. three.js comes from jsdelivr's ESM build.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/+esm';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js/+esm';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js/+esm';
import { RoomEnvironment } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/environments/RoomEnvironment.js/+esm';

const H_BASE = 72, H_ADD = 52, PIVOT_Z = 8;

export async function mount(host, opts = {}) {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gsap = window.gsap;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.8;
  const sun = new THREE.DirectionalLight('#fff3e2', 2); sun.position.set(-300, 650, 280); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, near: 10, far: 1600 }); sun.shadow.radius = 6;
  scene.add(sun, new THREE.HemisphereLight('#fffaf2', '#e6d8c0', 0.6));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.ShadowMaterial({ opacity: 0.13 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 4000);
  cam.position.set(300, 320, 640);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableZoom = false; controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.48; controls.minPolarAngle = Math.PI * 0.12;
  controls.target.set(0, 85, 0); controls.autoRotate = !RM; controls.autoRotateSpeed = 0.8;
  controls.addEventListener('start', () => { controls.autoRotate = false; });
  renderer.domElement.style.touchAction = 'pan-y'; // vertical swipes still scroll the page on phones

  const loader = new GLTFLoader();
  const base = opts.base || 'models/';
  const load = (f) => new Promise((res, rej) => loader.load(base + f + '.glb', (g) => {
    const w = new THREE.Group(); g.scene.scale.setScalar(1000); w.add(g.scene); // glTF is in metres, the CAD in mm
    w.traverse(o => { if (!o.isMesh) return; const soft = /valve|grip/.test(f); o.material = new THREE.MeshPhysicalMaterial({ color: o.material.color, roughness: soft ? 0.8 : 0.5, clearcoat: soft ? 0 : 0.25, clearcoatRoughness: 0.5, side: THREE.DoubleSide }); o.castShadow = o.receiveShadow = true; });
    res(w);
  }, undefined, rej));
  const names = ['base_tier', 'addon_tier', 'lid', 'logo_inlay', 'valve', 'handle', 'grip'];
  const P = Object.fromEntries(await Promise.all(names.map(async n => [n, await load(n)])));

  function sleeve(h, text, code) { // printed label in the 0.4 mm recess of a tier
    const c = document.createElement('canvas'); c.width = 1024; c.height = 56; const x = c.getContext('2d');
    x.fillStyle = '#FBF4E6'; x.fillRect(0, 0, 1024, 56);
    for (let i = 0; i < 2; i++) { const o = i * 512; x.fillStyle = '#9E2A22'; x.font = '600 25px sans-serif'; x.fillText('Grannmat', o + 30, 37); x.fillStyle = '#1B1712'; x.font = '500 22px sans-serif'; x.fillText(text, o + 165, 37); x.fillStyle = '#7a7066'; x.font = '500 19px monospace'; x.fillText(code, o + 350, 36); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const zc = h * 0.42, r = 90 - 0.6 + 0.6 * zc / h - 0.3;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 25.6, 96, 1, true), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
    m.position.y = zc; m.rotation.y = Math.PI * 0.55; m.castShadow = m.receiveShadow = true; return m;
  }
  P.base_tier.add(sleeve(H_BASE, opts.dish1 || 'Köttbullar', 'GM 4821'));
  P.addon_tier.add(sleeve(H_ADD, opts.dish2 || 'Kanelbullar', 'GM 4821'));
  const box = new THREE.Group(); scene.add(box);
  const lidG = new THREE.Group(); lidG.add(P.lid, P.logo_inlay, P.valve);
  const pivot = new THREE.Group(); pivot.position.y = PIVOT_Z; lidG.add(pivot);
  P.handle.position.y = -PIVOT_Z; P.grip.position.y = -PIVOT_Z; pivot.add(P.handle, P.grip);
  const add = P.addon_tier; add.visible = false; add.position.y = H_BASE + 260;
  box.add(P.base_tier, add, lidG); lidG.position.y = H_BASE;

  const S = { lid: false, tier: false, handle: false };
  const D = (d) => RM ? 0 : d;
  const lidY = () => (S.tier ? H_BASE + H_ADD : H_BASE);
  let running = 0; // render only while something moves or the section is on screen
  const busy = (tl) => { running++; tl.eventCallback('onComplete', () => { running--; }); return tl; };

  const api = {
    lid(open = !S.lid) {
      S.lid = open;
      return busy(gsap.timeline()
        .to(lidG.position, { y: lidY() + (open ? 70 : 0), z: open ? -40 : 0, duration: D(0.8), ease: open ? 'power3.out' : 'power3.inOut' }, 0)
        .to(lidG.rotation, { x: open ? -0.55 : 0, duration: D(0.8), ease: open ? 'back.out(1.4)' : 'power3.inOut' }, open ? 0.15 : 0)
        .to(pivot.rotation, { x: open ? 0.9 : (S.handle ? -1.5 : 0), duration: D(0.6) }, 0));
    },
    tier(on = !S.tier) {
      S.tier = on; S.lid = false;
      const t = gsap.timeline();
      if (on) {
        add.visible = true;
        t.to(lidG.position, { y: H_BASE + H_ADD + 150, z: 0, duration: D(0.6), ease: 'power3.out' }, 0)
          .to(lidG.rotation, { x: 0, duration: D(0.4) }, 0)
          .fromTo(add.position, { y: H_BASE + 260 }, { y: H_BASE + 12, duration: D(0.8), ease: 'power3.out' }, 0.2)
          .set(add.rotation, { y: 0.61 }, 0.2)
          .to(add.position, { y: H_BASE, duration: D(0.35), ease: 'power2.in' }, 1.0)
          .to(add.rotation, { y: 0, duration: D(0.5), ease: 'back.out(2)' }, 1.35)   // the bayonet twist
          .to(lidG.position, { y: H_BASE + H_ADD, duration: D(0.7), ease: 'power3.inOut' }, 1.7);
      } else {
        t.to(lidG.position, { y: H_BASE + H_ADD + 150, z: 0, duration: D(0.5), ease: 'power3.out' }, 0)
          .to(lidG.rotation, { x: 0, duration: D(0.4) }, 0)
          .to(add.rotation, { y: 0.61, duration: D(0.45), ease: 'power2.inOut' }, 0.3)
          .to(add.position, { y: H_BASE + 260, duration: D(0.7), ease: 'power3.in' }, 0.75)
          .set(add, { visible: false }, 1.45)
          .to(lidG.position, { y: H_BASE, duration: D(0.7), ease: 'power3.inOut' }, 1.3);
      }
      return busy(t);
    },
    handle(fold = !S.handle) {
      S.handle = fold;
      return busy(gsap.timeline().to(pivot.rotation, { x: fold ? -1.5 : 0, duration: D(0.8), ease: fold ? 'bounce.out' : 'back.out(1.6)' }));
    },
    color(hex) {
      const c = new THREE.Color(hex);
      [P.lid, P.grip].forEach(m => m.traverse(o => { if (o.isMesh) gsap.to(o.material.color, { r: c.r, g: c.g, b: c.b, duration: D(0.5) }); }));
      busy(gsap.timeline().to({}, { duration: D(0.5) }));
    },
    state: S,
  };

  function size() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(host); size();
  let visible = true;
  new IntersectionObserver((es) => es.forEach(e => { visible = e.isIntersecting; })).observe(host);
  renderer.setAnimationLoop(() => {
    if (!visible && !running) return;
    controls.update(); renderer.render(scene, cam);
  });
  if (!RM) { box.position.y = 90; busy(gsap.timeline().to(box.position, { y: 0, duration: 1.1, ease: 'bounce.out', delay: 0.1 })); }
  return api;
}
