import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildShell, roomExhibit } from './shell.mjs';
import { toolkit } from './toolkit.mjs';
import { furnishDay } from './day.mjs';
import { furnishBedrooms } from './bedrooms.mjs';
import { furnishService } from './service.mjs';
import { buildLighting } from './lighting.mjs';

const presets = {
  overview:{ n:'00',name:'Whole house',note:'A warm oak floor connects the rooms. Soft plaster, linen and tactile stone keep the palette quiet.', target:[3.38,.28,7.47], dir:[.70,1.45,1.12], height:14.4, width:12.7 },
  plan:{ n:'01',name:'Top view',note:'See the furniture layout, circulation and six 810 mm door swings.',target:[3.43,.14,7.45],dir:[0,1,.0002],height:16.45,width:7.9 },
  kitchen:{ n:'02',name:'Kitchen & dining',note:'An oak kitchen and compact dining nook keep the west-side route open.',target:[5.00,.5,3.19],dir:[-.88,1.20,1.05],height:6.65,width:5.05 },
  living:{ n:'03',name:'Living room',note:'Low seating, layered neutral textiles and dark accents give the room a grounded feel.',target:[1.74,.49,12.21],dir:[1.03,1.22,1.02],height:5.45,width:5.2 },
  nw:{ n:'04',name:'Bedroom NW',note:'Warm oak, softened textiles and closed storage temper the palette.',target:[1.73,.62,3.53],dir:[1.00,1.18,1.13],height:4.7,width:4.6 },
  west:{ n:'05',name:'Bedroom W',note:'A compact room with layered textiles and a clear route from the door.',target:[1.70,.59,7.30],dir:[1.00,1.13,-1.00],height:4.32,width:4.2 },
  se:{ n:'06',name:'Bedroom SE',note:'A low bed and natural textures leave the north side open for both doorways.',target:[5.07,.48,13.02],dir:[-1.01,1.25,-1.18],height:4.85,width:4.75 },
  northBath:{ n:'07',name:'Bath N',note:'A glazed shower and compact fixtures use the east side without crowding the corner door.',target:[5.64,.7,7.95],dir:[-1.1,1.34,1.02],height:3.50,width:3.3 },
  southBath:{ n:'08',name:'Bath S',note:'Stone-look surfaces and timber joinery carry the same material palette into the ensuite.',target:[5.63,.67,9.83],dir:[-1.1,1.37,1.05],height:3.45,width:3.3 },
  utility:{ n:'09',name:'Entry & utility',note:'Laundry storage sits clear of the route from the front door into the kitchen.',target:[1.79,.55,.90],dir:[1.05,1.12,-1.17],height:3.9,width:3.85 },
};
const sections = {
  kitchen:['kitchen',['north','east'],[-.83,1.12,1.10],[5.10,.83,3.41],7.3,5.9],
  living:['living',['west','south'],[.75,1.33,-1.15],[1.70,.79,11.83],6.55,5.7],
  nw:['bed1',['north','west'],[1.00,1.28,1.16],[1.69,.82,3.55],5.68,5.5],
  west:['bed2',['west','south'],[1.08,1.25,-1.12],[1.74,.81,7.17],5.35,5.25],
  se:['bed3',['south','east'],[-1.00,1.29,-1.13],[5.08,.81,12.82],5.75,5.60],
  northBath:['bath1',['east','south'],[-1.20,1.18,-.92],[5.65,1.04,7.96],4.20,4.35],
  southBath:['bath2',['north','east'],[-.31,1.07,1.30],[5.66,1.01,9.80],4.15,4.45],
  utility:['utility',['south','west'],[.73,1.13,-1.31],[1.82,.81,.82],4.75,4.80],
};

const canvas = document.querySelector('canvas');
const viewport = document.querySelector('.viewport');
const scene = new THREE.Scene();
const backdrop = new THREE.Color('#e7dfd1');
scene.background = backdrop;
const stage = new THREE.Group(); scene.add(stage);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:false, preserveDrawingBuffer:true });
} catch (e) {
  document.querySelector('.loading').textContent = 'The 3D viewer needs a WebGL-enabled browser. The still renders can be viewed without WebGL.';
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.13;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const env = new RoomEnvironment();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(env,.065).texture;
scene.environmentIntensity=.34;
env.dispose(); pmrem.dispose();
const sky=new THREE.HemisphereLight('#fff6eb','#9b8774',1.28); scene.add(sky);
const sun = new THREE.DirectionalLight('#fff2de',3.1);
sun.position.set(-6,16,-4); sun.target.position.set(3.4,.2,7.4); scene.add(sun,sun.target);
sun.castShadow=true;
sun.shadow.camera.left=-11; sun.shadow.camera.right=11;
sun.shadow.camera.top=11; sun.shadow.camera.bottom=-11;
sun.shadow.camera.near=.1; sun.shadow.camera.far=39;
sun.shadow.mapSize.set(2048,2048); sun.shadow.normalBias=.018; sun.shadow.bias=-.00026;
const fill=new THREE.DirectionalLight('#e1e8ff',.57); fill.position.set(11,9,17); scene.add(fill);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,500),new THREE.MeshStandardMaterial({color:'#d9cdb9',roughness:1}));
ground.position.set(3.42,-.345,7.47); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);

