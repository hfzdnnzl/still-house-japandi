import * as THREE from 'three';

// Studio lighting presets, not a photometric or electrical layout. Local sources
// use short ranges so their pools read independently in the whole-house cutaway.
export function buildLighting({scene, renderer, sun, sky, fill, ground, furniture}) {
  const zones = new Map();
  const glow = new Map();
  const layer = new THREE.Group(); layer.name = 'Evening interior lighting'; scene.add(layer);

  function zone(id) {
    if(!zones.has(id)) {
      const group=new THREE.Group(); group.name=`Evening lighting · ${id}`;
      layer.add(group); zones.set(id,group);
    }
    return zones.get(id);
  }

  function spot(id, xyz, aim, intensity, angle=.70, tint='#ffcf9a', range=3.9) {
    const light=new THREE.SpotLight(tint,intensity,range,angle,.73,2);
    light.position.set(...xyz); light.target.position.set(...aim);
    zone(id).add(light,light.target);
  }

  spot('kitchen',[5.55,2.64,1.05],[5.43,.90,.65],14,.66,'#ffe1bc');
  spot('kitchen',[6.21,1.44,2.34],[6.14,.9,2.38],2.1,.92,'#ffd4a2',1.5);
  spot('kitchen',[5.81,1.98,5.63],[5.79,.64,5.63],11,.69,'#ffcb94',3.2);
  spot('living',[1.26,2.65,11.86],[.78,.42,12.14],16,.78);
  spot('living',[2.31,2.63,13.92],[1.83,.36,13.80],12,.70);
  spot('bed1',[1.8,2.60,4.16],[1.69,.35,3.60],11,.77);
  spot('bed2',[1.84,2.60,7.10],[1.36,.39,7.22],12,.75);
  spot('bed3',[4.68,2.60,13.01],[5.38,.42,13.10],13,.76);
  spot('bath1',[5.39,2.59,8.22],[5.48,.33,8.36],10.5,.76,'#ffdfba',3.3);
  spot('bath2',[5.40,2.59,9.76],[5.38,.36,9.63],10.5,.76,'#ffdfba',3.3);
  spot('utility',[1.62,2.60,.64],[1.23,.67,.97],11,.75,'#ffdfba');
  spot('hall',[3.96,2.59,9.48],[3.96,.01,9.53],9,.44);

  const point=new THREE.Vector3();
  furniture.updateWorldMatrix(true,true);
  furniture.traverse(o=>{
    if(!o.isMesh || !/spun paper pendant|frosted pendant globe|diffuse strip|tapered shade/i.test(o.name))return;
    // Copy the original shade only once. Room-study meshes share that copy,
    // so emitting surfaces and their switched state stay in sync.
    const mat=o.material;
    if(!glow.has(mat)) {
      const copy=mat.clone();
      glow.set(mat,{copy,day:mat.emissiveIntensity,tint:mat.emissive.clone()});
    }
    o.material=glow.get(mat).copy;
    if(/tapered shade/i.test(o.name)) {
      o.getWorldPosition(point);
      const id=point.x>3.5?'bed3':point.z<5.45?'bed1':'bed2';
      const light=new THREE.PointLight('#ffc58d',1.1,1.85,2);
      light.position.copy(point); light.position.y-=.11;
      zone(id).add(light);
    }
  });

  let evening=false, room=null;
  function updateZones() {
    layer.visible=evening;
    for(const [id,group] of zones) group.visible=!room||room===id;
  }

  function set(preset) {
    evening=preset==='evening';
    sun.intensity=evening?.28:3.1;
    sun.color.set(evening?'#bacfff':'#fff2de');
    sky.intensity=evening?.83:1.28;
    sky.color.set(evening?'#c2cde5':'#fff6eb');
    sky.groundColor.set(evening?'#4b3935':'#9b8774');
    fill.intensity=evening?.72:.57;
    fill.color.set(evening?'#afc8ff':'#e1e8ff');
    scene.environmentIntensity=evening?.20:.34;
    scene.background.set(evening?'#26313f':'#e7dfd1');
    ground.material.color.set(evening?'#444e60':'#d9cdb9');
    renderer.toneMappingExposure=evening?1.22:1.13;
    for(const {copy,day,tint} of glow.values()) {
      copy.emissive.set(evening?'#ffbd79':tint);
      copy.emissiveIntensity=evening?1.65:day;
    }
    updateZones();
  }
  return {
    set,
    room(id) { room=id; updateZones(); },
    activeSources() {
      return evening?[...zones.values()].filter(g=>g.visible).flatMap(g=>g.children).filter(o=>o.isLight).length:0;
    },
  };
}
