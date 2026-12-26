import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Small seeded texture tiles keep the standalone viewer independent of downloads.
function map(kind, base, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  let seed = 3654;
  const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  c.fillStyle = base; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = accent; c.fillStyle = accent;
  if (kind === 'wood') {
    for (let i = 0; i < 360; i++) {
      const x = r()*256, wave = .3 + r()*2, offset = r()*Math.PI*2;
      c.globalAlpha = .035 + r()*.20; c.lineWidth = .25 + r()*1.4;
      for (const shift of [-256, 0, 256]) {
        c.beginPath();
        for (let y = 0; y <= 256; y += 4) {
          const u = shift + x + Math.sin(y/256*2*Math.PI + offset)*wave;
          if (!y) c.moveTo(u, y); else c.lineTo(u, y);
        }
        c.stroke();
      }
    }
  } else if (kind === 'weave') {
    for (let y = 1; y < 256; y += 2) {
      for (let x = 1; x < 256; x += 2) {
        c.globalAlpha = r()*.22;
        c.fillRect(x, y, y%4 === 1 ? 2 : 1, x%4 === 1 ? 2 : 1);
      }
    }
  } else {
    for (let i = 0; i < 17500; i++) {
      c.globalAlpha = r()*.09; c.fillRect(r()*256, r()*256, .4 + r()*1.7, .4 + r()*1.7);
    }
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

let palette;
export function toolkit(scene) {
  const pigment = (color, roughness=.78, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
  const drawn = (type, base, accent, roughness) => new THREE.MeshStandardMaterial({map: map(type, base, accent), roughness});
  const m = palette ??= {
    oak: drawn('wood','#b28b61','#765036',.66),
    darkOak: drawn('wood','#795b46','#523a2f',.67),
    paleOak: drawn('wood','#c3a37c','#9a734f',.72),
    cream: drawn('plaster','#e3daca','#998674',.92),
    linen: drawn('weave','#dad2bf','#988470',.94),
    greige: drawn('weave','#a99e8d','#6c5e4f',.9),
    olive: pigment('#777960'), sage: pigment('#a9ae92'), clay: pigment('#a4674e'),
    ink: pigment('#3c3a34'), black: pigment('#292724'), brass: pigment('#9b7950',.42,.52),
    stone: drawn('stone','#bcb1a0','#897b6d',.84),
    white: pigment('#ede8dc',.48), boucle: drawn('weave','#ece0ca','#a99c87',.97),
    jute: drawn('weave','#b29a71','#745a41',.98),
    glass: new THREE.MeshPhysicalMaterial({color:'#c7d8ce',roughness:.20,transparent:true,opacity:.27,depthWrite:false,side:THREE.DoubleSide}),
    steel: pigment('#9c9e95',.37,.63), plant: pigment('#5f6f4b'), soil: pigment('#4a3c32'),
    plaster: drawn('plaster','#e9e2d4','#a08872',.95), trim: pigment('#b9a28a'),
    cut: pigment('#e5d6c2',.9), foundation: pigment('#b7a48d'),
  };
  function place(name, x,y,z, geometry, material) {
    const o = new THREE.Mesh(geometry, material);
    o.name = name;
    o.position.set(x,y,z);
    o.castShadow = !material?.transparent;
    o.receiveShadow = true;
    scene.add(o);
    return o;
  }
  const box = (name,x,y,z,w,h,d,material) => place(name,x,y,z,new THREE.BoxGeometry(w,h,d),material);
  const round = (name,x,y,z,w,h,d,material,radius=.035) => place(name,x,y,z,
    new RoundedBoxGeometry(w,h,d,3,Math.min(radius,w*.49,h*.49,d*.49)),material);
  const cyl = (name,x,y,z,rt,rb,h,material,segments=32) => place(name,x,y,z,new THREE.CylinderGeometry(rt,rb,h,segments),material);
  const sphere = (name,x,y,z,w,h,d,material) => place(name,x,y,z,new THREE.SphereGeometry(1,16,12).scale(w/2,h/2,d/2),material);
  return {THREE,scene,m,place,box,round,cyl,sphere,pigment};
}