const shell=buildShell(stage);
const furniture=new THREE.Group(); furniture.name='Furnishings'; stage.add(furniture);
for(const [name,fn] of [['Day rooms',furnishDay],['Bedrooms',furnishBedrooms],['Baths and utility',furnishService]]) {
  const g=new THREE.Group(); g.name=name; furniture.add(g); fn(toolkit(g));
}
// Layered runner in the open hallway, with narrow edge borders and floor clearances.
{
  const g=new THREE.Group(); g.name='Hallway textiles'; furniture.add(g);
  const p=toolkit(g), {round,box,m}=p;
  round('Flat-woven runner',3.965,.009,9.47,.64,.019,1.78,m.jute,.013);
  for(const x of [3.706,4.224]) box('Runner border',x,.020,9.47,.026,.002,1.69,m.greige);
}
const lighting=buildLighting({scene,renderer,sun,sky,fill,ground,furniture});

const camera=new THREE.OrthographicCamera(-10,10,10,-10,.05,130);
const controls=new OrbitControls(camera,canvas);
controls.enableDamping=true;
controls.enablePan=true;
controls.minPolarAngle=.001;
controls.maxPolarAngle=Math.PI*.478;
controls.minZoom=.42;
controls.maxZoom=4.0;
controls.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN};
controls.listenToKeyEvents(canvas);
let current='overview', mode='cutaway', lightingPreset='daylight', open=true, active=true, anim=null, exhibit=null;
const exhibits=new Map();
let toDoor=1, door=1, dirty=true, until=0;
const viewSpec=()=>{
  const p=presets[current];
  if(mode!=='room'||!sections[current])return p;
  if(exhibit?.userData.frame) return {...p,...exhibit.userData.frame};
  const [,,dir,target,height,width]=sections[current];
  return {...p,dir,target,height,width};
};

function fitRoom(object, dir) {
  const eye=new THREE.Vector3(...dir).normalize();
  const right=new THREE.Vector3(0,1,0).cross(eye).normalize();
  const up=eye.clone().cross(right).normalize();
  const bounds=new THREE.Box3(), box=new THREE.Box3(), q=new THREE.Vector3();
  object.updateWorldMatrix(true,true);
  object.traverse(o=>{
    if(!o.isMesh)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox);
    for(const x of [box.min.x,box.max.x]) for(const y of [box.min.y,box.max.y]) for(const z of [box.min.z,box.max.z]) {
      q.set(x,y,z).applyMatrix4(o.matrixWorld);
      const px=q.dot(right),py=q.dot(up),depth=q.dot(eye);
      bounds.expandByPoint(q.set(px,py,depth));
    }
  });
  const mid=bounds.getCenter(q), target=right.multiplyScalar(mid.x).addScaledVector(up,mid.y-.025).addScaledVector(eye,mid.z);
  return {dir,target:target.toArray(),width:(bounds.max.x-bounds.min.x)*1.12,height:(bounds.max.y-bounds.min.y)*1.13};
}

function dimensions() {
  const w=Math.max(viewport.clientWidth,1), h=Math.max(viewport.clientHeight,1), aspect=w/h;
  const preset=viewSpec();
  const height=Math.max(preset.height,preset.width/aspect);
  const margin=1+(w<540?.052:0);
  camera.top=height*margin/2; camera.bottom=-camera.top;
  camera.right=camera.top*aspect; camera.left=-camera.right;
  camera.updateProjectionMatrix();
  renderer.setSize(w,h,false); dirty=true;
}

function activate(id,animate=true) {
  if(!presets[id]) return;
  current=id;
  const roomButton=document.querySelector('[data-wall="room"]');
  roomButton.disabled=!sections[id];
  if(mode==='room'&&!sections[id]) mode='cutaway';
  updateLayers();
  const p=viewSpec(), target = new THREE.Vector3(...p.target);
  const offset=new THREE.Vector3(...p.dir).normalize().multiplyScalar(22);
  const finish=target.clone().add(offset);
  camera.zoom=1;
  dimensions();
  if(animate) {
    const start=controls.target.clone();
    // Spherical interpolation keeps camera movement above the roof while orbiting to a preset.
    const a=new THREE.Spherical().setFromVector3(camera.position.clone().sub(start));
    const b=new THREE.Spherical().setFromVector3(offset);
    b.theta=a.theta+Math.atan2(Math.sin(b.theta-a.theta),Math.cos(b.theta-a.theta));
    anim={start,target,a,b,time:performance.now()};
  } else {
    anim=null;
    controls.target.copy(target); camera.position.copy(finish); controls.update();
  }
  for (const e of document.querySelectorAll('[data-view]')) e.setAttribute('aria-pressed', String(e.dataset.view===id));
  document.querySelector('[data-index]').textContent=p.n;
  document.querySelector('[data-title]').textContent=p.name;
  document.querySelector('[data-note]').textContent=p.note;
  viewport.dataset.view=id;
  dirty=true;
}

