import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

RectAreaLightUniformsLib.init();

const canvas = document.getElementById('scene');
const loading = document.getElementById('loading');
const loadingStatus = document.getElementById('loading-status');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  loadingStatus.textContent = 'This browser could not start WebGL. Try a recent desktop browser.';
  throw err;
}

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.88;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe8e3db);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
scene.environmentIntensity = 0.38;

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.035, 60);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.minDistance = 0.45;
controls.maxDistance = 16;
controls.maxPolarAngle = Math.PI * 0.7;
controls.screenSpacePanning = true;

const PRESETS = {
  overview: {
    pos: [2.90, 9.30, -10.80], target: [2.35, 1.25, 3.20], fov: 33,
    hide: ['ceilingGroup', 'southWallGroup', 'pendantGroup', 'hallGroup'], fill: true,
  },
  kitchen: {
    pos: [2.30, 1.63, 0.38], target: [1.72, 1.28, 5.30], fov: 64,
    hide: [], fill: false,
  },
  laundry: {
    pos: [3.62, 1.58, 5.50], target: [5.24, 1.30, 6.08], fov: 76,
    hide: [], fill: false,
  },
  entrance: {
    pos: [2.58, 1.58, 3.20], target: [2.58, 1.08, 0.02], fov: 66,
    hide: [], fill: false,
  },
  cooktop: {
    pos: [1.95, 1.61, 3.86], target: [0.22, 1.36, 5.07], fov: 64,
    hide: [], fill: false,
  },
  appliances: {
    pos: [1.92, 1.58, 4.22], target: [0.30, 1.34, 4.95], fov: 62,
    hide: [], fill: false,
  },
  island: {
    pos: [2.30, 1.60, 4.44], target: [1.37, 1.29, 2.10], fov: 62,
    hide: [], fill: false,
  },
  dining: {
    pos: [2.62, 1.62, 3.25], target: [1.15, 1.12, 0.80], fov: 62,
    hide: [], fill: false,
  },
  top: {
    pos: [3.048, 15.8, 0.65], target: [3.048, 0.0, 3.3528], fov: 33,
    hide: ['ceilingGroup', 'southWallGroup', 'pendantGroup', 'hallGroup'], fill: false,
  },
};

let root = null;
let activeView = 'overview';
let cutawayFill = null;

function setVisibleForView(view) {
  if (!root) return;
  root.traverse((o) => {
    o.visible = true;
  });
  for (const name of PRESETS[view].hide) {
    const obj = root.getObjectByName(name);
    if (obj) obj.visible = false;
  }
  if (cutawayFill) cutawayFill.visible = !!PRESETS[view].fill;
}

