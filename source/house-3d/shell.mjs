import * as THREE from 'three';
import plan from '../../work/house-3d-plan.json';
import { toolkit } from './toolkit.mjs';

const HEIGHT = 2.70, DOOR_H = 2.10;
const [,,W,D] = plan.outer;
const [ix,iz,iw,id] = plan.inner;
const exteriorT = ix;

function surfaceTexture(tile) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  let seed = tile ? 15 : 81;
  const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  if (tile) {
    ctx.fillStyle = '#b8a791'; ctx.fillRect(0,0,512,512);
    for (let x=0;x<512;x+=256) for (let z=0;z<512;z+=256) {
      ctx.fillStyle = `hsl(38 17% ${69 + r()*5}%)`;
      ctx.fillRect(x+1,z+1,254,254);
    }
    for (let n=0;n<40000;n++) {
      ctx.fillStyle = r()<.5 ? 'rgba(79,64,52,.055)' : 'rgba(255,251,232,.115)';
      ctx.fillRect(r()*512,r()*512,.8+r()*2,1+r()*2);
    }
  } else {
    ctx.fillStyle='#8e6b4d'; ctx.fillRect(0,0,512,512);
    for (let col=0;col<5;col++) {
      const lo = Math.round(col*512/5), hi = Math.round((col+1)*512/5), stagger = Math.round(r()*235);
      for (let z=stagger-512;z<512;z+=256) {
        const l=62+r()*9;
        ctx.fillStyle = `hsl(${31+r()*5} 34% ${l}%)`;
        ctx.fillRect(lo+1,z,hi-lo-1,254);
      }
      for(let n=0;n<350;n++) {
        const x=lo+1+r()*(hi-lo-3), amp=r()*1.2, phase=r()*6.28;
        ctx.strokeStyle = `rgba(116,77,45,${.02+r()*.22})`;
        ctx.lineWidth = .3+r()*.75; ctx.beginPath();
        for(let z=0;z<=512;z+=8) {
          const u=x+amp*Math.sin(z/512*Math.PI*2+phase);
          z ? ctx.lineTo(u,z) : ctx.moveTo(u,z);
        }
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function floorPoly(p, room, material) {
  // Shape plane turns horizontal; UVs stay in metre space across room boundaries.
  const shape = new THREE.Shape(room.polygon.map(([x,z]) => new THREE.Vector2(x,-z)));
  const geo = new THREE.ShapeGeometry(shape);
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
  const tile = room.id.startsWith('bath') || room.id === 'utility';
  for(let i=0;i<pos.count;i++) uv.setXY(i,pos.getX(i)/(tile ? 1.2 : .87),pos.getY(i)/(tile ? 1.2 : 3.3));
  geo.rotateX(-Math.PI/2);
  const surface = p.place('Floor · '+room.id,0,0,0,geo,material);
  surface.castShadow = false;
}

export function buildShell(stage) {
  const floor = new THREE.Group(); floor.name='Floors and threshold finishes'; stage.add(floor);
  const full = new THREE.Group(); full.name='Full-height plaster walls'; stage.add(full);
  const low = new THREE.Group(); low.name='Cutaway wall bands'; stage.add(low);
  const fullDoors = new THREE.Group(); fullDoors.name='Full-height door leaves'; stage.add(fullDoors);
  const lowDoors = new THREE.Group(); lowDoors.name='Cutaway door symbols'; stage.add(lowDoors);
  const p=toolkit(floor), solid = toolkit(full), cut = toolkit(low);
  const wood = new THREE.MeshStandardMaterial({map:surfaceTexture(false),roughness:.79});
  const tile = new THREE.MeshStandardMaterial({map:surfaceTexture(true),roughness:.88});
  p.round('House model plinth',W/2,-.17,D/2,W+.12,.32,D+.12,p.m.foundation,.035);
  p.box('Subfloor',ix+iw/2,-.009,iz+id/2,iw,.014,id,p.m.trim);
  for (const r of plan.rooms) floorPoly(p,r,r.id.startsWith('bath') || r.id === 'utility' ? tile : wood);

  const blocks = [];
  const part = (dest,name,x,z,w,d,y0,y1,mat) => {
    if(w>1e-5 && d>1e-5 && y1>y0) return dest.box(name,x+w/2,(y0+y1)/2,z+d/2,w,y1-y0,d,mat);
  };
  function wall(label, x,z,w,d, height=.25) {
    const mesh=part(solid,label,x,z,w,d,0,HEIGHT,solid.m.plaster);
    if (mesh) blocks.push(mesh);
    part(cut,label,x,z,w,d,0,height,cut.m.cut);
  }
  // Exterior north/south are segmented into physical jambs and lintels.
  for (const z of [0, D-exteriorT]) {
    const apertures = plan.windows.filter(r=>Math.abs(r[1]-z)<.001).map(r=>({r,kind:'window'}));
    for (const door of plan.doors.filter(d=>d.id==='entry')) {
      if (Math.abs(door.threshold[1]-z)<.001) apertures.push({r:door.threshold,kind:'door'});
    }
    apertures.sort((a,b)=>a.r[0]-b.r[0]);
    let cursor=0;
    for (const {r:[x,,w],kind} of apertures) {
      wall('Exterior wall',cursor,z,x-cursor,exteriorT,.39);
      if (kind==='window') {
        const sill=z===0?1.04:(x<1?.65:.78), head=2.22;
        const base=part(solid,'Window below sill',x,z,w,exteriorT,0,sill,solid.m.plaster);
        const lintel=part(solid,'Window lintel',x,z,w,exteriorT,head,HEIGHT,solid.m.plaster);
        [base,lintel].filter(Boolean).forEach(o=>blocks.push(o));
        const zz=z+exteriorT/2;
        for(const yy of [sill+.018,head-.018]) solid.box('Window timber track',x+w/2,yy,zz,w,.036,.078,solid.m.oak);
        for(const xx of x<1&&z>0?[x+.018,x+w/3,x+2*w/3,x+w-.018]:[x+.018,x+w/2,x+w-.018]) {
          solid.box('Window timber stile',xx,(sill+head)/2,zz,.036,head-sill,.078,solid.m.oak);
        }
        solid.box('Window glass',x+w/2,(sill+head)/2,zz,w-.05,head-sill-.05,.013,solid.m.glass);
        part(cut,'Low window reveal',x,z,w,exteriorT,0,.11,cut.m.cut);
        cut.box('Window line',x+w/2,.122,zz,w,.025,.045,cut.m.oak);
      } else {
        const lintel=part(solid,'Entry lintel',x,z,w,exteriorT,DOOR_H,HEIGHT,solid.m.plaster);
        if(lintel) blocks.push(lintel);
      }
      cursor=x+w;
    }
    wall('Exterior wall',cursor,z,W-cursor,exteriorT,.39);
  }
  wall('West facade',0,exteriorT,exteriorT,D-2*exteriorT,.39);
  wall('East facade',W-exteriorT,exteriorT,exteriorT,D-2*exteriorT,.39);
  for (const [x,z,w,d] of plan.walls) {
    const xa=Math.max(ix,x), xb=Math.min(ix+iw,x+w), za=Math.max(iz,z), zb=Math.min(iz+id,z+d);
    wall('Partition',xa,za,xb-xa,zb-za);
  }
  const doors = [];
  for (const door of plan.doors) {
    const {id,hinge:[hx,hz],tip:[tx,tz],latch:[lx,lz],threshold:[x,z,w,d]}=door;
    part(p,'Flush threshold · '+id,x,z,w,d,-.011,.0015,p.m.paleOak);
    if(id!=='entry') {
      const h=part(solid,'Door lintel',x,z,w,d,DOOR_H,HEIGHT,solid.m.plaster);
      if(h) blocks.push(h);
    }
    const depth=.035;
    const isHorizontal=w>d, mx=x+w/2,mz=z+d/2;
    const center=isHorizontal?mz:mx;
    for(const value of isHorizontal?[x-.014,x+w+.014]:[z-.014,z+d+.014]) {
      solid.box('Flush timber door lining',isHorizontal?value:center,DOOR_H/2,isHorizontal?center:value,
        isHorizontal?.03:w,DOOR_H,isHorizontal?d:.03,solid.m.paleOak);
    }
    const closed=new THREE.Vector2(lx-hx,lz-hz), opened=new THREE.Vector2(tx-hx,tz-hz);
    const g=new THREE.Group(), sg=new THREE.Group();
    g.position.set(hx,0,hz); sg.position.copy(g.position);
    g.name='Door · '+id; sg.name='Cutaway door · '+id;
    fullDoors.add(g); lowDoors.add(sg);
    const gp=toolkit(g), sp=toolkit(sg);
    gp.round('Oak door leaf',.405,DOOR_H/2,0,.81,DOOR_H-.015,depth,gp.m.oak,.010);
    for(const k of [-1,1]) gp.cyl('Lever',.739,1.02,k*.026,.012,.012,.11,gp.m.ink,12).rotation.z=Math.PI/2;
    sp.box('Partial-height hinged leaf',.405,.090,0,.81,.18,depth,sp.m.darkOak);
    // Thin swing arcs show the actual plan swing in the cutaway only.
    const angleA=Math.atan2(closed.y,closed.x), angleB=Math.atan2(opened.y,opened.x);
    const delta=Math.atan2(Math.sin(angleB-angleA),Math.cos(angleB-angleA));
    const points=[];
    for(let i=0;i<=24;i++) {
      const a=angleA+delta*i/24; points.push(new THREE.Vector3(hx+.81*Math.cos(a),.009,hz+.81*Math.sin(a)));
    }
    const arc = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineDashedMaterial({color:'#7a654c',dashSize:.032,gapSize:.023,transparent:true,opacity:.73}));
    arc.computeLineDistances(); lowDoors.add(arc);
    doors.push({g,sg,angleA,delta});
  }
  function setWalls(mode) {
    const isFull=mode==='full';
    full.visible=fullDoors.visible=isFull;
    low.visible=lowDoors.visible=!isFull;
  }
  function doorPosition(openFraction) {
    for(const {g,sg,angleA,delta} of doors) g.rotation.y=sg.rotation.y=-(angleA+delta*openFraction);
  }
  doorPosition(1); setWalls('cutaway');
  return { setWalls, doorPosition, blocks, plan, wood, tile };
}

// Room exhibits are drawn from the same geometry and furniture transforms, not
// separate alternative layouts. Two walls remain full height as a display cut.
export function roomExhibit(shell, furniture, key, elevated) {
  const group=new THREE.Group(); group.name='Study · '+key;
  const p=toolkit(group), model=plan.rooms.find(r=>r.id===key);
  const xs=model.polygon.map(pt=>pt[0]), zs=model.polygon.map(pt=>pt[1]);
  const a=Math.min(...xs), b=Math.max(...xs), n=Math.min(...zs), s=Math.max(...zs);
  const w=b-a, d=s-n, t=.15, wet=key.startsWith('bath')||key==='utility';
  p.round('Room study plinth',(a+b)/2,-.11,(n+s)/2,w+2*t,.20,d+2*t,p.m.foundation,.026);
  floorPoly(p,model,wet?shell.tile:shell.wood);

  const span=(edge,x,z,width,dep,openingList)=>{
    const flat=edge==='north'||edge==='south', from=flat?x:z, length=flat?width:dep;
    const high=elevated.includes(edge), h=high?HEIGHT:.13;
    const solid=(label,l,r,y0,y1)=>{
      if(r-l<.001||y1-y0<.001)return;
      p.box(label,flat?(l+r)/2:x+width/2,(y0+y1)/2,flat?z+dep/2:(l+r)/2,
        flat?r-l:width,y1-y0,flat?dep:r-l,high?p.m.plaster:p.m.cut);
    };
    let pos=from;
    for(const {lo,hi,kind} of openingList.sort((u,v)=>u.lo-v.lo)) {
      const l=Math.max(lo,from),r=Math.min(hi,from+length);
      if(r-l<.001||l<pos-.001)continue;
      solid('Wall jamb',pos,l,0,h);
      if(kind==='door') {
        if(high)solid('Door head',l,r,DOOR_H,h);
        p.box('Oak threshold',flat?(l+r)/2:x+width/2,.001,flat?z+dep/2:(l+r)/2,flat?r-l:width,.008,flat?dep:r-l,p.m.oak);
      } else if(high) {
        const sill=edge==='north'?1.04:(key==='living'?.65:.78), head=2.22, zz=z+dep/2;
        solid('Window wall below sill',l,r,0,sill); solid('Wall above window',l,r,head,h);
        for(const yy of [sill+.021,head-.021])p.box('Oak window track',(l+r)/2,yy,zz,r-l,.042,.070,p.m.oak);
        for(const xx of [l+.021,(l+r)/2,r-.021])p.box('Oak window frame',xx,(sill+head)/2,zz,.042,head-sill,.070,p.m.oak);
        p.box('Window glass',(l+r)/2,(sill+head)/2,zz,r-l-.05,head-sill-.05,.01,p.m.glass);
      } else {
        solid('Low window sill',l,r,0,.05);
        p.box('Oak window line',(l+r)/2,.06,z+dep/2,r-l,.02,.04,p.m.oak);
      }
      pos=r;
    }
    solid('Wall',pos,from+length,0,h);
  };

  const apertures=(edge)=>{
    const flat=edge==='north'||edge==='south', side={north:n,south:s,west:a,east:b}[edge];
    const doors=plan.doors.map(o=>o.threshold).filter(([x,z,w,d])=>flat?w>d&&(Math.abs(side-z)<.001||Math.abs(side-z-d)<.001):d>w&&(Math.abs(side-x)<.001||Math.abs(side-x-w)<.001));
    const windows=plan.windows.filter(([,z,,dep])=>flat&&(Math.abs(side-z)<.001||Math.abs(side-z-dep)<.001));
    const openings=[...doors.map(r=>[r,'door']),...windows.map(r=>[r,'window'])].map(([[x,z,w,d],kind])=>({lo:flat?x:z,hi:flat?x+w:z+d,kind}));
    // The utility and kitchen share an open edge; living opens into the hall.
    if(key==='utility'&&edge==='east')openings.push({lo:n,hi:s,kind:'open'});
    if(key==='kitchen'&&edge==='west')openings.push({lo:n,hi:1.49,kind:'open'});
    if(key==='kitchen'&&edge==='south')openings.push({lo:a,hi:4.43,kind:'open'});
    if(key==='living'&&edge==='east')openings.push({lo:n,hi:10.62,kind:'open'});
    for(const o of openings) if(o.kind==='open')o.kind='door';
    return openings;
  };
  span('north',a-t,n-t,w+2*t,t,apertures('north'));
  span('south',a-t,s,w+2*t,t,apertures('south'));
  span('west',a-t,n,t,d,apertures('west'));
  span('east',b,n,t,d,apertures('east'));
  if(key==='bath1'&&!elevated.includes('north'))p.box('Low WC service wall',5.465,.555,n-t/2,.65,1.11,t,p.m.plaster);

  furniture.updateWorldMatrix(true,true);
  const box=new THREE.Box3(), center=new THREE.Vector3();
  furniture.traverse(o=>{
    if(!o.isMesh)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).getCenter(center);
    if(center.x<a-.005||center.x>b+.005||center.z<n-.005||center.z>s+.005)return;
    const copy=o.clone(false);
    o.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);
    group.add(copy);
  });
  return group;
}