function updateLayers() {
  if(exhibit){exhibit.visible=false; exhibit=null;}
  stage.visible=mode!=='room';
  if(mode==='room') {
    const [key,walls,dir]=sections[current];
    if(!exhibits.has(key)) {
      const fresh=roomExhibit(shell,furniture,key,walls);
      fresh.userData.frame=fitRoom(fresh,dir);
      exhibits.set(key,fresh); scene.add(fresh);
    }
    exhibit=exhibits.get(key); exhibit.visible=true;
  } else shell.setWalls(mode);
  lighting.room(mode==='room'?sections[current][0]:null);
  for(const e of document.querySelectorAll('[data-wall]'))e.setAttribute('aria-pressed',String(e.dataset.wall===mode));
  document.querySelector('[data-doors]').disabled=mode==='room';
  dirty=true;
}
function setWalls(value, animate=false) {
  const recamera = value==='room'||mode==='room';
  mode=value==='room'&&sections[current]?'room':value==='full'?'full':'cutaway';
  if(recamera) activate(current,animate); else updateLayers();
}
function changeDoors(opened,animate=true) {
  open=opened; toDoor=open?1:0;
  if(!animate) { door=toDoor; shell.doorPosition(door); }
  const btn=document.querySelector('[data-doors]');
  btn.setAttribute('aria-pressed',String(open)); btn.textContent=open?'Doors open':'Doors closed'; dirty=true;
}
function setLighting(preset) {
  lightingPreset=preset==='evening'?'evening':'daylight';
  lighting.set(lightingPreset);
  for(const e of document.querySelectorAll('[data-lighting]')) e.setAttribute('aria-pressed',String(e.dataset.lighting===lightingPreset));
  viewport.dataset.light=lightingPreset;
  dirty=true;
}
canvas.addEventListener('pointerdown',()=>{anim=null;});
controls.addEventListener('change',()=>{dirty=true;});
controls.addEventListener('start',()=>{until=performance.now()+300;});
new ResizeObserver(dimensions).observe(viewport);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
for(const e of document.querySelectorAll('[data-view]')) e.addEventListener('click',()=>activate(e.dataset.view,!motion.matches));
for(const e of document.querySelectorAll('[data-wall]')) e.addEventListener('click',()=>setWalls(e.dataset.wall,!motion.matches));
for(const e of document.querySelectorAll('[data-lighting]')) e.addEventListener('click',()=>setLighting(e.dataset.lighting));
document.querySelector('[data-doors]').addEventListener('click',()=>changeDoors(!open,!motion.matches));
document.querySelector('[data-reset]').addEventListener('click',()=>activate(current,!motion.matches));

function render(now) {
  if(anim) {
    const {start,target,a,b,time}=anim;
    const t=Math.min(1,(now-time)/580), k=t*t*(3-2*t);
    const v = new THREE.Vector3().setFromSpherical(new THREE.Spherical(
      THREE.MathUtils.lerp(a.radius,b.radius,k),THREE.MathUtils.lerp(a.phi,b.phi,k),THREE.MathUtils.lerp(a.theta,b.theta,k)));
    controls.target.copy(start).lerp(target,k); camera.position.copy(controls.target).add(v);
    if(t===1) anim=null;
    dirty=true;
  }
  if(door!==toDoor) {
    door=Math.abs(door-toDoor)<.005?toDoor:THREE.MathUtils.lerp(door,toDoor,.19);
    shell.doorPosition(door); dirty=true;
  }
  controls.update();
  if(dirty||now<until) { renderer.render(scene,camera); dirty=false; }
  if(active) requestAnimationFrame(render);
}

activate('overview',false); setWalls('cutaway'); changeDoors(true,false); setLighting('daylight');
document.querySelector('.loading').hidden = true;
window.houseViewer = {
  select(id){ activate(id,false); }, walls:setWalls, doors(opened){changeDoors(opened,false);}, lighting:setLighting,
  setCamera(target,pos,height,width) {
    presets.capture={n:'',name:'Presentation view',note:'',target,dir:pos,height,width};
    activate('capture',false);
  },
  snapshot(){ renderer.render(scene,camera); },
  pause(){ active=false; },
  inspect(){
    const {calls,triangles}=renderer.info.render;
    return { current,mode,open,lighting:lightingPreset,activeLights:lighting.activeSources(),calls,triangles,objects:stage.getObjectsByProperty('isMesh',true).length,rooms:shell.plan.rooms.length,camera:camera.position.toArray() };
  },
};
requestAnimationFrame(render);