function setView(name) {
  const p = PRESETS[name];
  if (!p || !root) return;
  activeView = name;
  setVisibleForView(name);
  camera.fov = p.fov;
  camera.position.set(...p.pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(new THREE.Vector3(...p.target));
  camera.updateProjectionMatrix();
  controls.target.set(...p.target);
  controls.update();
  document.querySelectorAll('.view-btn').forEach((b) => {
    const on = b.dataset.view === name;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

// Build a lighting rig that mirrors the offline renders.
function buildViewerLights() {
  const H = 3.6576, L = 6.7056;
  scene.add(new THREE.HemisphereLight(0xfff4e7, 0x7f6e5c, 0.34));
  scene.add(new THREE.AmbientLight(0xfff0de, 0.05));
  const sun = new THREE.DirectionalLight(0xffecd2, 2.35);
  sun.position.set(0.72, 4.85, L + 3.7); sun.target.position.set(2.60, 0.36, 3.55);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -4.0; sun.shadow.camera.right = 4.0;
  sun.shadow.camera.top = 5.6; sun.shadow.camera.bottom = -4.4;
  sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 17;
  sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.024; sun.shadow.radius = 3.5;
  scene.add(sun, sun.target);
  const westSun = new THREE.DirectionalLight(0xffe8c9, 1.35);
  westSun.position.set(16.8 * 0.3048 + 1.0, 4.3, 6.7056 + 3.6); westSun.target.position.set(16.8 * 0.3048, 0.45, 5.6);
  westSun.castShadow = true; westSun.shadow.mapSize.set(2048, 2048);
  westSun.shadow.camera.left = -2.9; westSun.shadow.camera.right = 2.9;
  westSun.shadow.camera.top = 2.8; westSun.shadow.camera.bottom = -2.8;
  westSun.shadow.camera.near = 0.5; westSun.shadow.camera.far = 12;
  westSun.shadow.bias = -0.0003; westSun.shadow.normalBias = 0.025; westSun.shadow.radius = 3.5;
  scene.add(westSun, westSun.target);
  const mkRect = (color, intensity, width, height, pos, target) => {
    const r = new THREE.RectAreaLight(color, intensity, width, height);
    r.position.set(...pos); r.lookAt(new THREE.Vector3(...target)); scene.add(r); return r;
  };
  mkRect(0xfff3e2, 4.2, 1.05, 1.50, [1.0668, 2.08, L - 0.10], [1.0668, 1.4, L - 1.55]);
  mkRect(0xfff3e2, 3.7, 1.05, 1.50, [16.8 * 0.3048, 2.08, L - 0.10], [16.8 * 0.3048, 1.4, L - 1.55]);
  mkRect(0xffd7a5, 4.0, 0.58, 0.29, [0.28, 1.686, 5.0292], [0.40, 1.04, 5.0292]);
  mkRect(0xffd5a2, 3.0, 1.20, 0.17, [0.30, 1.655, 12.65 * 0.3048], [0.63, 1.05, 12.65 * 0.3048]);
  mkRect(0xffd5a2, 1.8, 0.50, 0.16, [0.30, 1.655, 19.02 * 0.3048], [0.63, 1.25, 19.02 * 0.3048]);
  const p1 = new THREE.PointLight(0xffc98c, 7.0, 4.4, 2); p1.position.set(0.5334, 2.04, 2.7432 - 0.0192); scene.add(p1);
  const p2 = new THREE.PointLight(0xffc98c, 5.5, 4.0, 2); p2.position.set(1.6002, 2.16, 2.7432 - 0.0192); scene.add(p2);
  const p3 = new THREE.PointLight(0xffc98c, 8.0, 4.8, 2); p3.position.set(1.0668, 2.25, 0.92); scene.add(p3);
  for (const sx of [1.0668 - 0.82, 1.0668 + 0.82]) { const s = new THREE.PointLight(0xffc784, 2.3, 2.6, 2); s.position.set(sx, 1.985, 0.29); scene.add(s); }
  const doorGlow = new THREE.PointLight(0xffd3a2, 1.6, 2.2, 2); doorGlow.position.set((11.1 + 13.6) / 2 * 0.3048, 1.55, L + 0.14 + 0.22); scene.add(doorGlow);
  const util1 = new THREE.PointLight(0xffd6a9, 4.2, 4.2, 2); util1.position.set(3.95, 2.45, 5.86); scene.add(util1);
  const util2 = new THREE.PointLight(0xffd6a9, 3.2, 4.0, 2); util2.position.set(5.25, 2.45, 5.95); scene.add(util2);
  const hallP = new THREE.PointLight(0xffd3a2, 1.5, 2.6, 2); hallP.position.set(2.5908, 1.85, -0.55); scene.add(hallP);
  const spot = new THREE.SpotLight(0xfff3e2, 24.0, 12, Math.PI / 2.6, 0.95, 2);
  spot.position.set(1.38, H - 0.08, 2.7432 + 1.30); spot.target.position.set(1.38, 0.3, 2.7432 + 1.20); scene.add(spot, spot.target);
  const spot2 = new THREE.SpotLight(0xfff0de, 16.0, 11, Math.PI / 2.6, 1.0, 2);
  spot2.position.set(1.08, H - 0.08, 0.95); spot2.target.position.set(1.02, 0.3, 1.0); scene.add(spot2, spot2.target);
  const spot3 = new THREE.SpotLight(0xfff0de, 13.0, 10, Math.PI / 2.7, 1.0, 2);
  spot3.position.set(2.45, H - 0.08, L - 1.3); spot3.target.position.set(2.50, 0.3, L - 1.4); scene.add(spot3, spot3.target);
  cutawayFill = new THREE.DirectionalLight(0xfff1de, 1.0);
  cutawayFill.name = 'overview-fill';
  cutawayFill.position.set(2.50, 6.4, -8.0); cutawayFill.target.position.set(2.50, 1.1, 3.0);
  cutawayFill.visible = false; scene.add(cutawayFill, cutawayFill.target);
}

function decodeBase64(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

function prepareModel(gltfScene) {
  gltfScene.traverse((o) => {
    if (!o.isMesh) return;
    o.receiveShadow = true;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    const skip = !mat || mat.transparent || /backdrop|glass|led$|bulb|screen|display|lens|window/i.test(o.name || '');
    o.castShadow = !skip;
    // Meshes whose material uses double-sided transparency should not write depth.
    if (mat && mat.transparent) mat.depthWrite = false;
  });
}

function boot() {
  loadingStatus.textContent = 'Building the room…';
  try {
    const buffer = decodeBase64(document.getElementById('glb-data').textContent.trim());
    const loader = new GLTFLoader();
    loader.parse(buffer, '', (gltf) => {
      root = gltf.scene;
      root.name = 'Kitchen_17x10ft_Interactive';
      prepareModel(root);
      scene.add(root);
      buildViewerLights();
      setView('overview');
      controls.saveState();
      document.body.classList.add('ready');
      loading.setAttribute('aria-hidden', 'true');
      window.__VIEWER_READY = true;
      window.viewer = { scene, camera, renderer, controls, setView, PRESETS };
    }, (err) => {
      console.error(err);
      loadingStatus.textContent = 'The embedded model could not be loaded. Please try a recent desktop browser.';
    });
  } catch (err) {
    console.error(err);
    loadingStatus.textContent = 'The embedded model could not be decoded.';
  }
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

document.querySelectorAll('.view-btn').forEach((b) => {
  b.addEventListener('click', () => setView(b.dataset.view));
});
document.getElementById('hide-card')?.addEventListener('click', () => document.body.classList.add('card-hidden'));
document.getElementById('spec-reopen')?.addEventListener('click', () => document.body.classList.remove('card-hidden'));
window.addEventListener('keydown', (e) => {
  const keys = { '1': 'overview', '2': 'kitchen', '3': 'laundry', '4': 'entrance', '5': 'cooktop', '6': 'appliances', '7': 'island', '8': 'dining', '9': 'top' };
  if (keys[e.key]) setView(keys[e.key]);
});

// Pause rendering while the tab is hidden to keep laptops cool.
let visible = true;
document.addEventListener('visibilitychange', () => {
  visible = !document.hidden;
});
function animate() {
  requestAnimationFrame(animate);
  if (!visible) return;
  controls.update();
  renderer.render(scene, camera);
}
animate();
boot();
