import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildKitchen, applyView, getViewSpecs } from './kitchen-scene-20x22.js';

// Offline render driver used to produce the final stills and the GLB model.
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const K = buildKitchen(renderer);
window.K = K;
let currentCamera = null;
let currentView = null;

const BG = {
  overview: 0xe5dfd5,
  kitchen: 0xe5dfd5,
  laundry: 0xe5dfd5,
  entrance: 0xe5dfd5,
  cooktop: 0xe2dcd2,
  appliances: 0xe5dfd5,
  island: 0xe5dfd5,
  dining: 0xe5dfd5,
  plan: 0xefeae2,
};

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

window.renderView = async (viewName, width, height) => {
  K.scene.background = new THREE.Color(BG[viewName] ?? 0xe5dfd5);
  currentView = viewName;
  currentCamera = applyView(K.scene, K.root, K.lightGroup, viewName, width, height);
  const overviewFill = K.lightGroup.getObjectByName('overview-fill');
  if (overviewFill) overviewFill.visible = viewName === 'overview';
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  K.scene.updateMatrixWorld(true);
  // draw twice so any auto-generated shadow materials compile before capture
  renderer.render(K.scene, currentCamera);
  await nextFrame();
  renderer.render(K.scene, currentCamera);
  await nextFrame();
  return renderer.domElement.toDataURL('image/png');
};

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

window.exportGLB = async () => {
  // Make sure the architectural model is exported complete, including the
  // ceiling, south wall and pendants that are hidden in some rendered views.
  K.root.traverse((o) => {
    o.visible = true;
  });
  K.root.updateMatrixWorld(true);
  const exporter = new GLTFExporter();
  const buffer = await exporter.parseAsync(K.root, {
    binary: true,
    onlyVisible: true,
    maxTextureSize: 2048,
  });
  return arrayBufferToBase64(buffer);
};

window.getStats = () => {
  let meshes = 0;
  let triangles = 0;
  K.root.traverse((o) => {
    if (o.isMesh) {
      meshes++;
      const g = o.geometry;
      if (g && g.index) triangles += g.index.count / 3;
      else if (g && g.attributes.position) triangles += g.attributes.position.count / 3;
    }
  });
  return {
    meshes,
    triangles: Math.round(triangles),
    views: Object.keys(getViewSpecs()),
    render: renderer.info.render,
  };
};

window.__APP_READY = true;
window.getCurrentCamera = () => currentCamera;
