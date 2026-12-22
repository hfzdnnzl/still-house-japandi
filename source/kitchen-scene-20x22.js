import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

RectAreaLightUniformsLib.init();


// -----------------------------------------------------------------------------
// KITCHEN 20 × 22 FT — DAPUR VIEW 2 · L-SHAPED JAPANDI KITCHEN
// 20 ft overall width × 22 ft overall depth: 10×22 main strip + 10×5 laundry wing; 270 sq ft; 12 ft ceiling. 7'-0" sink run,
// cooktop run along the right wall, 7'-0" x 2'-0" island closing the U,
// 3'-0" entry aisle on the left, 170 sq ft, 12'-0" ceiling.
// X: 0 = cooktop/right wall, W = entry/left wall.  Z: 0 = south/entry wall,
// L = north/window wall.  Y is up.  Units: metres.
// -----------------------------------------------------------------------------
const FT = 0.3048;
const IN = 0.0254;

export const DIM = {
  W: 10 * FT,
  L: 22 * FT,
  H: 12 * FT,
  WALL_T: 0.14,
  CAB_D: 24 * IN,
  CTOP_D: 25.2 * IN,
  CTOP_Y: 0.92,
  CTOP_TH: 0.04,
  BASE_TOP: 0.88,
  TOE: 0.10,
  TOP_W: 7 * FT,
  NOOK_X0: 7 * FT,
  NOOK_X1: 10 * FT,
  RUN_LOW_Z: 5 * FT,
  FRIDGE_Z0: 10 * FT,
  FRIDGE_Z1: 13 * FT,
  FRIDGE_ZC: 11.5 * FT,
  RANGE_Z0: 22 * FT - (2 * FT + 27 * IN + 30 * IN),
  RANGE_W: 30 * IN,
  ISLAND_X0: 0,
  ISLAND_X1: 7 * FT,
  ISLAND_Z0: 8 * FT,
  ISLAND_Z1: 10 * FT,
  ISLAND_BASE_Z0: 9 * FT,
  ISLAND_BASE_Z1: 10 * FT,
  ISLAND_TOP_D: 2 * FT,
  SINK_X: 3.5 * FT,
  SINK_HOLE_HALF: 33 * IN / 2,
  SINK_HOLE_Z0: 0,
  SINK_HOLE_Z1: 0,
  WIN_X0: 3.5 * FT - 2 * FT,
  WIN_X1: 3.5 * FT + 2 * FT,
  WIN_Y0: 0.92 + 1 * FT,
  WIN_Y1: 0.92 + 1 * FT + 5.8 * FT,
  DOOR_X0: 3.359,
  DOOR_X1: 4.169,
  WING_X0: 10 * FT,
  WING_X1: 20 * FT,
  WING_Z0: 17 * FT,
  ENTRY_X0: 7 * FT,
  ENTRY_X1: 10 * FT,
  ENTRY_H: 8 * FT,
  FRIDGE_X0: 7 * FT,
  FRIDGE_X1: 10 * FT,
  DOOR_H: 2.040,
  UPPER_BOTTOM: 1.48,
  UPPER_TOP: 2.50,
  UPPER_D: 0.34,
  NICHE_Y0: 0.92,
  NICHE_Y1: 1.50,
  MICRO_Y0: 1.50,
  MICRO_Y1: 1.96,
  NOOK_TOP: 12 * FT - 0.075,
};
DIM.BACK_FRONT_Z = DIM.L - DIM.CAB_D;
DIM.TOP_CTOP_FRONT_Z = DIM.L - DIM.CTOP_D;
DIM.RANGE_Z1 = DIM.RANGE_Z0 + DIM.RANGE_W;
DIM.RANGE_ZC = (DIM.RANGE_Z0 + DIM.RANGE_Z1) / 2;
DIM.SINK_HOLE_Z0 = DIM.L - DIM.CTOP_D + 0.085;
DIM.SINK_HOLE_Z1 = DIM.SINK_HOLE_Z0 + 0.43;
DIM.ISLAND_CX = (DIM.ISLAND_X0 + DIM.ISLAND_X1) / 2;
DIM.ISLAND_CZ = (DIM.ISLAND_Z0 + DIM.ISLAND_Z1) / 2;

export const COLORS = {
  plaster: 0xe2d8c9,
  ceiling: 0xeee7dc,
  oak: 0xc39b6d,
  oakLight: 0xd3b68f,
  oakDark: 0x72563a,
  cream: 0xe8e0d2,
  bronze: 0x3b322a,
  black: 0x1f211f,
  stone: 0xd7cfc0,
  paper: 0xf4ead8,
  sage: 0x7b8a70,
  sageDeep: 0x64735b,
  iron: 0x171817,
  charcoal: 0x242322,
};


// ---------- deterministic RNG ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w, h, draw, { srgb = true, repeat = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

function cloneTex(tex, rx = 1, ry = 1) {
  const t = tex.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

// -----------------------------------------------------------------------------
// Procedural texture library
// -----------------------------------------------------------------------------
function makeTextures(maxAniso = 8) {
  const rand = mulberry32(170017);

  // Large-format honed limestone tiles, 600 mm, warm greige.
  const floor = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#b9ae9e';
    ctx.fillRect(0, 0, w, h);
    const n = 2;
    const s = w / n;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const shift = (i + j) % 2 === 0 ? 0 : 7;
        const tone = 198 + Math.floor(rand() * 13) + shift;
        ctx.fillStyle = `rgb(${tone + 5},${tone - 1},${tone - 14})`;
        ctx.fillRect(i * s + 5, j * s + 5, s - 10, s - 10);
        // Soft mottling
        for (let k = 0; k < 175; k++) {
          const x = i * s + 8 + rand() * (s - 16);
          const y = j * s + 8 + rand() * (s - 16);
          const r = 2 + rand() * 20;
          const light = rand() > 0.55;
          ctx.fillStyle = light
            ? `rgba(255,248,234,${0.018 + rand() * 0.035})`
            : `rgba(103,88,70,${0.012 + rand() * 0.028})`;
          ctx.beginPath();
          ctx.ellipse(x, y, r, r * (0.35 + rand() * 0.6), rand() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
        // Fine veining
        for (let k = 0; k < 4; k++) {
          ctx.strokeStyle = `rgba(112,96,77,${0.06 + rand() * 0.05})`;
          ctx.lineWidth = 0.7 + rand() * 1.1;
          ctx.beginPath();
          let x = i * s + 15 + rand() * (s - 30);
          let y = j * s + 12;
          ctx.moveTo(x, y);
          for (let q = 0; q < 8; q++) {
            x += (rand() - 0.5) * 60;
            y += s / 8;
            ctx.lineTo(Math.max(i * s + 8, Math.min((i + 1) * s - 8, x)), y);
          }
          ctx.stroke();
        }
        // Subtle highlight at tile edge
        ctx.strokeStyle = 'rgba(255,250,240,0.22)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(i * s + 5.5, j * s + 5.5, s - 11, s - 11);
      }
    }
    // Grout
    ctx.strokeStyle = '#a79c8c';
    ctx.lineWidth = 7;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s, 0);
      ctx.lineTo(i * s, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * s);
      ctx.lineTo(w, i * s);
      ctx.stroke();
    }
    for (let k = 0; k < 18000; k++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(70,60,48,0.035)';
      ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 1.4, 1 + rand() * 1.4);
    }
  });
  floor.repeat.set(DIM.W / 1.2, DIM.L / 1.2);
  floor.anisotropy = maxAniso;

  // Soft limewash plaster
  const plaster = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e5dccf';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 360; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 25 + rand() * 95;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      if (rand() > 0.45) {
        g.addColorStop(0, `rgba(250,244,233,${0.035 + rand() * 0.055})`);
        g.addColorStop(1, 'rgba(250,244,233,0)');
      } else {
        g.addColorStop(0, `rgba(133,115,92,${0.022 + rand() * 0.035})`);
        g.addColorStop(1, 'rgba(133,115,92,0)');
      }
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.028)' : 'rgba(95,80,62,0.028)';
      ctx.fillRect(rand() * w, rand() * h, 1, 1);
    }
    // keep the limewash soft and even — just a whisper of cloudiness
    ctx.fillStyle = 'rgba(229,220,207,0.52)';
    ctx.fillRect(0, 0, w, h);
  });
  plaster.repeat.set(1.6, 1.6);
  plaster.anisotropy = maxAniso;

  // Honed quartz — delicate warm veining
  const quartz = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#eee9df';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 48; i++) {
      let x = -40 + rand() * (w + 80);
      let y = -40 + rand() * (h + 80);
      const steps = 3 + Math.floor(rand() * 6);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let q = 0; q < steps; q++) {
        const nx = x + (rand() - 0.38) * 220;
        const ny = y + (rand() - 0.5) * 80;
        ctx.bezierCurveTo(
          x + (nx - x) * 0.35 + (rand() - 0.5) * 60,
          y + (ny - y) * 0.2,
          x + (nx - x) * 0.7 + (rand() - 0.5) * 50,
          y + (ny - y) * 0.8,
          nx,
          ny
        );
        x = nx;
        y = ny;
      }
      const warm = rand() > 0.5;
      ctx.strokeStyle = warm
        ? `rgba(167,143,111,${0.055 + rand() * 0.07})`
        : `rgba(143,143,137,${0.04 + rand() * 0.055})`;
      ctx.lineWidth = 0.7 + rand() * 3.2;
      ctx.stroke();
    }
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(170,156,136,0.045)';
      ctx.fillRect(rand() * w, rand() * h, 1, 1);
    }
  });
  quartz.repeat.set(1, 1);
  quartz.anisotropy = maxAniso;

  // Handmade zellige / glazed square tile, 100 mm tile, 400 mm repeat.
  const zellige = canvasTex(768, 768, (ctx, w, h) => {
    ctx.fillStyle = '#cfc7b9';
    ctx.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    const palettes = [
      [234, 226, 212],
      [231, 224, 209],
      [239, 232, 219],
      [227, 223, 209],
      [235, 229, 215],
    ];
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const p = palettes[Math.floor(rand() * palettes.length)];
        const gr = 5;
        const x = i * s + gr;
        const y = j * s + gr;
        const tw = s - gr * 2;
        const g = ctx.createLinearGradient(x, y, x + tw, y + tw);
        const d = Math.floor(rand() * 12 - 6);
        g.addColorStop(0, `rgb(${Math.min(255, p[0] + 9 + d)},${Math.min(252, p[1] + 9 + d)},${Math.min(244, p[2] + 7 + d)})`);
        g.addColorStop(0.52, `rgb(${p[0] + d},${p[1] + d},${p[2] + d})`);
        g.addColorStop(1, `rgb(${p[0] - 8 + d},${p[1] - 8 + d},${p[2] - 8 + d})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        const rr = 9 + rand() * 5;
        ctx.roundRect(x, y, tw, tw, rr);
        ctx.fill();
        // Handmade waviness in the glaze
        for (let k = 0; k < 7; k++) {
          ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(135,146,131,0.09)';
          ctx.lineWidth = 2 + rand() * 5;
          ctx.beginPath();
          const yy = y + 15 + rand() * (tw - 30);
          ctx.moveTo(x + 16, yy);
          ctx.bezierCurveTo(
            x + tw * 0.35,
            yy + (rand() - 0.5) * 30,
            x + tw * 0.65,
            yy + (rand() - 0.5) * 30,
            x + tw - 16,
            yy + (rand() - 0.5) * 16
          );
          ctx.stroke();
        }
        // Catching light on top & left bevel
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(x + 1.3, y + 1.3, tw - 2.6, tw - 2.6, rr);
        ctx.stroke();
        if (rand() > 0.6) {
          const rg = ctx.createRadialGradient(x + tw * 0.4, y + tw * 0.25, 0, x + tw * 0.4, y + tw * 0.25, tw * 0.45);
          rg.addColorStop(0, 'rgba(255,255,255,0.18)');
          rg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = rg;
          ctx.fillRect(x, y, tw, tw);
        }
      }
    }
  });
  zellige.anisotropy = maxAniso;

  // White oak grain
  const oak = canvasTex(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#b88c5d');
    g.addColorStop(0.45, '#c2996b');
    g.addColorStop(1, '#ad8051');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 290; i++) {
      const y = rand() * h;
      const amp = 1.5 + rand() * 12;
      const freq = 0.004 + rand() * 0.012;
      const ph = rand() * 6;
      ctx.strokeStyle =
        rand() > 0.48
          ? `rgba(255,232,197,${0.035 + rand() * 0.09})`
          : `rgba(85,55,31,${0.035 + rand() * 0.11})`;
      ctx.lineWidth = 0.6 + rand() * 2.2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const yy = y + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 2.7 + ph) * amp * 0.25;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Occasional small knots
    for (let k = 0; k < 3; k++) {
      const x = 120 + rand() * (w - 240);
      const y = 80 + rand() * (h - 160);
      for (let r = 16; r > 2; r -= 3) {
        ctx.strokeStyle = `rgba(80,50,26,${0.06 + (16 - r) * 0.002})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 2.1, r * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  });
  oak.anisotropy = maxAniso;

  // Brushed stainless steel
  const brushed = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#cdd1d3';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const y = rand() * h;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(80,87,92,0.042)';
      ctx.lineWidth = 0.5 + rand();
      ctx.beginPath();
      ctx.moveTo(rand() * w * 0.5, y);
      ctx.lineTo(w * 0.5 + rand() * w * 0.5, y + (rand() - 0.5) * 2);
      ctx.stroke();
    }
  });
  brushed.repeat.set(1, 1);
  brushed.anisotropy = maxAniso;

  // Boucle upholstery for the stools
  const boucle = canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e6ddce';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      const x = rand() * w;
      const y = rand() * h;
      ctx.strokeStyle = rand() > 0.45 ? 'rgba(255,252,245,0.55)' : 'rgba(139,122,101,0.28)';
      ctx.lineWidth = 1 + rand() * 2.3;
      ctx.beginPath();
      ctx.arc(x, y, 1 + rand() * 3.4, rand() * 6, rand() * 6 + 2);
      ctx.stroke();
    }
  });
  boucle.repeat.set(3, 3);
  boucle.anisotropy = maxAniso;

  // Woven linen runner
  const linen = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d8ccb8';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255,249,235,0.22)' : 'rgba(105,86,63,0.12)';
      ctx.fillRect(0, y, w, 1.5);
    }
    for (let x = 0; x < w; x += 5) {
      ctx.fillStyle = x % 10 === 0 ? 'rgba(255,249,235,0.13)' : 'rgba(105,86,63,0.07)';
      ctx.fillRect(x, 0, 1.2, h);
    }
  });
  linen.repeat.set(3.4, 1.1);
  linen.anisotropy = maxAniso;

  // Outside garden — a soft, luminous painterly backdrop seen through the window
  const garden = canvasTex(1024, 1024, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#dbe8e9');
    sky.addColorStop(0.36, '#e9eee1');
    sky.addColorStop(0.62, '#b5c8a8');
    sky.addColorStop(1, '#6f8a63');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Out of focus foliage masses
    for (let i = 0; i < 95; i++) {
      const x = rand() * w;
      const y = h * 0.28 + rand() * h * 0.72;
      const r = 40 + rand() * 140;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const c =
        rand() > 0.52
          ? `${Math.floor(72 + rand() * 38)},${Math.floor(105 + rand() * 45)},${Math.floor(61 + rand() * 35)}`
          : `${Math.floor(132 + rand() * 35)},${Math.floor(154 + rand() * 35)},${Math.floor(108 + rand() * 30)}`;
      g.addColorStop(0, `rgba(${c},${0.26 + rand() * 0.32})`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Trunks
    for (let i = 0; i < 5; i++) {
      const x = 60 + rand() * (w - 120);
      ctx.strokeStyle = 'rgba(91,77,59,0.28)';
      ctx.lineWidth = 12 + rand() * 14;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.bezierCurveTo(x - 20, h * 0.65, x + 35, h * 0.45, x - 10, h * 0.25);
      ctx.stroke();
    }
    // Leaf flecks
    for (let i = 0; i < 280; i++) {
      const x = rand() * w;
      const y = h * 0.3 + rand() * h * 0.7;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(211,224,174,0.22)' : 'rgba(46,75,42,0.19)';
      ctx.beginPath();
      ctx.ellipse(x, y, 3 + rand() * 10, 1.5 + rand() * 4, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    const light = ctx.createRadialGradient(w * 0.68, h * 0.08, 10, w * 0.68, h * 0.08, h * 0.74);
    light.addColorStop(0, 'rgba(255,248,218,0.63)');
    light.addColorStop(1, 'rgba(255,248,218,0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
  });
  garden.anisotropy = maxAniso;

  // Soft woven jute for a slim runner in the work zone
  const jute = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b6a17e';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      ctx.fillStyle = 'rgba(67,49,27,0.13)';
      ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = 'rgba(240,224,194,0.16)';
      ctx.fillRect(0, y + 3, w, 3);
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,240,212,0.11)' : 'rgba(72,53,32,0.1)';
      const x = rand() * w;
      const y = rand() * h;
      ctx.fillRect(x, y, 10 + rand() * 22, 1.5);
    }
  });
  jute.repeat.set(1.2, 2.2);
  jute.anisotropy = maxAniso;

  // soft antiqued mirror glass — a pale, slightly hazy reflection of a bright room
  const mirror = canvasTex(512, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#95938d');
    bg.addColorStop(0.5, '#b9b4ab');
    bg.addColorStop(1, '#93958e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // diffuse reflected window
    for (let i = 0; i < 2; i++) {
      const gx = i === 0 ? 0.42 * w : 0.67 * w;
      const g = ctx.createRadialGradient(gx, 0.42 * h, 5, gx, 0.42 * h, 0.38 * w);
      g.addColorStop(0, 'rgba(255,249,230,0.76)');
      g.addColorStop(0.55, 'rgba(246,236,212,0.38)');
      g.addColorStop(1, 'rgba(233,222,200,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    // muted window bars, softened to stay painterly
    ctx.filter = 'blur(6px)';
    ctx.strokeStyle = 'rgba(86,85,78,0.28)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0.41 * w, 0.06 * h);
    ctx.lineTo(0.41 * w, 0.78 * h);
    ctx.moveTo(0.67 * w, 0.06 * h);
    ctx.lineTo(0.67 * w, 0.78 * h);
    ctx.moveTo(0.22 * w, 0.40 * h);
    ctx.lineTo(0.84 * w, 0.40 * h);
    ctx.stroke();
    ctx.filter = 'none';
    // hazy warm and cool reflections
    for (let i = 0; i < 22; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 26 + rand() * 90;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const light = rand() > 0.45;
      g.addColorStop(0, light ? `rgba(255,247,227,${0.05 + rand() * 0.08})` : `rgba(93,104,94,${0.035 + rand() * 0.055})`);
      g.addColorStop(1, light ? 'rgba(255,247,227,0)' : 'rgba(93,104,94,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // soft vignette
    const v = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.72);
    v.addColorStop(0, 'rgba(40,49,45,0)');
    v.addColorStop(1, 'rgba(40,49,45,0.22)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  });
  mirror.anisotropy = maxAniso;

  return { floor, plaster, quartz, zellige, oak, brushed, boucle, linen, garden, jute, mirror };
}

function makeMaterials(tex, maxAniso) {
  const std = (opts) => new THREE.MeshStandardMaterial(opts);
  const m = {};

  m.wall = std({ map: tex.plaster, color: 0xffffff, roughness: 0.96, metalness: 0 });
  m.ceiling = std({ map: tex.plaster, color: 0xf8f4ed, roughness: 0.97 });
  m.floor = std({ map: tex.floor, color: 0xede7de, roughness: 0.62, metalness: 0.02 });
  m.floorSlab = std({ color: 0xbcb1a0, roughness: 0.8 });
  m.baseboard = std({ color: 0xd8cebd, roughness: 0.7 });

  m.sage = std({ color: COLORS.sage, roughness: 0.54, metalness: 0.02 });
  m.sageDeep = std({ color: COLORS.sageDeep, roughness: 0.58, metalness: 0.02 });
  m.cream = std({ color: COLORS.cream, roughness: 0.52, metalness: 0.02 });
  m.hood = std({ map: tex.plaster, color: 0xf3eee5, roughness: 0.8 });
  m.toe = std({ color: 0x22211f, roughness: 0.65 });
  m.charcoal = std({ color: COLORS.charcoal, roughness: 0.42, metalness: 0.25 });
  m.iron = std({ color: COLORS.iron, roughness: 0.48, metalness: 0.45 });
  m.blackGlass = new THREE.MeshPhysicalMaterial({
    color: 0x0c0e10,
    roughness: 0.08,
    metalness: 0.35,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.5,
  });
  m.brass = std({ color: COLORS.brass, roughness: 0.26, metalness: 0.92, envMapIntensity: 1.1 });
  m.brassSoft = std({ color: 0xc19a65, roughness: 0.42, metalness: 0.72, envMapIntensity: 1.0 });
  m.steel = std({ map: tex.brushed, color: 0xf4f6f7, roughness: 0.3, metalness: 0.88, envMapIntensity: 1.15 });
  m.steelDark = std({ map: tex.brushed, color: 0x9da2a5, roughness: 0.36, metalness: 0.85, envMapIntensity: 1.0 });
  m.sinkSteel = std({ color: 0xbfc4c6, roughness: 0.24, metalness: 0.92, envMapIntensity: 1.2, side: THREE.DoubleSide });
  m.ovenGlass = new THREE.MeshPhysicalMaterial({
    color: 0x07090b,
    roughness: 0.06,
    metalness: 0.35,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.4,
  });
  m.counter = std({ map: tex.quartz, color: 0xe8e2d8, roughness: 0.26, metalness: 0.03, envMapIntensity: 0.7 });
  m.oak = std({ map: tex.oak, color: 0xffffff, roughness: 0.56, metalness: 0.02 });
  m.oakDark = std({ color: COLORS.oakDark, roughness: 0.63 });
  m.oakLight = std({ map: tex.oak, color: 0xf4e7d3, roughness: 0.6 });

  m.tileBase = {
    map: tex.zellige,
    roughness: 0.26,
    metalness: 0.02,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    bumpMap: tex.zellige,
    bumpScale: 0.006,
    envMapIntensity: 0.8,
  };

  m.boucle = std({ map: tex.boucle, color: 0xffffff, roughness: 0.96, bumpMap: tex.boucle, bumpScale: 0.016 });
  m.linen = std({ map: tex.linen, color: 0xffffff, roughness: 0.96 });
  m.jute = std({ map: tex.jute, color: 0xffffff, roughness: 0.96 });
  m.plate = std({ color: 0xe7dfd2, roughness: 0.42, side: THREE.DoubleSide });
  m.stoneware = std({ color: 0xd3c7b5, roughness: 0.62, side: THREE.DoubleSide });
  m.stonewareDark = std({ color: 0x6f746b, roughness: 0.55, side: THREE.DoubleSide });
  m.white = std({ color: 0xf4f0e8, roughness: 0.4, side: THREE.DoubleSide });
  m.soil = std({ color: 0x3e3127, roughness: 1 });
  m.leaf = std({ color: 0x506c4d, roughness: 0.82 });
  m.leafLight = std({ color: 0x7d946f, roughness: 0.82 });
  m.leafOlive = std({ color: 0x849785, roughness: 0.85 });
  m.lemon = std({ color: 0xe2b733, roughness: 0.48 });
  m.orange = std({ color: 0xdb8933, roughness: 0.48 });
  m.tomato = std({ color: 0xb9432e, roughness: 0.35 });
  m.pepperRed = std({ color: 0xc83925, roughness: 0.33 });
  m.pepperGreen = std({ color: 0x52763b, roughness: 0.36 });
  m.bread = std({ color: 0xb1783d, roughness: 0.85 });
  m.breadDark = std({ color: 0x7c4e24, roughness: 0.88 });

  m.glassClear = new THREE.MeshPhysicalMaterial({
    color: 0xe9f0f0,
    roughness: 0.06,
    metalness: 0.0,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
    envMapIntensity: 1.2,
    side: THREE.DoubleSide,
  });
  m.glassSmoke = new THREE.MeshPhysicalMaterial({
    color: 0xdde4e2,
    roughness: 0.05,
    metalness: 0.05,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    envMapIntensity: 1.3,
    side: THREE.DoubleSide,
  });
  m.glassGreen = new THREE.MeshPhysicalMaterial({
    color: 0x56724b,
    roughness: 0.1,
    metalness: 0.0,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
    envMapIntensity: 1.1,
    side: THREE.DoubleSide,
  });
  m.glassAmber = new THREE.MeshPhysicalMaterial({
    color: 0xaa6a27,
    roughness: 0.09,
    metalness: 0.0,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    envMapIntensity: 1.1,
    side: THREE.DoubleSide,
  });
  m.mirror = std({ map: tex.mirror, color: 0xece7dd, roughness: 0.14, metalness: 0.35, envMapIntensity: 0.9 });
  m.pendantGlass = std({
    color: 0xfff3df,
    emissive: 0xffcb8e,
    emissiveIntensity: 0.85,
    roughness: 0.28,
    metalness: 0.0,
    envMapIntensity: 0.7,
  });
  m.sconceShade = std({
    color: 0xf0e4ce,
    emissive: 0xffca83,
    emissiveIntensity: 0.45,
    roughness: 0.92,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });
  m.bulb = new THREE.MeshBasicMaterial({ color: 0xfff0d0, toneMapped: false });
  m.led = new THREE.MeshBasicMaterial({ color: 0xffe5bd, toneMapped: false });
  m.screen = new THREE.MeshBasicMaterial({ color: 0x8fcfc8, toneMapped: false });
  m.garden = new THREE.MeshBasicMaterial({ map: tex.garden, toneMapped: false, side: THREE.DoubleSide });
  m.leather = std({ color: 0x4c3a2c, roughness: 0.7 });
  return m;
}

// -----------------------------------------------------------------------------
// Geometry helpers
// -----------------------------------------------------------------------------
function shadow(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function addBounds(parent, name, x0, x1, y0, y1, z0, z1, mat, opts = {}) {
  const sx = x1 - x0;
  const sy = y1 - y0;
  const sz = z1 - z0;
  const geo =
    opts.radius && opts.radius > 0
      ? new RoundedBoxGeometry(sx, sy, sz, opts.segments ?? 3, Math.min(opts.radius, sx / 2.01, sy / 2.01, sz / 2.01))
      : new THREE.BoxGeometry(sx, sy, sz);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  if (opts.rotY) mesh.rotation.y = opts.rotY;
  if (opts.rotX) mesh.rotation.x = opts.rotX;
  if (opts.rotZ) mesh.rotation.z = opts.rotZ;
  shadow(mesh, opts.cast ?? true, opts.receive ?? true);
  parent.add(mesh);
  return mesh;
}

function addMesh(parent, name, geo, mat, x = 0, y = 0, z = 0, opts = {}) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  if (opts.rotX) mesh.rotation.x = opts.rotX;
  if (opts.rotY) mesh.rotation.y = opts.rotY;
  if (opts.rotZ) mesh.rotation.z = opts.rotZ;
  if (opts.scale) mesh.scale.set(...opts.scale);
  shadow(mesh, opts.cast ?? true, opts.receive ?? true);
  parent.add(mesh);
  return mesh;
}

function cylinderBetween(parent, name, a, b, radiusA, radiusB, mat, radial = 16) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const dir = end.clone().sub(start);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radiusB, radiusA, len, radial, 1, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.copy(start).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  shadow(mesh);
  parent.add(mesh);
  return mesh;
}

function addDisc(parent, name, radius, y, x, z, thickness, mat, segs = 40) {
  const geo = new THREE.CylinderGeometry(radius, radius, thickness, segs);
  return addMesh(parent, name, geo, mat, x, y, z);
}

function addTorus(parent, name, radius, tube, x, y, z, mat, opts = {}) {
  const geo = new THREE.TorusGeometry(radius, tube, opts.radialSeg ?? 12, opts.tubularSeg ?? 64, opts.arc ?? Math.PI * 2);
  const mesh = addMesh(parent, name, geo, mat, x, y, z, opts);
  return mesh;
}

function latheMesh(parent, name, profile, mat, x, y, z, opts = {}) {
  const pts = profile.map(([r, yy]) => new THREE.Vector2(r, yy));
  const geo = new THREE.LatheGeometry(pts, opts.segments ?? 40);
  return addMesh(parent, name, geo, mat, x, y, z, opts);
}

function group(parent, name) {
  const g = new THREE.Group();
  g.name = name;
  parent.add(g);
  return g;
}

// -----------------------------------------------------------------------------
// Shaker fronts & brass hardware
// -----------------------------------------------------------------------------
function addFront(parent, name, {
  w, h, mat, hardwareMat, style = 'shaker', handles = [], cx, cy, cz, rotY = 0,
}) {
  const g = new THREE.Group();
  g.name = name;
  const faceZ = style === 'slab' ? 0.022 : 0.015;

  if (style === 'slab') {
    const base = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.022, 2, 0.006), mat);
    base.name = `${name}-slab`;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);
  } else {
    const backing = addBounds(g, `${name}-panel`, -w / 2, w / 2, -h / 2, h / 2, -0.009, 0.009, mat);
    backing.castShadow = true;
    const railW = Math.min(0.058, w * 0.2);
    const railH = Math.min(0.058, h * 0.2);
    addBounds(g, `${name}-rail-l`, -w / 2, -w / 2 + railW, -h / 2, h / 2, 0.006, 0.015, mat);
    addBounds(g, `${name}-rail-r`, w / 2 - railW, w / 2, -h / 2, h / 2, 0.006, 0.015, mat);
    addBounds(g, `${name}-rail-b`, -w / 2 + railW, w / 2 - railW, -h / 2, -h / 2 + railH, 0.006, 0.015, mat);
    addBounds(g, `${name}-rail-t`, -w / 2 + railW, w / 2 - railW, h / 2 - railH, h / 2, 0.006, 0.015, mat);
  }

  for (const hnd of handles) {
    const hm = hnd.mat ?? hardwareMat;
    if (hnd.type === 'knob') {
      addMesh(
        g,
        `${name}-knob-stem`,
        new THREE.CylinderGeometry(0.007, 0.009, 0.025, 12),
        hm,
        hnd.x,
        hnd.y,
        faceZ + 0.0125,
        { rotX: Math.PI / 2 }
      );
      addMesh(g, `${name}-knob`, new THREE.SphereGeometry(0.019, 20, 14), hm, hnd.x, hnd.y, faceZ + 0.032);
    } else if (hnd.type === 'pullH' || hnd.type === 'pullV') {
      const len = hnd.len ?? 0.17;
      const horizontal = hnd.type === 'pullH';
      const barGeo = new THREE.CylinderGeometry(0.0085, 0.0085, len, 14);
      addMesh(
        g,
        `${name}-pull`,
        barGeo,
        hm,
        hnd.x,
        hnd.y,
        faceZ + 0.036,
        { rotZ: horizontal ? Math.PI / 2 : 0 }
      );
      for (const s of [-0.36, 0.36]) {
        addMesh(
          g,
          `${name}-pull-post`,
          new THREE.CylinderGeometry(0.006, 0.006, 0.03, 10),
          hm,
          hnd.x + (horizontal ? s * len : 0),
          hnd.y + (horizontal ? 0 : s * len),
          faceZ + 0.019,
          { rotX: Math.PI / 2 }
        );
      }
    }
  }
  g.position.set(cx, cy, cz);
  g.rotation.y = rotY;
  parent.add(g);
  return g;
}

function doubleDoor(parent, name, {
  width, height, cy, anchor, rotY, mat, hardwareMat, knobY = 0.065, margin = 0.004, gap = 0.006,
  style = 'shaker',
}) {
  const wDoor = (width - margin * 2 - gap) / 2;
  const axisX = Math.cos(rotY);
  const axisZ = -Math.sin(rotY);
  const res = [];
  for (const side of [-1, 1]) {
    const localX = side * (gap / 2 + wDoor / 2);
    res.push(
      addFront(parent, `${name}-${side < 0 ? 'a' : 'b'}`, {
        w: wDoor,
        h: height - margin * 2,
        mat,
        hardwareMat,
        style,
        handles: [{ type: 'knob', x: side < 0 ? wDoor / 2 - 0.055 : -wDoor / 2 + 0.055, y: -height / 2 + margin + knobY }],
        cx: anchor.cx + localX * axisX,
        cy,
        cz: anchor.cz + localX * axisZ,
        rotY,
      })
    );
  }
  return res;
}

function singleDoor(parent, name, {
  width, height, cy, anchor, rotY, mat, hardwareMat, knobX, knobY = 0.07, style = 'shaker', hndType = 'knob',
}) {
  return addFront(parent, name, {
    w: width,
    h: height,
    mat,
    hardwareMat,
    style,
    handles: hndType === 'knob'
      ? [{ type: 'knob', x: knobX, y: -height / 2 + knobY }]
      : [],
    cx: anchor.cx,
    cy,
    cz: anchor.cz,
    rotY,
  });
}

function drawerStack(parent, name, {
  anchor, rotY, bayWidth, y0, y1, mat, hardwareMat, gapY = 0.009, innerMarginX = 0.004,
  fractions = [0.29, 0.355, 0.355],
}) {
  const usable = y1 - y0 - gapY * (fractions.length - 1);
  let y = y0;
  const res = [];
  for (let i = fractions.length - 1; i >= 0; i--) {
    const h = usable * fractions[i];
    const cy = y + h / 2;
    res.push(
      addFront(parent, `${name}-drawer-${i + 1}`, {
        w: bayWidth - innerMarginX * 2,
        h,
        mat,
        hardwareMat,
        style: 'shaker',
        handles: [
          {
            type: 'pullH',
            x: 0,
            y: Math.min(h / 2 - 0.05, 0.04),
            len: Math.min(0.18, bayWidth * 0.42),
          },
        ],
        cx: anchor.cx,
        cy,
        cz: anchor.cz,
        rotY,
      })
    );
    y += h + gapY;
  }
  return res;
}




export function applyView(scene, root, lightGroup, viewName, width, height) {
  const specs = getViewSpecs();
  const spec = specs[viewName];
  if (!spec) throw new Error(`Unknown view: ${viewName}`);
  // restore visible defaults, then apply per-view hiding
  root.traverse((o) => {
    o.visible = true;
  });
  for (const name of spec.hide) {
    const obj = root.getObjectByName(name);
    if (obj) obj.visible = false;
  }
  const aspect = width / height;
  let camera;
  if (spec.type === 'ortho') {
    const halfH = spec.halfHeight * Math.max(1, spec.aspect / aspect);
    const halfW = halfH * aspect;
    camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 30);
    camera.position.set(...spec.position);
    camera.up.set(...(spec.up ?? [0, 1, 0]));
    camera.lookAt(new THREE.Vector3(...spec.target));
  } else {
    camera = new THREE.PerspectiveCamera(spec.fov, aspect, 0.035, 40);
    camera.position.set(...spec.position);
    camera.up.set(0, 1, 0);
    camera.lookAt(new THREE.Vector3(...spec.target));
  }
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  scene.updateMatrixWorld(true);
  return camera;
}


function makeTemperatureScreen(text) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 112;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0a0c0b';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#bce9dd';
  ctx.font = '600 72px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 60);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
}

function makeBowl(parent, name, { x, y, z, r = 0.1, h = 0.055, mat, segments = 48 }) {
  const pts = [
    [0.0, 0.0], [0.45, 0.0], [0.78, 0.22], [0.95, 0.62], [1.0, 0.90], [0.985, 1.0],
    [0.94, 1.0], [0.88, 0.75], [0.73, 0.34], [0.43, 0.12], [0.0, 0.12],
  ].map(([a, b]) => [a * r, b * h]);
  return latheMesh(parent, name, pts, mat, x, y, z, { segments });
}

function makePlatter(parent, name, { x, y, z, r = 0.14, h = 0.014, mat, segments = 48 }) {
  const pts = [
    [0.0, 0.0], [0.70, 0.0], [0.91, 0.26], [1.0, 0.78], [1.0, 1.0],
    [0.955, 1.0], [0.89, 0.77], [0.69, 0.31], [0.0, 0.21],
  ].map(([a, b]) => [a * r, b * h]);
  return latheMesh(parent, name, pts, mat, x, y, z, { segments });
}

function makePlateStack(parent, mats, name, x, y, z, count, r) {
  for (let i = 0; i < count; i++) {
    const yy = y + 0.005 + i * 0.0105;
    addMesh(parent, `${name}-plate`, new THREE.CylinderGeometry(r, r * 0.88, 0.0085, 44), mats.plate, x, yy, z);
    addTorus(parent, `${name}-rim`, r * 0.965, 0.0042, x, yy + 0.004, z, mats.plate, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 48, cast: false });
  }
}

function makeGlassJar(parent, mats, name, { x, y, z, r = 0.042, h = 0.15, fillMat, fill = 0.58, lidMat = mats.oak, glassMat }) {
  const g = group(parent, name);
  g.position.set(x, y, z);
  const glass = glassMat ?? mats.glassClear;
  addMesh(g, 'jar-glass', new THREE.CylinderGeometry(r * 0.96, r, h, 40, 1, true), glass, 0, h / 2, 0, { cast: false });
  addMesh(g, 'jar-base', new THREE.CylinderGeometry(r, r, 0.012, 36), glass, 0, 0.006, 0, { cast: false });
  addMesh(g, 'jar-fill', new THREE.CylinderGeometry(r * 0.83, r * 0.84, h * fill, 32), fillMat, 0, 0.012 + (h * fill) / 2, 0, { cast: false });
  // a few grains at an angle near the top of the fill
  const rng = mulberry32(Math.floor((x * 1000 + z * 700 + 32) % 100000));
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2;
    const rr = Math.sqrt(rng()) * r * 0.72;
    addMesh(g, 'jar-grain', new THREE.SphereGeometry(0.005 + rng() * 0.004, 8, 6), fillMat, Math.cos(a) * rr, 0.012 + h * fill + 0.003 + rng() * 0.005, Math.sin(a) * rr, { cast: false });
  }
  addMesh(g, 'jar-lid', new THREE.CylinderGeometry(r * 1.06, r * 1.04, 0.022, 40), lidMat, 0, h + 0.010, 0);
  addTorus(g, 'jar-lid-seal', r * 1.045, 0.0035, 0, h - 0.002, 0, mats.brassSoft, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 40, cast: false });
  return g;
}

function makeOilBottle(parent, mats, name, { x, y, z, scale = 1, glassMat, label = true, seed = 1 }) {
  const g = group(parent, name);
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  latheMesh(g, 'bottle-glass', [
    [0.0, 0.0], [0.027, 0.0], [0.034, 0.012], [0.034, 0.110], [0.030, 0.130],
    [0.019, 0.155], [0.013, 0.18], [0.013, 0.215], [0.017, 0.222], [0.013, 0.222],
  ], glassMat, 0, 0, 0, { segments: 36 });
  if (!mats.liquidOil) {
    mats.liquidOil = new THREE.MeshStandardMaterial({ color: 0x596022, roughness: 0.45, transparent: true, opacity: 0.82 });
    mats.liquidVinegar = new THREE.MeshStandardMaterial({ color: 0x3c2416, roughness: 0.45, transparent: true, opacity: 0.82 });
  }
  const liq = new THREE.MeshStandardMaterial({
    color: seed % 2 === 0 ? 0x4e2818 : 0x5d6126, roughness: 0.45, transparent: true, opacity: 0.86,
  });
  addMesh(g, 'bottle-liquid', new THREE.CylinderGeometry(0.029, 0.030, 0.108, 28), liq, 0, 0.066, 0, { cast: false });
  if (label) {
    addMesh(g, 'bottle-label', new THREE.CylinderGeometry(0.0345, 0.0345, 0.072, 36, 1, true), mats.cream, 0, 0.073, 0);
    addTorus(g, 'bottle-label-trim-top', 0.0346, 0.0018, 0, 0.109, 0, mats.brass, { rotX: Math.PI / 2, radialSeg: 6, tubularSeg: 36, cast: false });
    addTorus(g, 'bottle-label-trim-bottom', 0.0346, 0.0018, 0, 0.037, 0, mats.brass, { rotX: Math.PI / 2, radialSeg: 6, tubularSeg: 36, cast: false });
    addBounds(g, 'bottle-label-rule', -0.014, 0.014, 0.068, 0.071, 0.0335, 0.0352, mats.oakDark, { cast: false });
  }
  addMesh(g, 'bottle-neck-band', new THREE.CylinderGeometry(0.0145, 0.0145, 0.018, 28), mats.brass, 0, 0.219, 0);
  addMesh(g, 'bottle-pourer', new THREE.CylinderGeometry(0.004, 0.011, 0.035, 20), mats.brass, 0, 0.243, 0);
  addMesh(g, 'bottle-pourer-tip', new THREE.CylinderGeometry(0.0035, 0.0035, 0.010, 16), mats.charcoal, 0, 0.266, 0);
  return g;
}

function makeHerbPot(parent, mats, name, { x, y, z, scale = 0.7, potMat = mats.cream, seed = 7 }) {
  const g = group(parent, name);
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  latheMesh(g, 'herb-pot', [
    [0.0, 0.0], [0.034, 0.0], [0.044, 0.010], [0.050, 0.070], [0.052, 0.078],
    [0.049, 0.082], [0.043, 0.082], [0.040, 0.074], [0.0, 0.074],
  ], potMat, 0, 0, 0, { segments: 32 });
  addMesh(g, 'herb-soil', new THREE.CylinderGeometry(0.041, 0.041, 0.006, 28), mats.soil, 0, 0.074, 0, { cast: false });
  const rng = mulberry32(seed);
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2 + rng() * 0.6;
    const lean = 0.035 + rng() * 0.055;
    const h = 0.095 + rng() * 0.075;
    const end = new THREE.Vector3(Math.cos(ang) * lean, 0.076 + h, Math.sin(ang) * lean);
    const mid = new THREE.Vector3(Math.cos(ang) * lean * 0.42, 0.076 + h * 0.55, Math.sin(ang) * lean * 0.42);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.076, 0), mid, end]);
    addMesh(g, 'herb-stem', new THREE.TubeGeometry(curve, 10, 0.0035, 6, false), mats.leaf, 0, 0, 0);
    for (let k = 0; k < 3; k++) {
      const t = 0.42 + k * 0.25;
      const p = curve.getPoint(t);
      const side = k % 2 === 0 ? 1 : -1;
      const leaf = addMesh(
        g, 'herb-leaf', new THREE.SphereGeometry(1, 10, 7),
        k === 1 ? mats.leafLight : mats.leaf,
        p.x + side * 0.016, p.y + 0.005, p.z + (rng() - 0.5) * 0.018,
        { scale: [0.027 + rng() * 0.010, 0.005, 0.012 + rng() * 0.004] }
      );
      leaf.rotation.z = side * 0.45;
      leaf.rotation.y = ang + (rng() - 0.5) * 1.5;
    }
  }
  return g;
}

function makeEucalyptusVase(parent, mats, name, { x, y, z, scale = 0.85, seed = 19 }) {
  const g = group(parent, name);
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  latheMesh(g, 'eucalyptus-vase', [
    [0.0, 0.0], [0.040, 0.0], [0.055, 0.012], [0.068, 0.060], [0.070, 0.108],
    [0.050, 0.155], [0.026, 0.190], [0.026, 0.220], [0.032, 0.226], [0.024, 0.228],
    [0.021, 0.218], [0.021, 0.192], [0.043, 0.150], [0.060, 0.104], [0.052, 0.020], [0.0, 0.020],
  ], mats.stoneware, 0, 0, 0, { segments: 40 });
  const rng = mulberry32(seed);
  for (let b = 0; b < 3; b++) {
    const dir = (b - 1) * 0.55 + (rng() - 0.5) * 0.35;
    const tip = new THREE.Vector3(Math.sin(dir) * (0.15 + rng() * 0.06), 0.57 + b * 0.055 + rng() * 0.06, (rng() - 0.5) * 0.15 + (b - 1) * 0.025);
    const mid = new THREE.Vector3(tip.x * 0.36, 0.40, tip.z * 0.35);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.20, 0), mid, tip]);
    addMesh(g, 'eucalyptus-stem', new THREE.TubeGeometry(curve, 22, 0.0032, 6, false), mats.oakDark, 0, 0, 0);
    for (let k = 0; k < 7; k++) {
      const t = 0.34 + k * 0.105;
      const p = curve.getPoint(t);
      const side = k % 2 === 0 ? 1 : -1;
      const leaf = addMesh(
        g, 'eucalyptus-leaf', new THREE.SphereGeometry(1, 10, 6),
        k % 3 === 0 ? mats.leaf : mats.leafOlive,
        p.x + side * 0.022, p.y + (rng() - 0.5) * 0.008, p.z + (rng() - 0.5) * 0.025,
        { scale: [0.020 + rng() * 0.010, 0.0035, 0.024 + rng() * 0.011] }
      );
      leaf.rotation.z = side * 0.55;
      leaf.rotation.y = dir + (rng() - 0.5) * 1.7;
    }
  }
  return g;
}

function makeKnife(parent, mats, name, { x, y, z, rotY = 0 }) {
  const g = group(parent, name);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  // blade points toward -Z, handle toward +Z
  const shape = new THREE.Shape();
  shape.moveTo(-0.011, 0.0);
  shape.lineTo(0.012, 0.0);
  shape.lineTo(0.012, -0.142);
  shape.quadraticCurveTo(0.006, -0.185, -0.005, -0.198);
  shape.quadraticCurveTo(-0.011, -0.158, -0.011, -0.12);
  shape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.003, bevelEnabled: false, curveSegments: 8 });
  bladeGeo.rotateX(Math.PI / 2);
  addMesh(g, 'knife-blade', bladeGeo, mats.steel, 0, 0.004, 0);
  addMesh(g, 'knife-handle', new RoundedBoxGeometry(0.023, 0.020, 0.105, 4, 0.010), mats.charcoal, 0, 0.011, 0.050);
  for (const rz of [0.022, 0.078]) {
    addMesh(g, 'knife-rivet', new THREE.CylinderGeometry(0.0028, 0.0028, 0.021, 10), mats.brass, 0, 0.012, rz, { cast: false });
  }
  return g;
}

function makeSpoon(parent, mats, name, { x, y, z, rotY = 0, mat = mats.brass, scale = 1 }) {
  const g = group(parent, name);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);
  cylinderBetween(g, 'spoon-handle', [0, 0.007, 0.095], [0, 0.006, 0.0], 0.0045, 0.0055, mat, 12);
  addMesh(g, 'spoon-bowl', new THREE.SphereGeometry(1, 18, 10), mat, 0, 0.006, -0.032, { scale: [0.020, 0.0055, 0.031] });
  return g;
}

function makeUtensilCrock(parent, mats, name, { x, y, z, seed = 29 }) {
  const g = group(parent, name);
  g.position.set(x, y, z);
  latheMesh(g, 'crock-body', [
    [0.0, 0.0], [0.057, 0.0], [0.068, 0.012], [0.070, 0.155], [0.074, 0.165],
    [0.068, 0.168], [0.062, 0.158], [0.060, 0.020], [0.0, 0.020],
  ], mats.stoneware, 0, 0, 0, { segments: 40 });
  const rng = mulberry32(seed);
  const tops = [
    [0.036, 0.36, -0.022], [-0.030, 0.39, 0.028], [0.012, 0.43, 0.036], [-0.044, 0.35, -0.028],
  ];
  const matsArr = [mats.oak, mats.oak, mats.oakDark, mats.oakLight];
  for (let i = 0; i < tops.length; i++) {
    const [tx, ty, tz] = tops[i];
    cylinderBetween(g, 'utensil-handle', [tx * 0.18, 0.13, tz * 0.18], [tx, ty, tz], 0.0075, 0.009, matsArr[i], 12);
    if (i === 2) {
      const head = addMesh(g, 'utensil-spatula', new RoundedBoxGeometry(0.062, 0.012, 0.082, 4, 0.018), matsArr[i], tx + 0.012, ty + 0.022, tz, {});
      head.rotation.set(0.18, 0.4, 0.3);
    } else {
      const head = addMesh(g, 'utensil-spoon-head', new THREE.SphereGeometry(1, 18, 10), matsArr[i], tx + (i % 2 === 0 ? 0.014 : -0.014), ty + 0.012, tz + (i > 1 ? 0.005 : -0.004), { scale: [0.032, 0.008, 0.044] });
      head.rotation.set(0.15, rng() * 0.4, i % 2 === 0 ? 0.25 : -0.25);
    }
  }
  return g;
}

function makeCounterStool(parent, mats, x, z, rot = 0) {
  const g = group(parent, 'counter-stool');
  g.position.set(x, 0, z);
  g.rotation.y = rot;

  // Upholstered seat: an oval bouclé cushion on an oak ring
  const cushionGeo = new THREE.CylinderGeometry(0.205, 0.225, 0.09, 48, 2, false);
  cushionGeo.scale(1, 1, 0.90);
  addMesh(g, 'stool-boucle-cushion', cushionGeo, mats.boucle, 0, 0.648, 0);
  const underGeo = new THREE.CylinderGeometry(0.195, 0.202, 0.026, 40, 1, false);
  underGeo.scale(1, 1, 0.90);
  addMesh(g, 'stool-oak-seat-ring', underGeo, mats.oak, 0, 0.592, 0);
  // piping around the lower edge of the cushion
  const piping = addTorus(g, 'stool-upholstery-piping', 0.219, 0.0065, 0, 0.606, 0, mats.cream, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 56, cast: false });
  piping.scale.z = 0.90;

  // Four splayed solid oak legs
  const legTops = [
    [-0.135, 0.585, -0.105], [0.135, 0.585, -0.105],
    [-0.135, 0.585, 0.105], [0.135, 0.585, 0.105],
  ];
  const legFeet = [
    [-0.185, 0.0, -0.155], [0.185, 0.0, -0.155],
    [-0.185, 0.0, 0.155], [0.185, 0.0, 0.155],
  ];
  for (let i = 0; i < 4; i++) {
    cylinderBetween(g, 'stool-leg', legFeet[i], legTops[i], 0.012, 0.019, mats.oak, 16);
  }
  // Brass footrest ring
  const ringGeo = new THREE.TorusGeometry(0.168, 0.008, 10, 56);
  ringGeo.scale(1, 0.88, 1);
  addMesh(g, 'stool-brass-footrest', ringGeo, mats.brass, 0, 0.235, 0, { rotX: Math.PI / 2 });
  // little brass ferrules at the feet
  for (const foot of legFeet) {
    addMesh(g, 'stool-foot-ferrule', new THREE.CylinderGeometry(0.0145, 0.013, 0.024, 16), mats.brassSoft, foot[0], 0.012, foot[2]);
  }

  // Curved upholstered backrest arching around the +Z side (away from island)
  const pts = [];
  const N = 15;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI;
    pts.push(new THREE.Vector3(0.212 * Math.cos(a), 0.842 + 0.048 * Math.sin(a), 0.085 + 0.15 * Math.sin(a)));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  addMesh(g, 'stool-boucle-backrest', new THREE.TubeGeometry(curve, 42, 0.043, 14, false), mats.boucle);
  addMesh(g, 'stool-backrest-cap-w', new THREE.SphereGeometry(0.043, 18, 12), mats.boucle, pts[0].x, pts[0].y, pts[0].z);
  addMesh(g, 'stool-backrest-cap-e', new THREE.SphereGeometry(0.043, 18, 12), mats.boucle, pts[N].x, pts[N].y, pts[N].z);
  // Oak uprights from the seat ring to the ends of the backrest
  cylinderBetween(g, 'stool-back-upright-w', [-0.12, 0.605, 0.075], [pts[0].x, pts[0].y - 0.026, pts[0].z], 0.016, 0.017, mats.oak, 14);
  cylinderBetween(g, 'stool-back-upright-e', [0.12, 0.605, 0.075], [pts[N].x, pts[N].y - 0.026, pts[N].z], 0.016, 0.017, mats.oak, 14);
}


// =============================================================================
// KITCHEN — DAPUR VIEW 2 · 20 × 22 FT L-SHAPED JAPANDI KITCHEN
// =============================================================================
export function getViewSpecs() {
  const hideOpen = ['ceilingGroup', 'southWallGroup', 'pendantGroup', 'hallGroup'];
  return {
    overview: {
      type: 'perspective', fov: 33, aspect: 1.42,
      position: [2.90, 9.30, -10.80], target: [2.35, 1.25, 3.20], hide: hideOpen,
    },
    kitchen: {
      type: 'perspective', fov: 64, aspect: 1.5,
      position: [2.30, 1.63, 0.38], target: [1.72, 1.28, 5.30], hide: [],
    },
    laundry: {
      type: 'perspective', fov: 76, aspect: 1.4,
      position: [3.62, 1.58, 5.50], target: [5.24, 1.30, 6.08], hide: [],
    },
    entrance: {
      type: 'perspective', fov: 66, aspect: 1.4,
      position: [2.58, 1.58, 3.20], target: [2.58, 1.08, 0.02], hide: [],
    },
    cooktop: {
      type: 'perspective', fov: 64, aspect: 1.25,
      position: [1.95, 1.61, 3.86], target: [0.22, 1.36, 5.07], hide: [],
    },
    appliances: {
      type: 'perspective', fov: 62, aspect: 1.25,
      position: [1.92, 1.58, 4.22], target: [0.30, 1.34, 4.95], hide: [],
    },
    island: {
      type: 'perspective', fov: 62, aspect: 1.5,
      position: [2.30, 1.60, 4.44], target: [1.37, 1.29, 2.10], hide: [],
    },
    dining: {
      type: 'perspective', fov: 62, aspect: 1.5,
      position: [2.62, 1.62, 3.25], target: [1.15, 1.12, 0.80], hide: [],
    },
    techPlan: {
      type: 'ortho', aspect: 6.096 / 6.7056,
      position: [3.048, 11.6, 3.3528], target: [3.048, 0, 3.3528], up: [0, 0, 1], halfHeight: 3.50,
      hide: ['ceilingGroup', 'southWallGroup', 'pendantGroup', 'hallGroup', 'decorGroup', 'lightingFixtures'],
    },
    techEast: {
      type: 'ortho', aspect: 1500 / 900,
      position: [2.95, 1.85, 3.3528], target: [0, 1.85, 3.3528], up: [0, 1, 0], halfHeight: 2.20,
      hide: ['ceilingGroup', 'southWallGroup', 'pendantGroup', 'hallGroup', 'decorGroup', 'fridgeGroup', 'windowGroup', 'sinkGroup', 'lightingFixtures'],
    },
    techNorth: {
      type: 'ortho', aspect: 1500 / 800,
      position: [3.048, 1.85, -6.0], target: [3.048, 1.85, 6.0], up: [0, 1, 0], halfHeight: 1.95,
      hide: ['ceilingGroup', 'southWallGroup', 'pendantGroup', 'hallGroup', 'decorGroup', 'islandGroup', 'diningGroup', 'rangeGroup', 'hoodGroup', 'smallAppliances', 'lightingFixtures', 'upperCabinets'],
    },
    plan: {
      type: 'ortho', aspect: 6.096 / 6.7056,
      position: [3.048, 11.6, 3.3528], target: [3.048, 0, 3.3528],
      up: [0, 0, 1], halfHeight: 3.72, hide: hideOpen,
    },
  };
}

// ---------- Japanese / Scandinavian extra textures ----------
function makeJapandiExtras(maxAniso) {
  const rand = mulberry32(20261222);

  // Vertical finger / kit-kat tiles: 50 × 200 mm, 400 mm repeat block.
  const kitkat = canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#c9c0b1';
    ctx.fillRect(0, 0, w, h);
    const cols = 8;
    const rows = 2;
    const tw = w / cols;
    const th = h / rows;
    for (let i = 0; i < cols; i++) {
      const off = (i % 2 === 0 ? 0 : -th / 2);
      for (let j = -1; j <= rows; j++) {
        const x = i * tw + 5;
        const y = j * th + off + 6;
        const ww = tw - 10;
        const hh = th - 12;
        const v = Math.floor(rand() * 12 - 6);
        const r = 230 + v, g = 222 + v, b = 208 + v;
        const grad = ctx.createLinearGradient(x, y, x + ww, y + hh);
        grad.addColorStop(0, `rgb(${r + 7},${g + 7},${b + 5})`);
        grad.addColorStop(0.48, `rgb(${r},${g},${b})`);
        grad.addColorStop(1, `rgb(${r - 8},${g - 8},${b - 7})`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, ww, hh, 12);
        ctx.fill();
        // handmade clay ripples running down each tile
        for (let k = 0; k < 5; k++) {
          const sx = x + 14 + rand() * (ww - 28);
          ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,252,241,0.19)' : 'rgba(127,113,94,0.12)';
          ctx.lineWidth = 2 + rand() * 4;
          ctx.beginPath();
          ctx.moveTo(sx, y + 18);
          ctx.bezierCurveTo(sx + (rand() - 0.5) * 18, y + hh * 0.35, sx + (rand() - 0.5) * 22, y + hh * 0.72, sx + (rand() - 0.5) * 12, y + hh - 18);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,253,245,0.54)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(x + 1.5, y + 1.5, ww - 3, hh - 3, 11);
        ctx.stroke();
        // tiny flecks and iron spots in the clay
        for (let k = 0; k < 15; k++) {
          ctx.fillStyle = rand() > 0.5 ? 'rgba(104,87,65,0.12)' : 'rgba(255,252,240,0.2)';
          ctx.beginPath();
          ctx.arc(x + 10 + rand() * (ww - 20), y + 10 + rand() * (hh - 20), 0.8 + rand() * 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // keep grout quiet — a continuous clay-grey joint
    for (const x of [0, w]) { ctx.fillStyle = 'rgba(190,180,164,0.3)'; ctx.fillRect(x - 2, 0, 4, h); }
  });
  kitkat.anisotropy = maxAniso;

  // Washi paper — fibrous, soft, warm.
  const washi = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f2e8d6';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 720; i++) {
      const x = rand() * w, y = rand() * h;
      const len = 18 + rand() * 90;
      const ang = rand() * Math.PI;
      ctx.strokeStyle = rand() > 0.5 ? `rgba(255,251,239,${0.08 + rand() * 0.18})` : `rgba(143,123,93,${0.035 + rand() * 0.085})`;
      ctx.lineWidth = 0.5 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(ang) * len * 0.5 + (rand() - 0.5) * 14, y + Math.sin(ang) * len * 0.5 + (rand() - 0.5) * 14, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
    for (let i = 0; i < 32; i++) {
      ctx.strokeStyle = `rgba(255,255,250,${0.07 + rand() * 0.1})`;
      ctx.lineWidth = 1.4 + rand();
      ctx.beginPath();
      ctx.moveTo(0, rand() * h);
      ctx.bezierCurveTo(w * 0.3, rand() * h, w * 0.7, rand() * h, w, rand() * h);
      ctx.stroke();
    }
  });
  washi.anisotropy = maxAniso;

  // Soft, painterly garden outlook — ferns, bamboo and a hint of maple.
  const gardenJ = canvasTex(1024, 1400, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#dbe2dd');
    sky.addColorStop(0.3, '#e7e9dd');
    sky.addColorStop(0.56, '#b8c5a7');
    sky.addColorStop(1, '#6f8060');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // hazy background foliage
    for (let i = 0; i < 75; i++) {
      const x = rand() * w, y = h * 0.25 + rand() * h * 0.75, r = 50 + rand() * 170;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const tone = rand() > 0.45
        ? `${Math.floor(72 + rand() * 35)},${Math.floor(101 + rand() * 40)},${Math.floor(61 + rand() * 35)}`
        : `${Math.floor(133 + rand() * 35)},${Math.floor(151 + rand() * 30)},${Math.floor(106 + rand() * 30)}`;
      g.addColorStop(0, `rgba(${tone},${0.2 + rand() * 0.26})`);
      g.addColorStop(1, `rgba(${tone},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // bamboo culms on the left and far right
    function bamboo(bx, width, lean, alpha) {
      for (let seg = 0; seg < 7; seg++) {
        const y0 = h * (1 - seg / 7), y1 = h * (1 - (seg + 0.92) / 7);
        ctx.strokeStyle = `rgba(${104 + seg * 4},${121 + seg * 3},${78 + seg * 3},${alpha})`;
        ctx.lineWidth = width - seg * 0.7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx + lean * seg + 8, y0);
        ctx.lineTo(bx + lean * (seg + 0.92) - 5, y1);
        ctx.stroke();
        ctx.strokeStyle = `rgba(69,80,53,${alpha * 0.8})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + lean * seg - width / 2, y0 - 8);
        ctx.lineTo(bx + lean * seg + width / 2, y0 - 8);
        ctx.stroke();
        for (let l = 0; l < 3; l++) {
          const lx = bx + lean * (seg + 0.3) + (l % 2 === 0 ? 1 : -1) * (36 + rand() * 42);
          const ly = y1 + 32 + rand() * 80;
          ctx.fillStyle = `rgba(${86 + rand() * 30},${111 + rand() * 30},${68 + rand() * 25},${alpha})`;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate((l % 2 === 0 ? 0.6 : -0.6) + (rand() - 0.5) * 0.5);
          ctx.beginPath();
          ctx.ellipse(0, 0, 46 + rand() * 24, 8 + rand() * 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
    bamboo(w * 0.13, 16, 18, 0.55);
    bamboo(w * 0.24, 11, -12, 0.44);
    bamboo(w * 0.87, 13, -22, 0.5);
    // soft maple boughs with muted autumn and green leaves
    for (let b = 0; b < 4; b++) {
      let x = w * (0.58 + b * 0.08), y = h * 0.31 + b * 22;
      ctx.strokeStyle = 'rgba(89,74,56,0.42)';
      ctx.lineWidth = 9 - b;
      ctx.beginPath();
      ctx.moveTo(w * 0.96, h * 0.2);
      ctx.bezierCurveTo(w * 0.82, h * 0.3, w * 0.7, h * 0.34, x, y + 80);
      ctx.stroke();
      for (let k = 0; k < 28; k++) {
        const lx = x + (rand() - 0.5) * 260, ly = y + rand() * 210;
        ctx.fillStyle = rand() > 0.76
          ? `rgba(172,110,66,${0.25 + rand() * 0.2})`
          : (rand() > 0.5 ? `rgba(128,150,103,${0.26 + rand() * 0.22})` : `rgba(84,112,75,${0.24 + rand() * 0.2})`);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rand() * Math.PI);
        ctx.beginPath();
        ctx.ellipse(0, 0, 12 + rand() * 14, 4 + rand() * 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    // bright overcast light from upper right
    const light = ctx.createRadialGradient(w * 0.66, h * 0.06, 20, w * 0.66, h * 0.06, h * 0.7);
    light.addColorStop(0, 'rgba(255,248,223,0.52)');
    light.addColorStop(1, 'rgba(255,248,223,0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
    // lower garden depth
    const floor = ctx.createLinearGradient(0, h * 0.75, 0, h);
    floor.addColorStop(0, 'rgba(67,82,55,0)');
    floor.addColorStop(1, 'rgba(57,72,48,0.48)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.75, w, h * 0.25);
  });
  gardenJ.anisotropy = maxAniso;

  // A quiet sumi-e ensō for the corridor wall art.
  const enso = canvasTex(768, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#eee6d8';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) {
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,252,244,0.24)' : 'rgba(130,111,86,0.05)';
      ctx.lineWidth = 0.5 + rand() * 1.5;
      const y = rand() * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + (rand() - 0.5) * 30, w * 0.6, y + (rand() - 0.5) * 35, w, y + (rand() - 0.5) * 20);
      ctx.stroke();
    }
    // textured ink ring, deliberately broken at the bottom right
    const cx = w * 0.5, cy = h * 0.48, R = w * 0.27;
    const steps = 156;
    for (let pass = 0; pass < 28; pass++) {
      const off = (rand() - 0.5) * 36;
      const rr = R + off * 0.34;
      const start = 0.48 + rand() * 0.15, end = Math.PI * 2 - 0.36 - rand() * 0.15;
      ctx.strokeStyle = `rgba(${45 + Math.floor(rand() * 26)},${44 + Math.floor(rand() * 22)},${40 + Math.floor(rand() * 18)},${0.08 + rand() * 0.15})`;
      ctx.lineWidth = 3 + rand() * 9;
      ctx.beginPath();
      for (let s = 0; s <= 70; s++) {
        const a = start + (end - start) * (s / 70);
        const jitter = (rand() - 0.5) * 9 + off;
        const x = cx + Math.cos(a) * (rr + jitter);
        const y = cy + Math.sin(a) * (rr + jitter) * 0.96;
        if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // dry-brush streaks at the tail
    for (let i = 0; i < 11; i++) {
      ctx.strokeStyle = `rgba(55,53,47,${0.1 + rand() * 0.1})`;
      ctx.lineWidth = 1 + rand() * 2.3;
      ctx.beginPath();
      ctx.ellipse(cx + R * 0.62, cy + R * 0.73, 40 + rand() * 32, 7 + rand() * 7, 0.6 + rand() * 0.5, 0, Math.PI * 1.15);
      ctx.stroke();
    }
    // tiny vermilion seal
    ctx.fillStyle = 'rgba(157,72,54,0.74)';
    ctx.fillRect(w * 0.73, h * 0.75, 52, 52);
    ctx.strokeStyle = 'rgba(240,225,210,0.8)';
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.73 + 10, h * 0.75 + 10, 32, 32);
    ctx.beginPath();
    ctx.moveTo(w * 0.73 + 26, h * 0.75 + 15);
    ctx.lineTo(w * 0.73 + 26, h * 0.75 + 37);
    ctx.moveTo(w * 0.73 + 17, h * 0.75 + 26);
    ctx.lineTo(w * 0.73 + 35, h * 0.75 + 26);
    ctx.stroke();
  });
  enso.anisotropy = maxAniso;

  // Pale white-oak grain for the Japandi millwork.
  const oakPale = canvasTex(1024, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#cbb493');
    g.addColorStop(0.48, '#d4be9f');
    g.addColorStop(1, '#c6ad8c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 250; i++) {
      const y = rand() * h;
      const amp = 1 + rand() * 8;
      const freq = 0.004 + rand() * 0.010;
      const ph = rand() * 6;
      ctx.strokeStyle = rand() > 0.5
        ? `rgba(255,247,231,${0.035 + rand() * 0.075})`
        : `rgba(97,77,53,${0.025 + rand() * 0.07})`;
      ctx.lineWidth = 0.5 + rand() * 1.7;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const yy = y + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 2.4 + ph) * amp * 0.24;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    for (let k = 0; k < 2; k++) {
      const x = 140 + rand() * (w - 280), y = 90 + rand() * (h - 180);
      for (let r = 13; r > 2; r -= 3) {
        ctx.strokeStyle = `rgba(97,72,45,${0.035 + (13 - r) * 0.002})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 2.2, r * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 850; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(248,235,214,0.2)' : 'rgba(112,88,60,0.10)';
      ctx.fillRect(rand() * w, rand() * h, 8 + rand() * 28, 1);
    }
  });
  oakPale.anisotropy = maxAniso;

  return { kitkat, washi, gardenJ, enso, oakPale };
}

function makeJapandiMaterials(tex, maxAniso) {
  const m = makeMaterials(tex, maxAniso);
  const std = (opts) => new THREE.MeshStandardMaterial(opts);

  // Warm mineral surfaces
  m.wall = std({ map: tex.plaster, color: 0xfbf6ed, roughness: 0.97 });
  m.ceiling = std({ map: tex.plaster, color: 0xf6f0e6, roughness: 0.98 });
  m.floor = std({ map: tex.floor, color: 0xe8dfd2, roughness: 0.72, metalness: 0.01 });
  m.floorSlab = std({ color: 0xb9ae9c, roughness: 0.82 });
  m.baseboard = std({ color: 0xd7cbb9, roughness: 0.75 });
  m.counter = std({ map: tex.quartz, color: 0xcfc5b5, roughness: 0.5, metalness: 0.01, envMapIntensity: 0.45 });
  m.hood = std({ map: tex.plaster, color: 0xe9dfcf, roughness: 0.9 });

  // Timber + paint
  m.oak = std({ map: cloneTex(tex.oakPale, 1.2, 1.2), color: 0xf4e8d5, roughness: 0.64, metalness: 0.01 });
  m.oakBase = std({ map: cloneTex(tex.oakPale, 1.6, 1.6), color: 0xf1e3cd, roughness: 0.64, metalness: 0.01 });
  m.oakLight = std({ map: cloneTex(tex.oakPale, 1.4, 1.4), color: 0xf8efe0, roughness: 0.67, metalness: 0.01 });
  m.oakDark = std({ color: 0x68523d, roughness: 0.72 });
  m.reedBacking = std({ color: 0x4d3b2c, roughness: 0.78 });
  m.cream = std({ color: 0xe7dfd1, roughness: 0.58, metalness: 0.01 });
  m.creamUpper = m.cream;
  m.charcoal = std({ color: 0x28241f, roughness: 0.5, metalness: 0.2 });
  m.iron = std({ color: 0x1e201e, roughness: 0.48, metalness: 0.4 });
  m.toe = std({ color: 0x171714, roughness: 0.62 });
  m.steel = std({ map: tex.brushed, color: 0xe9e7e1, roughness: 0.35, metalness: 0.86, envMapIntensity: 1.0 });
  m.steelDark = std({ map: tex.brushed, color: 0x8d8a83, roughness: 0.4, metalness: 0.82, envMapIntensity: 0.85 });
  m.sinkSteel = std({ color: 0xb7b6ae, roughness: 0.32, metalness: 0.88, envMapIntensity: 1.0, side: THREE.DoubleSide });

  // Dark, quiet metals replace the bright brass of v1
  m.bronze = std({ color: 0x382f28, roughness: 0.38, metalness: 0.76, envMapIntensity: 0.85 });
  m.brass = m.bronze;
  m.brassSoft = std({ color: 0x5a4636, roughness: 0.46, metalness: 0.58, envMapIntensity: 0.8 });
  m.blackMatte = std({ color: 0x1b1d1b, roughness: 0.58, metalness: 0.3 });
  m.ovenGlass = new THREE.MeshPhysicalMaterial({
    color: 0x07090b, roughness: 0.06, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.25,
  });
  m.blackGlass = m.ovenGlass;

  // Vertical finger-tile backsplash
  m.kitkatBase = {
    map: tex.kitkat, bumpMap: tex.kitkat, bumpScale: 0.007, roughness: 0.56, metalness: 0.01,
    clearcoat: 0.12, clearcoatRoughness: 0.48, envMapIntensity: 0.55,
  };

  // Textiles, ceramics, paper
  m.boucle = std({ map: tex.boucle, color: 0xe4d9c7, roughness: 0.97, bumpMap: tex.boucle, bumpScale: 0.016 });
  m.linen = std({ map: tex.linen, color: 0xdccdb6, roughness: 0.97 });
  m.jute = std({ map: tex.jute, color: 0xd9c7a4, roughness: 0.97 });
  m.plate = std({ color: 0xe3dacb, roughness: 0.5, side: THREE.DoubleSide });
  m.stoneware = std({ color: 0xb9ad9a, roughness: 0.68, side: THREE.DoubleSide });
  m.stonewareDark = std({ color: 0x5b5c52, roughness: 0.62, side: THREE.DoubleSide });
  m.white = std({ color: 0xebe5d9, roughness: 0.48, side: THREE.DoubleSide });
  m.clay = std({ color: 0xa58d76, roughness: 0.7, side: THREE.DoubleSide });
  m.leaf = std({ color: 0x4d6447, roughness: 0.86 });
  m.leafLight = std({ color: 0x80936e, roughness: 0.86 });
  m.leafOlive = std({ color: 0x7b8b79, roughness: 0.88 });
  m.lemon = std({ color: 0xc3c37a, roughness: 0.55 });
  m.orange = std({ color: 0xc89158, roughness: 0.55 });
  m.tomato = std({ color: 0x9e4d35, roughness: 0.45 });
  m.pepperRed = std({ color: 0xa84e37, roughness: 0.45 });
  m.pepperGreen = std({ color: 0x5f7650, roughness: 0.46 });
  m.bread = std({ color: 0xc19a67, roughness: 0.88 });
  m.breadDark = std({ color: 0x775b3c, roughness: 0.9 });
  m.shiitake = std({ color: 0x6e543d, roughness: 0.75 });
  m.daikon = std({ color: 0xebe2d0, roughness: 0.5 });

  m.paper = std({
    map: tex.washi, color: 0xfff1dc, roughness: 0.95, side: THREE.DoubleSide,
    emissive: 0xffc180, emissiveIntensity: 0.34, transparent: true, opacity: 0.97,
  });
  m.paperShade = std({
    map: tex.washi, color: 0xfaeeda, roughness: 0.96, side: THREE.DoubleSide,
    emissive: 0xffc684, emissiveIntensity: 0.28, transparent: true, opacity: 0.95,
  });
  m.mirror = std({ map: tex.mirror, color: 0xe7e0d4, roughness: 0.24, metalness: 0.2, envMapIntensity: 0.55 });
  m.garden = new THREE.MeshBasicMaterial({ map: tex.gardenJ, toneMapped: false, side: THREE.DoubleSide });
  m.enso = std({ map: tex.enso, color: 0xffffff, roughness: 0.92 });
  m.enamel = std({ color: 0x222522, roughness: 0.32, metalness: 0.35 });
  m.lanternRib = std({ color: 0xa78a65, roughness: 0.8 });
  return m;
}

// =============================================================================
export function buildKitchen(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe5dfd5);
  scene.environmentIntensity = 0.38;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.035);
  scene.environment = envRT.texture;

  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const tex = makeTextures(maxAniso);
  Object.assign(tex, makeJapandiExtras(maxAniso));
  const mats = makeJapandiMaterials(tex, maxAniso);

  const root = new THREE.Group();
  root.name = 'Kitchen_17x10ft_Japandi';
  scene.add(root);
  const groups = {
    structure: group(root, 'structure'), floor: group(root, 'floorGroup'),
    walls: group(root, 'wallsGroup'), ceiling: group(root, 'ceilingGroup'),
    southWall: group(root, 'southWallGroup'), window: group(root, 'windowGroup'),
    hall: group(root, 'hallGroup'), base: group(root, 'baseCabinets'),
    uppers: group(root, 'upperCabinets'), counters: group(root, 'countertops'),
    range: group(root, 'rangeGroup'), hood: group(root, 'hoodGroup'),
    sink: group(root, 'sinkGroup'), fridge: group(root, 'fridgeGroup'),
    island: group(root, 'islandGroup'), dining: group(root, 'diningGroup'), utility: group(root, 'utilityGroup'), appliances: group(root, 'smallAppliances'),
    decor: group(root, 'decorGroup'), pendants: group(root, 'pendantGroup'),
    fixtures: group(root, 'lightingFixtures'),
  };

  buildStructureV2(groups, mats, tex);
  buildUtilityB2(groups, mats);
  buildBaseCabinetsV2(groups, mats);
  buildMicrowaveWallB2(groups.uppers, mats);
  buildCountertopsV2(groups, mats);
  buildRangeV2(groups, mats);
  buildHoodV2(groups, mats);
  buildSinkV2(groups, mats);
  buildFridgeV2(groups, mats);
  buildIslandV2(groups, mats);
  buildSmallAppliancesV2(groups, mats);
  buildDecorV2(groups, mats);
  buildDiningB(groups, mats);
  buildSouthWallDecorV2(groups, mats);
  buildPaperPendantsV2(groups, mats);
  const lightGroup = buildLightsV2(scene, root, groups, mats);

  return {
    scene, root, groups, mats, tex, lightGroup, environmentTexture: envRT.texture,
    dispose: () => { envRT.dispose(); pmrem.dispose(); },
  };
}

// -----------------------------------------------------------------------------
// Structure — 17 x 10 ft room, 12 ft ceiling, 3 ft entry opening at left/south
// -----------------------------------------------------------------------------
function buildStructureV2(groups, mats, tex) {
  const { W, L, H, WALL_T: T, WIN_X0: wx0, WIN_X1: wx1, WIN_Y0: wy0, WIN_Y1: wy1, DOOR_X0: dx0, DOOR_X1: dx1, DOOR_H: dh,
    WING_X0: wgx0, WING_X1: wgx1, WING_Z0: wgz0, ENTRY_X0: ex0, ENTRY_X1: ex1, ENTRY_H: eh } = DIM;
  const WZ = L - wgz0;

  // L-shaped limestone floor: main 10 x 22 ft strip + 10 x 5 ft utility wing
  addMesh(groups.floor, 'limestone-floor', new THREE.PlaneGeometry(W + 0.004, L + 0.004), mats.floor, W / 2, 0.002, L / 2, { rotX: -Math.PI / 2, cast: false, receive: true });
  addMesh(groups.floor, 'limestone-floor-utility', new THREE.PlaneGeometry(wgx1 - wgx0 + 0.004, WZ + 0.004), mats.floor, (wgx0 + wgx1) / 2, 0.002, (wgz0 + L) / 2, { rotX: -Math.PI / 2, cast: false, receive: true });
  addBounds(groups.floor, 'plinth', -T - 0.035, W + T + 0.035, -0.115, -0.001, -T - 0.035, L + T + 0.035, mats.floorSlab, { radius: 0.014, segments: 3 });
  addBounds(groups.floor, 'plinth-utility-wing', wgx0 + 0.01, wgx1 + T + 0.035, -0.115, -0.001, wgz0 - T - 0.035, L + T + 0.035, mats.floorSlab, { radius: 0.014, segments: 3 });

  // north wall, west-to-east: window over the sink (x 1.5-5.5 ft), utility-wing door (x 11.1-13.6 ft)
  addBounds(groups.walls, 'north-wall-east', 0, wx0, 0, H, L, L + T, mats.wall);
  addBounds(groups.walls, 'north-wall-below-window', wx0, wx1, 0, wy0, L, L + T, mats.wall);
  addBounds(groups.walls, 'north-wall-above-window', wx0, wx1, wy1, H, L, L + T, mats.wall);
  addBounds(groups.walls, 'north-wall-mid', wx1, dx0, 0, H, L, L + T, mats.wall);
  addBounds(groups.walls, 'north-wall-door-header', dx0, dx1, dh, H, L, L + T, mats.wall);
  // north wall of the wing west of the door: solid except for the new daylight window at x 14.8-18.8 ft
  const nwx0 = 14.8 * FT, nwx1 = 18.8 * FT;
  addBounds(groups.walls, 'north-wall-wing-east', dx1, nwx0, 0, H, L, L + T, mats.wall);
  addBounds(groups.walls, 'north-wall-wing-below-window', nwx0, nwx1, 0, wy0, L, L + T, mats.wall);
  addBounds(groups.walls, 'north-wall-wing-above-window', nwx0, nwx1, wy1, H, L, L + T, mats.wall);
  addBounds(groups.walls, 'north-wall-wing-west', nwx1, wgx1 + T, 0, H, L, L + T, mats.wall);

  // outer perimeter of the L: east wall, main-strip west wall (stops at the utility opening), wing west wall
  addBounds(groups.walls, 'east-wall', -T, 0, 0, H, -T, L + T, mats.wall);
  addBounds(groups.walls, 'west-wall-main', W, W + T, 0, H, -T, wgz0, mats.wall);
  // west wall of the laundry wing is solid again (window now in the north wall, west of the door)
  addBounds(groups.walls, 'west-wall-wing', wgx1, wgx1 + T, 0, H, wgz0 - T, L + T, mats.wall);
  // utility wing's south return, facing north into the wing (hidden in the cutaway overview)
  addBounds(groups.southWall, 'wing-south-wall', wgx0, wgx1, 0, H, wgz0 - T, wgz0, mats.wall);
  addBounds(groups.southWall, 'wing-south-baseboard', wgx0 + 0.03, wgx1 - 0.03, 0, 0.09, wgz0, wgz0 + 0.018, mats.oakDark);

  // main south wall with the 3'-0" entrance opening at its west end
  addBounds(groups.southWall, 'south-wall-east', -T, ex0, 0, H, -T, 0, mats.wall);
  addBounds(groups.southWall, 'south-wall-entry-header', ex0, ex1, eh, H, -T, 0, mats.wall);
  addBounds(groups.southWall, 'south-wall-west', ex1, W + T, 0, H, -T, 0, mats.wall);
  addBounds(groups.southWall, 'baseboard-south-east', 0.03, ex0 - 0.04, 0, 0.09, 0.0, 0.018, mats.oakDark);
  addBounds(groups.southWall, 'baseboard-south-west', ex1 + 0.04, W - 0.03, 0, 0.09, 0.0, 0.018, mats.oakDark);
  addBounds(groups.walls, 'baseboard-east', 0, 0.018, 0, 0.09, 0.03, L - 0.03, mats.oakDark);
  addBounds(groups.walls, 'baseboard-west-main', W - 0.018, W, 0, 0.09, 0.03, wgz0 - 0.04, mats.oakDark);
  addBounds(groups.walls, 'baseboard-west-wing', wgx1 - 0.018, wgx1, 0, 0.09, wgz0 + 0.03, L - 0.03, mats.oakDark);

  // white-oak entrance casing, reveal and stone threshold
  addBounds(groups.southWall, 'entrance-casing-east', ex0 - 0.032, ex0, 0, eh + 0.032, -0.032, 0.022, mats.oak, { radius: 0.004, segments: 2 });
  addBounds(groups.southWall, 'entrance-casing-west', ex1, ex1 + 0.032, 0, eh + 0.032, -0.032, 0.022, mats.oak, { radius: 0.004, segments: 2 });
  addBounds(groups.southWall, 'entrance-casing-head', ex0, ex1, eh, eh + 0.032, -0.032, 0.022, mats.oak, { radius: 0.004, segments: 2 });
  addBounds(groups.southWall, 'entrance-reveal-east', ex0, ex0 + 0.014, 0, eh, -T, 0, mats.oak);
  addBounds(groups.southWall, 'entrance-reveal-west', ex1 - 0.014, ex1, 0, eh, -T, 0, mats.oak);
  addBounds(groups.southWall, 'entrance-reveal-head', ex0 + 0.014, ex1 - 0.014, eh - 0.014, eh, -T, 0, mats.oak);
  addBounds(groups.southWall, 'entrance-threshold', ex0 - 0.01, ex1 + 0.01, -0.008, 0.012, -0.24, 0.035, mats.stoneware, { radius: 0.006, segments: 2 });

  // warm entrance lobby beyond the opening: floor, side returns and an oak slat screen
  const hallMat = mats.wall.clone(); hallMat.color = new THREE.Color(0xc6baa7);
  addMesh(groups.hall, 'entrance-lobby-floor', new THREE.PlaneGeometry(ex1 - ex0 + 0.42, 1.25), mats.stoneware, (ex0 + ex1) / 2, -0.004, -0.65, { rotX: -Math.PI / 2, cast: false, receive: true });
  addMesh(groups.hall, 'entrance-lobby-back', new THREE.PlaneGeometry(1.5, 3.1), hallMat, (ex0 + ex1) / 2, 1.55, -1.30, { cast: false, receive: false });
  addBounds(groups.hall, 'entrance-lobby-side-e', ex0 - 0.27, ex0 - 0.13, 0, 2.9, -1.30, -0.02, mats.wall);
  addBounds(groups.hall, 'entrance-lobby-side-w', ex1 + 0.13, ex1 + 0.27, 0, 2.9, -1.30, -0.02, mats.wall);
  for (let i = 0; i < 16; i++) {
    const lx = ex0 + 0.04 + i * ((ex1 - ex0 - 0.08) / 15);
    addBounds(groups.hall, 'entrance-lobby-slat', lx - 0.014, lx + 0.014, 0.04, 2.74, -1.28, -1.232, mats.oakBase, { radius: 0.006, segments: 2 });
  }
  addBounds(groups.hall, 'entrance-lobby-slat-top', ex0 - 0.01, ex1 + 0.01, 2.74, 2.79, -1.295, -1.215, mats.oak);

  // ceilings: main strip + utility wing, with recessed downlights
  addMesh(groups.ceiling, 'ceiling-plane', new THREE.PlaneGeometry(W, L), mats.ceiling, W / 2, H - 0.008, L / 2, { rotX: Math.PI / 2, cast: false, receive: true });
  addMesh(groups.ceiling, 'ceiling-utility-wing', new THREE.PlaneGeometry(wgx1 - wgx0, WZ), mats.ceiling, (wgx0 + wgx1) / 2, H - 0.008, (wgz0 + L) / 2, { rotX: Math.PI / 2, cast: false, receive: true });
  const spots = [
    [2.59, 1.15], [2.59, 2.35], [2.59, 3.65], [2.59, 4.75], [2.59, 6.10],
    [1.36, 1.15], [1.36, 2.65], [1.36, 4.45], [1.36, 6.10], [0.88, 6.35], [1.80, 6.30],
    [4.05, 5.32], [5.35, 6.38], [4.35, 6.35],
  ];
  for (const [sx, sz] of spots) {
    addMesh(groups.ceiling, 'downlight-trim', new THREE.TorusGeometry(0.055, 0.010, 10, 32), mats.bronze, sx, H - 0.018, sz, { rotX: Math.PI / 2, cast: false });
    addMesh(groups.ceiling, 'downlight-lens', new THREE.CylinderGeometry(0.042, 0.042, 0.008, 32), mats.bulb, sx, H - 0.020, sz, { cast: false });
  }
  buildWindowV2(groups, mats);
  buildWingNorthWindowB2(groups, mats);
  buildShojiDoorV3(groups.walls, mats);
}

// -----------------------------------------------------------------------------
// Second two-pane window on the west wall of the laundry wing for daylight
// -----------------------------------------------------------------------------
// -----------------------------------------------------------------------------
// Second two-pane window — north wall of the laundry wing, west of the door
// -----------------------------------------------------------------------------
function buildWingNorthWindowB2(groups, mats) {
  const { L, WIN_Y0: y0, WIN_Y1: y1 } = DIM;
  const x0 = 14.8 * FT, x1 = 18.8 * FT, cx = (x0 + x1) / 2;
  const g = group(groups.window, 'laundry-north-window');
  const fw = 0.055, zf0 = L - 0.020, zf1 = L + 0.085;
  const bar = (name, bx0, bx1, by0, by1) => addBounds(g, `laundry-window-${name}`, bx0, bx1, by0, by1, zf0, zf1, mats.white, { radius: 0.005, segments: 2 });
  bar('frame-left', x0, x0 + fw, y0, y1);
  bar('frame-right', x1 - fw, x1, y0, y1);
  bar('frame-bottom', x0 + fw, x1 - fw, y0, y0 + fw);
  bar('frame-top', x0 + fw, x1 - fw, y1 - fw, y1);
  addBounds(g, 'laundry-window-mullion', cx - 0.023, cx + 0.023, y0 + fw, y1 - fw, zf0 + 0.012, zf1 - 0.015, mats.white, { radius: 0.005, segments: 2 });
  addBounds(g, 'laundry-window-transom', x0 + fw, x1 - fw, y1 - 0.390, y1 - 0.336, zf0 + 0.012, zf1 - 0.018, mats.white, { radius: 0.005, segments: 2 });
  addBounds(g, 'laundry-window-mullion-reveal', cx - 0.008, cx + 0.008, y0 + fw, y1 - fw, zf0 - 0.006, zf0 + 0.015, mats.bronze);
  for (const yy of [y0 + fw + 0.04, y1 - fw - 0.04]) {
    addBounds(g, 'laundry-window-inner-stop', x0 + fw, x1 - fw, yy, yy + 0.014, zf0 + 0.026, zf0 + 0.042, mats.bronze, { cast: false });
  }
  addMesh(g, 'laundry-window-glass', new THREE.PlaneGeometry(x1 - x0 - fw * 1.5, y1 - y0 - fw * 1.5), mats.glassClear, cx, (y0 + y1) / 2, L + 0.055, { cast: false, receive: false });
  addMesh(g, 'laundry-window-garden', new THREE.PlaneGeometry(1.95, 2.6), mats.garden, cx, 2.02, L + 0.64, { cast: false, receive: false });
  cylinderBetween(g, 'laundry-window-handle', [cx - 0.058, 1.61, L - 0.048], [cx - 0.058, 1.76, L - 0.048], 0.010, 0.010, mats.bronze, 16);
  cylinderBetween(g, 'laundry-window-handle-lever', [cx - 0.058, 1.72, L - 0.048], [cx - 0.16, 1.70, L - 0.075], 0.009, 0.007, mats.bronze, 16);
}

// -----------------------------------------------------------------------------
// The 3'-0" door in the back-left bay, at the end of the left-hand aisle.
// A hinged white-oak shoji-style door: paper panels, oak muntins, bronze lever.
// -----------------------------------------------------------------------------
function buildShojiDoorV3(g, mats) {
  const { W, L, H, WALL_T: T, DOOR_X0: x0, DOOR_X1: x1, DOOR_H: dh } = DIM;
  const z0 = L, z1 = L + T;
  // oak reveal lining inside the wall thickness
  addBounds(g, 'back-door-reveal-low', x0, x0 + 0.016, 0, dh, z0, z1, mats.oak);
  addBounds(g, 'back-door-reveal-high', x1 - 0.016, x1, 0, dh, z0, z1, mats.oak);
  addBounds(g, 'back-door-reveal-head', x0 + 0.016, x1 - 0.016, dh - 0.016, dh, z0, z1, mats.oak);
  // interior casing
  addBounds(g, 'back-door-casing-low', x0 - 0.035, x0, 0, dh + 0.035, L - 0.026, L + 0.014, mats.oak, { radius: 0.004, segments: 2 });
  addBounds(g, 'back-door-casing-high', x1 - 0.012, x1, 0, dh + 0.035, L - 0.026, L + 0.014, mats.oak, { radius: 0.004, segments: 2 });
  addBounds(g, 'back-door-casing-head', x0 - 0.035, x1, dh, dh + 0.035, L - 0.026, L + 0.014, mats.oak, { radius: 0.004, segments: 2 });
  addBounds(g, 'back-door-threshold', x0 - 0.012, x1 + 0.006, -0.006, 0.010, L - 0.03, z1 + 0.015, mats.stoneware, { radius: 0.006, segments: 2 });

  // door leaf
  const lz = L + T * 0.55;
  const lx0 = x0 + 0.012, lx1 = x1 - 0.014, lw = lx1 - lx0;
  const ly0 = 0.012, ly1 = dh - 0.012, lh = ly1 - ly0;
  const leaf = group(g, 'back-shoji-door');
  leaf.name = 'back-shoji-door';
  const st = 0.092, topR = 0.095, botR = 0.255;
  addBounds(leaf, 'door-stile-low', lx0, lx0 + st, ly0, ly1, lz - 0.025, lz + 0.025, mats.oakBase, { radius: 0.004, segments: 2 });
  addBounds(leaf, 'door-stile-high', lx1 - st, lx1, ly0, ly1, lz - 0.025, lz + 0.025, mats.oakBase, { radius: 0.004, segments: 2 });
  addBounds(leaf, 'door-rail-top', lx0 + st, lx1 - st, ly1 - topR, ly1, lz - 0.025, lz + 0.025, mats.oakBase, { radius: 0.004, segments: 2 });
  addBounds(leaf, 'door-kick-panel', lx0 + st, lx1 - st, ly0, ly0 + botR, lz - 0.022, lz + 0.022, mats.oakBase, { radius: 0.004, segments: 2 });
  addBounds(leaf, 'door-rail-lock', lx0 + st, lx1 - st, ly0 + botR - 0.006, ly0 + botR + 0.060, lz - 0.025, lz + 0.025, mats.oakBase, { radius: 0.004, segments: 2 });

  // washi paper sheet, facing both rooms, behind the muntin grid
  const py0 = ly0 + botR + 0.060, py1 = ly1 - topR;
  addBounds(leaf, 'door-washi-panel', lx0 + st - 0.006, lx1 - st + 0.006, py0 - 0.006, py1 + 0.006, lz - 0.005, lz + 0.005, mats.paperShade, { cast: false });
  // slim oak muntins: 3 vertical + 5 horizontal
  for (let i = 1; i <= 3; i++) {
    const mx = lx0 + st + (lw - 2 * st) * i / 4;
    addBounds(leaf, 'door-muntin-v', mx - 0.012, mx + 0.012, py0, py1, lz - 0.026, lz + 0.026, mats.oak, { radius: 0.003, segments: 2 });
  }
  for (let j = 1; j <= 5; j++) {
    const my = py0 + (py1 - py0) * j / 6;
    addBounds(leaf, 'door-muntin-h', lx0 + st, lx1 - st, my - 0.012, my + 0.012, lz - 0.026, lz + 0.026, mats.oak, { radius: 0.003, segments: 2 });
  }
  // bronze lever + rose on the room side
  const hx = lx0 + 0.150, hy = 1.035, hz = lz - 0.026;
  addMesh(leaf, 'door-lever-rose', new THREE.CylinderGeometry(0.034, 0.034, 0.014, 28), mats.bronze, hx, hy, hz - 0.008, { rotX: Math.PI / 2 });
  cylinderBetween(leaf, 'door-lever-neck', [hx, hy, hz - 0.012], [hx, hy, hz - 0.068], 0.012, 0.012, mats.bronze, 16);
  cylinderBetween(leaf, 'door-lever', [hx - 0.012, hy, hz - 0.068], [hx + 0.125, hy + 0.004, hz - 0.068], 0.011, 0.010, mats.bronze, 16);
  for (const yy of [0.31, 1.09, 1.87]) {
    addMesh(leaf, 'door-hinge', new THREE.CylinderGeometry(0.012, 0.012, 0.13, 16), mats.bronze, lx0 + 0.002, yy, lz - 0.028);
  }
  return leaf;
}

function buildWindowV2(groups, mats) {
  const { L, WIN_X0: x0, WIN_X1: x1, WIN_Y0: y0, WIN_Y1: y1, SINK_X: cx } = DIM;
  const g = groups.window;
  const fw = 0.055;
  const zf0 = L - 0.02, zf1 = L + 0.085;
  const bar = (name, bx0, bx1, by0, by1) => addBounds(g, `window-${name}`, bx0, bx1, by0, by1, zf0, zf1, mats.white, { radius: 0.005, segments: 2 });
  bar('frame-left', x0, x0 + fw, y0, y1);
  bar('frame-right', x1 - fw, x1, y0, y1);
  bar('frame-bottom', x0 + fw, x1 - fw, y0, y0 + fw);
  bar('frame-top', x0 + fw, x1 - fw, y1 - fw, y1);
  // two tall panes as in the referenced elevation: one central mullion, no transom
  addBounds(g, 'window-mullion', cx - 0.023, cx + 0.023, y0 + fw, y1 - fw, zf0 + 0.012, zf1 - 0.015, mats.white, { radius: 0.005, segments: 2 });
  addBounds(g, 'window-transom', x0 + fw, x1 - fw, y1 - 0.390, y1 - 0.336, zf0 + 0.012, zf1 - 0.018, mats.white, { radius: 0.005, segments: 2 });
  addBounds(g, 'window-mullion-reveal', cx - 0.008, cx + 0.008, y0 + fw, y1 - fw, zf0 - 0.006, zf0 + 0.015, mats.bronze);
  for (const yy of [y0 + fw + 0.04, y1 - fw - 0.04]) {
    addBounds(g, 'window-inner-stop', x0 + fw, x1 - fw, yy, yy + 0.014, zf0 + 0.026, zf0 + 0.042, mats.bronze, { cast: false });
  }
  // brass-free oak sill
  // clear glass + luminous garden
  addMesh(g, 'window-glass', new THREE.PlaneGeometry(x1 - x0 - fw * 1.5, y1 - y0 - fw * 1.5), mats.glassClear, cx, (y0 + y1) / 2, L + 0.055, { cast: false, receive: false });
  addMesh(g, 'garden-backdrop', new THREE.PlaneGeometry(1.95, 2.6), mats.garden, cx, 2.02, L + 0.64, { cast: false, receive: false });
  // slender bronze casement handle
  cylinderBetween(g, 'window-handle', [cx - 0.058, 1.61, L - 0.048], [cx - 0.058, 1.76, L - 0.048], 0.010, 0.010, mats.bronze, 16);
  cylinderBetween(g, 'window-handle-lever', [cx - 0.058, 1.72, L - 0.048], [cx - 0.16, 1.70, L - 0.075], 0.009, 0.007, mats.bronze, 16);
}

// -----------------------------------------------------------------------------
// Counters + vertical kit-kat backsplash
// -----------------------------------------------------------------------------
function buildCountertopsV2(groups, mats) {
  const g = groups.counters;
  const { W, L, CTOP_D, CTOP_Y, BASE_TOP, TOP_W, TOP_CTOP_FRONT_Z: zf, RANGE_Z0, RANGE_Z1, ISLAND_Z1: s0, SINK_X, SINK_HOLE_HALF: half } = DIM;
  const y0 = BASE_TOP, y1 = CTOP_Y;
  const hx0 = SINK_X - half, hx1 = SINK_X + half, hz0 = DIM.SINK_HOLE_Z0, hz1 = DIM.SINK_HOLE_Z1;

  // north run with the real sink cut-out (sink centred at 3.5 ft from the east wall)
  addBounds(g, 'counter-top-run-left', 0, hx0, y0, y1, zf, L, mats.counter);
  addBounds(g, 'counter-top-run-right', hx1, TOP_W, y0, y1, zf, L, mats.counter);
  addBounds(g, 'counter-top-run-front-lip', hx0, hx1, y0, y1, zf, hz0, mats.counter);
  addBounds(g, 'counter-top-run-back-lip', hx0, hx1, y0, y1, hz1, L, mats.counter);
  addBounds(g, 'sink-cut-edge-l', hx0 - 0.003, hx0 + 0.003, y1 - 0.010, y1 + 0.002, hz0, hz1, mats.counter, { cast: false });
  addBounds(g, 'sink-cut-edge-r', hx1 - 0.003, hx1 + 0.003, y1 - 0.010, y1 + 0.002, hz0, hz1, mats.counter, { cast: false });
  addBounds(g, 'sink-cut-edge-f', hx0, hx1, y1 - 0.010, y1 + 0.002, hz0 - 0.003, hz0 + 0.003, mats.counter, { cast: false });
  addBounds(g, 'sink-cut-edge-b', hx0, hx1, y1 - 0.010, y1 + 0.002, hz1 - 0.003, hz1 + 0.003, mats.counter, { cast: false });

  // cooktop wall counters, now running from the peninsula north edge (10 ft) to the north corner
  addBounds(g, 'counter-right-south', 0, CTOP_D, y0, y1, s0, RANGE_Z0, mats.counter);
  addBounds(g, 'counter-right-north', 0, CTOP_D, y0, y1, RANGE_Z1, zf, mats.counter);

  const tileWorld = 0.40;
  const tileMat = (width, height) => new THREE.MeshPhysicalMaterial({
    ...mats.kitkatBase,
    map: cloneTex(mats.kitkatBase.map, width / tileWorld, height / tileWorld),
    bumpMap: cloneTex(mats.kitkatBase.bumpMap, width / tileWorld, height / tileWorld),
  });
  const nh = DIM.WIN_Y0 - y1 - 0.012, nw = TOP_W - 0.02;
  addMesh(g, 'backsplash-north', new THREE.PlaneGeometry(nw, nh), tileMat(nw, nh), TOP_W / 2, y1 + nh / 2, L - 0.012, { rotY: Math.PI, cast: false, receive: true });
  const rzh = DIM.UPPER_BOTTOM - 0.005 - y1, rzw = zf - s0;
  addMesh(g, 'backsplash-cooktop', new THREE.PlaneGeometry(rzw, rzh), tileMat(rzw, rzh), 0.012, y1 + rzh / 2, (s0 + zf) / 2, { rotY: Math.PI / 2, cast: false, receive: true });
}

// -----------------------------------------------------------------------------
// Flat-front oak base cabinets, including the corner dishwasher
// -----------------------------------------------------------------------------
function slabDrawerStackV2(parent, name, {
  anchor, rotY, bayWidth, y0, y1, mat, hardwareMat, marginX = 0.006,
  fractions = [0.28, 0.36, 0.36], gapY = 0.009, handleLen = 0.18,
}) {
  const usable = y1 - y0 - gapY * (fractions.length - 1);
  let y = y0;
  for (let i = fractions.length - 1; i >= 0; i--) {
    const h = usable * fractions[i];
    addFront(parent, `${name}-drawer-${i + 1}`, {
      w: bayWidth - marginX * 2, h, mat, hardwareMat, style: 'slab',
      handles: [{ type: 'pullH', x: 0, y: Math.min(h / 2 - 0.05, 0.042), len: Math.min(handleLen, bayWidth * 0.42) }],
      cx: anchor.cx, cy: y + h / 2, cz: anchor.cz, rotY,
    });
    y += h + gapY;
  }
}

function buildBaseCabinetsV2(groups, mats) {
  const g = groups.base;
  const { W, L, CAB_D, TOE, BASE_TOP, BACK_FRONT_Z: bfz, RANGE_Z0, RANGE_Z1, ISLAND_Z1: s0, TOP_W } = DIM;
  const y0 = TOE + 0.003, y1 = BASE_TOP - 0.003, cy = (y0 + y1) / 2, frontH = y1 - y0;
  const F = 0.011, northZ = bfz - F, eastX = CAB_D + F, eastRot = Math.PI / 2;

  // ---------- north / sink run, west to east: fridge 36" | DW 24" | sink base 36" | corner cabinet 24"
  const A0 = 0, A1 = 2 * FT, B0 = A1, B1 = 5 * FT, C0 = B1, C1 = 7 * FT;
  addBounds(g, 'base-top-run-carcass', A0, C1, TOE, BASE_TOP, bfz + 0.006, L - 0.018, mats.oakDark);
  addBounds(g, 'toe-top-run', A0, C1, 0, TOE, bfz + 0.004, bfz + 0.060, mats.toe);
  doubleDoor(g, 'top-run-corner-slab-doors', {
    width: A1 - A0, height: frontH, cy, anchor: { cx: (A0 + A1) / 2, cz: northZ }, rotY: Math.PI,
    mat: mats.oakBase, hardwareMat: mats.bronze, style: 'slab', knobY: 0.10, margin: 0.003,
  });
  doubleDoor(g, 'sink-base-slab-doors', {
    width: B1 - B0, height: frontH, cy, anchor: { cx: (B0 + B1) / 2, cz: northZ }, rotY: Math.PI,
    mat: mats.oakBase, hardwareMat: mats.bronze, style: 'slab', knobY: 0.10, margin: 0.003,
  });
  // integrated dishwasher immediately west of the sink base
  addBounds(g, 'dishwasher-body', C0 + 0.004, C1 - 0.004, TOE, BASE_TOP, bfz + 0.004, L - 0.008, mats.steelDark);
  const dwFront = addFront(g, 'integrated-dishwasher', {
    w: C1 - C0 - 0.006, h: frontH, mat: mats.oakBase, hardwareMat: mats.bronze, style: 'slab',
    handles: [{ type: 'pullH', x: 0, y: frontH / 2 - 0.075, len: 0.42, mat: mats.bronze }],
    cx: (C0 + C1) / 2, cy, cz: northZ, rotY: Math.PI,
  });
  addBounds(dwFront, 'dw-control-band', -0.18, 0.18, frontH / 2 - 0.036, frontH / 2 - 0.024, 0.010, 0.014, mats.steelDark, { cast: false });
  addBounds(dwFront, 'dw-display', -0.02, 0.02, frontH / 2 - 0.034, frontH / 2 - 0.028, 0.014, 0.018, mats.screen, { cast: false });
  for (const px of [-0.12, -0.09, 0.09, 0.12]) addMesh(dwFront, 'dw-button', new THREE.CylinderGeometry(0.0045, 0.0045, 0.004, 10), mats.bronze, px, frontH / 2 - 0.030, 0.015, { rotX: Math.PI / 2, cast: false });
  // slim oak panel where the sink run meets the fridge bay
  addBounds(g, 'top-run-fridge-end-panel', 7 * FT - 0.014, 7 * FT + 0.004, 0, BASE_TOP, bfz - 0.016, bfz + 0.006, mats.oakBase, { radius: 0.004, segments: 2 });

  // ---------- cooktop wall: full counter run from the peninsula (z=10 ft) to the north wall; no fridge here
  addBounds(g, 'base-cooktop-south-carcass', 0, CAB_D, TOE, BASE_TOP, s0 + 0.012, RANGE_Z0 - 0.004, mats.oakBase);
  addBounds(g, 'base-cooktop-north-carcass', 0, CAB_D, TOE, BASE_TOP, RANGE_Z1 + 0.004, bfz - 0.006, mats.oakBase);
  addBounds(g, 'toe-cooktop-run', CAB_D - 0.064, CAB_D - 0.004, 0, TOE, s0, bfz, mats.toe);

  const mid = s0 + 2.75 * FT;
  slabDrawerStackV2(g, 'cooktop-south-drawers-a', {
    anchor: { cx: eastX, cz: (s0 + mid) / 2 }, rotY: eastRot, bayWidth: mid - s0, y0, y1, mat: mats.oakBase, hardwareMat: mats.bronze,
    marginX: 0.004, fractions: [0.27, 0.35, 0.38], handleLen: 0.24,
  });
  slabDrawerStackV2(g, 'cooktop-south-drawers-b', {
    anchor: { cx: eastX, cz: (mid + RANGE_Z0) / 2 }, rotY: eastRot, bayWidth: RANGE_Z0 - mid, y0, y1, mat: mats.oakBase, hardwareMat: mats.bronze,
    marginX: 0.004, fractions: [0.28, 0.36, 0.36], handleLen: 0.22,
  });
  doubleDoor(g, 'cooktop-north-slab-doors', {
    width: bfz - RANGE_Z1 - 0.018, height: frontH, cy, anchor: { cx: eastX, cz: (RANGE_Z1 + bfz) / 2 }, rotY: eastRot,
    mat: mats.oakBase, hardwareMat: mats.bronze, style: 'slab', knobY: 0.095, margin: 0.003,
  });
  addBounds(g, 'range-plinth-shadow', 0.03, CAB_D - 0.025, 0, TOE, RANGE_Z0 + 0.006, RANGE_Z1 - 0.006, mats.toe);
}

// -----------------------------------------------------------------------------
// 36" appliance nook tower in the reference's otherwise blank 3 ft back bay
// 3 drawers below · counter niche (rice cooker, blender, air fryer) · built-in
// microwave · tall cream cabinets to the 12 ft ceiling.
// -----------------------------------------------------------------------------
function buildNookV2(groups, mats) {
  const g = groups.uppers;
  const {
    W, L, CAB_D, TOE, BASE_TOP, CTOP_Y, BACK_FRONT_Z: bfz, NOOK_X0: x0, NOOK_X1: x1, NOOK_TOP,
    NICHE_Y0: ny0, NICHE_Y1: ny1, MICRO_Y0: my0, MICRO_Y1: my1, TOP_CTOP_FRONT_Z: zf,
  } = DIM;
  const F = 0.011;
  const xi0 = x0 + 0.016, xi1 = x1 - 0.016, cw = xi1 - xi0;
  const cx = (xi0 + xi1) / 2;
  const frontZ = bfz - F;
  const y0 = TOE + 0.003, y1 = BASE_TOP - 0.003, cy = (y0 + y1) / 2, frontH = y1 - y0;

  // full-height oak side panels frame the tower
  addBounds(g, 'nook-side-panel-right', x0 - 0.002, x0 + 0.016, 0, NOOK_TOP + 0.02, zf - 0.006, L - 0.006, mats.oakBase, { radius: 0.004, segments: 2 });
  addBounds(g, 'nook-side-panel-left', x1 - 0.016, x1, 0, NOOK_TOP + 0.02, zf - 0.006, L - 0.006, mats.oakBase, { radius: 0.004, segments: 2 });
  addBounds(g, 'nook-crown', x0 - 0.012, x1 + 0.004, NOOK_TOP, NOOK_TOP + 0.026, zf - 0.023, L - 0.004, mats.cream, { radius: 0.004, segments: 2 });

  // base carcass, toe and three wide cutlery/pot drawers
  addBounds(g, 'nook-base-carcass', xi0, xi1, TOE, BASE_TOP, bfz + 0.012, L - 0.025, mats.oakDark);
  addBounds(g, 'toe-nook', xi0 + 0.02, xi1 - 0.02, 0, TOE, bfz - 0.055, bfz - 0.004, mats.toe);
  slabDrawerStackV2(g, 'nook-base', {
    anchor: { cx, cz: frontZ }, rotY: Math.PI, bayWidth: cw, y0, y1, mat: mats.oakBase, hardwareMat: mats.bronze,
    marginX: 0.004, fractions: [0.28, 0.36, 0.36], handleLen: 0.22,
  });

  // bridge / microwave band
  addBounds(g, 'nook-bridge-carcass', xi0, xi1, ny1, my1, bfz + 0.012, L - 0.024, mats.cream);
  addBounds(g, 'nook-bridge-filler-l', x0 + 0.018, cx - 0.315, ny1, my1, bfz - 0.010, bfz + 0.012, mats.cream, { radius: 0.003, segments: 2 });
  addBounds(g, 'nook-bridge-filler-r', cx + 0.315, x1 - 0.018, ny1, my1, bfz - 0.010, bfz + 0.012, mats.cream, { radius: 0.003, segments: 2 });
  addBounds(g, 'nook-bridge-strip-below', cx - 0.315, cx + 0.315, ny1, my0 + 0.012, bfz - 0.010, bfz + 0.012, mats.cream, { radius: 0.003, segments: 2 });
  addBounds(g, 'nook-bridge-strip-above', cx - 0.315, cx + 0.315, my1 - 0.010, my1, bfz - 0.010, bfz + 0.012, mats.cream, { radius: 0.003, segments: 2 });
  // slim oak top shelf edge under the bridge + LED strip
  addBounds(g, 'nook-niche-top', xi0, xi1, ny1 - 0.026, ny1, bfz + 0.012, L - 0.024, mats.oak, { radius: 0.005, segments: 2 });
  addBounds(groups.fixtures, 'nook-led-strip', xi0 + 0.035, xi1 - 0.035, ny1 - 0.033, ny1 - 0.027, bfz + 0.075, bfz + 0.095, mats.led, { cast: false });
  // quiet oak interior shelf cheeks inside the niche
  addBounds(g, 'nook-niche-cheek-right', xi0, xi0 + 0.012, ny0, ny1, bfz + 0.012, L - 0.03, mats.oak);

  buildMicrowaveV2(g, mats, { cx, frontZ: bfz - 0.009, y0: my0 + 0.02, y1: my1 - 0.02, w: 0.61 });

  // tall cream slab doors above the microwave, in two rows
  addBounds(g, 'nook-upper-carcass', xi0, xi1, my1, NOOK_TOP, bfz + 0.012, L - 0.022, mats.cream);
  const doorW = cw - 0.012;
  const rows = [[my1 + 0.022, 2.735], [2.767, NOOK_TOP - 0.028]];
  rows.forEach(([a, b], i) => {
    doubleDoor(g, `nook-upper-${i === 0 ? 'lower' : 'upper'}-doors`, {
      width: doorW, height: b - a, cy: (a + b) / 2, anchor: { cx, cz: frontZ }, rotY: Math.PI,
      mat: mats.cream, hardwareMat: mats.bronze, style: 'slab', knobY: 0.082, margin: 0.003,
    });
  });
}

function buildMicrowaveV2(g, mats, { cx, frontZ, y0, y1, w, backZ = DIM.L }) {
  const h = y1 - y0, cy = (y0 + y1) / 2;
  const bodyZ0 = frontZ + 0.024, bodyZ1 = backZ - 0.045;
  // dark chassis behind a brushed-bronze frame
  addBounds(g, 'microwave-chassis', cx - w / 2 + 0.015, cx + w / 2 - 0.015, y0 + 0.012, y1 - 0.012, bodyZ0, bodyZ1, mats.charcoal);
  addBounds(g, 'microwave-frame-bottom', cx - w / 2, cx + w / 2, y0, y0 + 0.022, frontZ, bodyZ0 + 0.006, mats.steelDark);
  addBounds(g, 'microwave-frame-top', cx - w / 2, cx + w / 2, y1 - 0.022, y1, frontZ, bodyZ0 + 0.006, mats.steelDark);
  addBounds(g, 'microwave-frame-left', cx - w / 2, cx - w / 2 + 0.022, y0 + 0.022, y1 - 0.022, frontZ, bodyZ0 + 0.006, mats.steelDark);
  addBounds(g, 'microwave-frame-right', cx + w / 2 - 0.022, cx + w / 2, y0 + 0.022, y1 - 0.022, frontZ, bodyZ0 + 0.006, mats.steelDark);
  // control column on the right, as seen from the room
  const ctrlX0 = cx + w / 2 - 0.082, ctrlX1 = cx + w / 2 - 0.026;
  addBounds(g, 'microwave-control-column', ctrlX0, ctrlX1, y0 + 0.03, y1 - 0.03, frontZ - 0.004, frontZ + 0.012, mats.ovenGlass);
  addBounds(g, 'microwave-display-bezel', ctrlX0 + 0.006, ctrlX1 - 0.006, y1 - 0.105, y1 - 0.058, frontZ - 0.008, frontZ - 0.002, mats.charcoal);
  addBounds(g, 'microwave-display', ctrlX0 + 0.012, ctrlX1 - 0.012, y1 - 0.096, y1 - 0.067, frontZ - 0.011, frontZ - 0.006, mats.screen, { cast: false });
  for (let i = 0; i < 4; i++) {
    addBounds(g, 'microwave-key', ctrlX0 + 0.012, ctrlX1 - 0.012, y0 + 0.072 + i * 0.032, y0 + 0.092 + i * 0.032, frontZ - 0.009, frontZ - 0.002, mats.steelDark, { cast: false });
  }
  // glass door to the left of the controls
  const doorX0 = cx - w / 2 + 0.034, doorX1 = ctrlX0 - 0.012;
  addBounds(g, 'microwave-door-glass', doorX0, doorX1, y0 + 0.034, y1 - 0.034, frontZ - 0.003, frontZ + 0.014, mats.ovenGlass, { radius: 0.006, segments: 2 });
  addBounds(g, 'microwave-window', doorX0 + 0.036, doorX1 - 0.036, y0 + 0.068, y1 - 0.068, frontZ - 0.006, frontZ + 0.005, mats.blackGlass, { radius: 0.006, segments: 2 });
  addBounds(g, 'microwave-door-top-trim', doorX0, doorX1, y1 - 0.042, y1 - 0.031, frontZ - 0.008, frontZ + 0.004, mats.steel);
  addBounds(g, 'microwave-door-bottom-trim', doorX0, doorX1, y0 + 0.031, y0 + 0.042, frontZ - 0.008, frontZ + 0.004, mats.steel);
  addBounds(g, 'microwave-door-right-trim', doorX1 - 0.011, doorX1, y0 + 0.042, y1 - 0.042, frontZ - 0.008, frontZ + 0.004, mats.steel);
  addBounds(g, 'microwave-door-left-trim', doorX0, doorX0 + 0.011, y0 + 0.042, y1 - 0.042, frontZ - 0.008, frontZ + 0.004, mats.steel);
  // vertical handle just right of the door glass, as on an integrated microwave
  const hx = doorX1 - 0.028;
  cylinderBetween(g, 'microwave-handle', [hx, cy - 0.115, frontZ - 0.048], [hx, cy + 0.115, frontZ - 0.048], 0.0085, 0.0085, mats.steel, 14);
  for (const yy of [cy - 0.085, cy + 0.085]) cylinderBetween(g, 'microwave-handle-mount', [hx, yy, frontZ - 0.002], [hx, yy, frontZ - 0.048], 0.006, 0.006, mats.steel, 10);
  for (let i = 0; i < 3; i++) addBounds(g, 'microwave-vent', doorX0 + 0.03, doorX1 - 0.03, y0 + 0.005 + i * 0.005, y0 + 0.007 + i * 0.005, frontZ - 0.006, frontZ - 0.002, mats.iron, { cast: false });
}

// 24" wall cabinet with a built-in microwave, right of the window above the corner counter
function buildMicrowaveWallB2(g, mats) {
  // 24" microwave on a floating white-oak shelf raised to the hood underside level (1.70 m).
  // A second matching shelf is added over the north prep counter, north of the hood.
  const zc = 13.25 * FT, w = 0.595, depth = 0.40, SH = 1.70;
  const shelfLen = 4.8 * FT, shelfZ = 12.65 * FT;
  addMesh(g, 'appliance-wall-shelf', new RoundedBoxGeometry(depth, 0.042, shelfLen, 4, 0.012), mats.oak, depth / 2, SH - 0.021, shelfZ);
  for (const bz of [10.65 * FT, 14.65 * FT]) {
    addBounds(g, 'appliance-shelf-bracket', 0.025, 0.050, SH - 0.20, SH - 0.030, bz - 0.018, bz + 0.018, mats.bronze);
    addBounds(g, 'appliance-shelf-bracket-arm', 0.025, 0.26, SH - 0.053, SH - 0.036, bz - 0.012, bz + 0.012, mats.bronze);
  }
  makeBowl(g, 'appliance-shelf-bowl', { x: 0.24, y: SH + 0.006, z: 10.68 * FT, r: 0.075, h: 0.045, mat: mats.stonewareDark });
  makeGlassJar(g, mats, 'appliance-shelf-jar', { x: 0.22, y: SH + 0.006, z: 14.62 * FT, r: 0.048, h: 0.145, fillMat: mats.white, fill: 0.62, lidMat: mats.oak });

  // second shelf over the north prep — blank wall north of the hood, z 18.05-20.0 ft
  const ns0 = 18.05 * FT, ns1 = DIM.L, nsc = (ns0 + ns1) / 2;
  addMesh(g, 'prep-wall-shelf', new RoundedBoxGeometry(depth, 0.042, ns1 - ns0, 4, 0.012), mats.oak, depth / 2, SH - 0.021, nsc);
  for (const bz of [ns0 + 0.27, ns1 - 0.27]) {
    addBounds(g, 'prep-shelf-bracket', 0.025, 0.050, SH - 0.20, SH - 0.030, bz - 0.018, bz + 0.018, mats.bronze);
    addBounds(g, 'prep-shelf-bracket-arm', 0.025, 0.26, SH - 0.053, SH - 0.036, bz - 0.012, bz + 0.012, mats.bronze);
  }
  makeHerbPot(g, mats, 'prep-shelf-herb', { x: 0.24, y: SH, z: nsc + 0.22, scale: 0.56, potMat: mats.clay, seed: 151 });
  makeBowl(g, 'prep-shelf-bowl', { x: 0.24, y: SH, z: nsc - 0.22, r: 0.066, h: 0.042, mat: mats.stonewareDark });

  const mg = group(g, 'microwave-on-shelf');
  mg.position.set(0, 0, zc); mg.rotation.y = -Math.PI / 2;
  addBounds(mg, 'microwave-outer-top', -w / 2 - 0.014, w / 2 + 0.014, SH + 0.458, SH + 0.485, -depth, -0.012, mats.steelDark, { radius: 0.004, segments: 2 });
  addBounds(mg, 'microwave-outer-side-a', -w / 2 - 0.014, -w / 2, SH + 0.005, SH + 0.485, -depth, -0.012, mats.steelDark, { radius: 0.004, segments: 2 });
  addBounds(mg, 'microwave-outer-side-b', w / 2, w / 2 + 0.014, SH + 0.005, SH + 0.485, -depth, -0.012, mats.steelDark, { radius: 0.004, segments: 2 });
  addBounds(mg, 'microwave-outer-back', -w / 2, w / 2, SH + 0.005, SH + 0.458, -0.030, -0.012, mats.steelDark);
  addBounds(mg, 'microwave-feet-a', -w / 2 + 0.05, -w / 2 + 0.12, SH + 0.000, SH + 0.015, -depth + 0.04, -depth + 0.10, mats.charcoal);
  addBounds(mg, 'microwave-feet-b', w / 2 - 0.12, w / 2 - 0.05, SH + 0.000, SH + 0.015, -depth + 0.04, -depth + 0.10, mats.charcoal);
  buildMicrowaveV2(mg, mats, { cx: 0, frontZ: -depth - 0.010, y0: SH + 0.005, y1: SH + 0.425, w, backZ: 0 });
}

// -----------------------------------------------------------------------------
// 30" induction range + built-in oven (same 30" bay as the supplied plan)
// -----------------------------------------------------------------------------
function buildRangeV2(groups, mats) {
  const g = groups.range;
  const { RANGE_Z0: z0, RANGE_Z1: z1, RANGE_ZC: zc, CTOP_Y, CTOP_D: D } = DIM;
  const zA = z0 + 0.006, zB = z1 - 0.006, topY = CTOP_Y + 0.006;
  addBounds(g, 'range-body', 0.020, D - 0.012, 0.10, topY - 0.02, zA, zB, mats.steelDark);
  addBounds(g, 'range-side-gap-s', 0.025, D - 0.025, 0.10, topY - 0.02, z0 + 0.001, zA, mats.iron);
  addBounds(g, 'range-side-gap-n', 0.025, D - 0.025, 0.10, topY - 0.02, zB, z1 - 0.001, mats.iron);

  // black ceramic cooktop + four induction zones
  addBounds(g, 'induction-cooktop', 0.024, D - 0.014, topY - 0.018, topY, zA + 0.005, zB - 0.005, mats.blackGlass, { radius: 0.008, segments: 2 });
  addBounds(g, 'cooktop-front-edge', D - 0.014, D - 0.004, topY - 0.022, topY - 0.004, zA + 0.01, zB - 0.01, mats.steel);
  for (const bx of [0.19, D - 0.18]) {
    for (const bz of [zc - 0.18, zc + 0.18]) {
      addTorus(g, 'induction-ring-outer', 0.068, 0.0045, bx, topY + 0.001, bz, mats.steelDark, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 48, cast: false });
      addTorus(g, 'induction-ring-inner', 0.033, 0.0035, bx, topY + 0.001, bz, mats.steelDark, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 36, cast: false });
      addMesh(g, 'induction-ring-dot', new THREE.CylinderGeometry(0.007, 0.007, 0.002, 16), mats.steelDark, bx, topY + 0.002, bz, { cast: false });
    }
  }
  for (let i = 0; i < 5; i++) addBounds(g, 'induction-touch-marker', D - 0.020, D - 0.014, topY, topY + 0.001, zc - 0.18 + i * 0.09 - 0.013, zc - 0.18 + i * 0.09 + 0.013, mats.steelDark, { cast: false });

  // oven door in black glass + brushed steel frame
  addBounds(g, 'oven-door', D - 0.010, D + 0.015, 0.142, 0.698, zA + 0.018, zB - 0.018, mats.steel, { radius: 0.010, segments: 3 });
  addBounds(g, 'oven-door-glass', D + 0.015, D + 0.020, 0.220, 0.612, zc - 0.275, zc + 0.275, mats.ovenGlass, { radius: 0.008, segments: 2 });
  addBounds(g, 'oven-inner-window', D + 0.020, D + 0.021, 0.260, 0.572, zc - 0.22, zc + 0.22, mats.blackGlass, { radius: 0.008, segments: 2, cast: false });
  addBounds(g, 'oven-light-hint', D + 0.0212, D + 0.0218, 0.292, 0.304, zc - 0.155, zc + 0.155, new THREE.MeshBasicMaterial({ color: 0xffd8a2, toneMapped: false }), { cast: false });
  cylinderBetween(g, 'oven-handle', [D + 0.078, 0.668, zc - 0.31], [D + 0.078, 0.668, zc + 0.31], 0.012, 0.012, mats.steel, 20);
  for (const hz of [zc - 0.255, zc + 0.255]) cylinderBetween(g, 'oven-handle-mount', [D + 0.016, 0.668, hz], [D + 0.078, 0.668, hz], 0.009, 0.009, mats.steelDark, 12);

  // control fascia + four bronze/steel knobs, keeping the original clear layout
  addBounds(g, 'range-control-fascia', D - 0.012, D + 0.018, 0.705, topY - 0.025, zA + 0.02, zB - 0.02, mats.ovenGlass, { radius: 0.007, segments: 2 });
  for (const kz of [zc - 0.245, zc - 0.085, zc + 0.085, zc + 0.245]) {
    addMesh(g, 'range-control-knob', new THREE.CylinderGeometry(0.028, 0.032, 0.024, 28), mats.steel, D + 0.030, 0.785, kz, { rotZ: Math.PI / 2 });
    addMesh(g, 'range-control-knob-face', new THREE.CylinderGeometry(0.022, 0.022, 0.006, 24), mats.charcoal, D + 0.045, 0.785, kz, { rotZ: Math.PI / 2, cast: false });
    addBounds(g, 'range-control-knob-mark', D + 0.048, D + 0.050, 0.795, 0.800, kz - 0.0015, kz + 0.0015, mats.bronze, { cast: false });
  }
  addBounds(g, 'range-digital-display-bezel', D + 0.018, D + 0.027, 0.838, 0.872, zc - 0.055, zc + 0.055, mats.iron);
  addBounds(g, 'range-digital-display', D + 0.027, D + 0.029, 0.843, 0.867, zc - 0.044, zc + 0.044, mats.screen, { cast: false });
  addBounds(g, 'range-vent', D - 0.006, D + 0.016, topY - 0.035, topY - 0.024, zc - 0.18, zc + 0.18, mats.iron);
  addBounds(g, 'oven-kick-grille', D - 0.006, D + 0.004, 0.105, 0.132, zc - 0.28, zc + 0.28, mats.iron);
  for (let i = 0; i < 4; i++) addBounds(g, 'oven-kick-slot', D + 0.004, D + 0.007, 0.109 + i * 0.005, 0.1115 + i * 0.005, zc - 0.25, zc + 0.25, mats.steelDark, { cast: false });
}

// -----------------------------------------------------------------------------
// Plaster chimney hood with white-oak banding, to the 12 ft ceiling
// -----------------------------------------------------------------------------
function buildHoodV2(groups, mats) {
  const g = groups.hood;
  const { RANGE_ZC: zc, H } = DIM;
  const bottom = 1.70, broadTop = 1.88, taperTop = 2.17;
  const halfBroad = 0.455, halfTop = 0.275;
  addBounds(g, 'hood-canopy', 0.008, 0.535, bottom + 0.022, broadTop, zc - halfBroad, zc + halfBroad, mats.hood, { radius: 0.010, segments: 3 });
  addBounds(g, 'hood-oak-lip', 0.004, 0.558, bottom, bottom + 0.024, zc - halfBroad - 0.012, zc + halfBroad + 0.012, mats.oak, { radius: 0.006, segments: 3 });
  addBounds(g, 'hood-filter', 0.07, 0.49, bottom - 0.002, bottom + 0.006, zc - 0.34, zc + 0.34, mats.steelDark, { cast: false });
  for (const lz of [zc - 0.21, zc + 0.21]) addBounds(g, 'hood-led', 0.13, 0.43, bottom - 0.006, bottom - 0.001, lz - 0.014, lz + 0.014, mats.led, { cast: false });

  const hoodMat = mats.hood.clone();
  hoodMat.side = THREE.DoubleSide;
  const xIn = 0.008, bd = 0.535, td = 0.36, y0 = broadTop, y1 = taperTop;
  const v = [
    xIn, y0, zc - halfBroad, bd, y0, zc - halfBroad, bd, y0, zc + halfBroad, xIn, y0, zc + halfBroad,
    xIn, y1, zc - halfTop, td, y1, zc - halfTop, td, y1, zc + halfTop, xIn, y1, zc + halfTop,
  ];
  const idx = [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 1, 2, 6, 1, 6, 5, 3, 0, 4, 3, 4, 7, 2, 3, 7, 2, 7, 6, 0, 1, 5, 0, 5, 4];
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  hg.setIndex(idx);
  hg.computeVertexNormals();
  addMesh(g, 'hood-tapered-transition', hg, hoodMat, 0, 0, 0);
  addBounds(g, 'hood-chimney', 0.008, 0.36, taperTop - 0.002, H, zc - halfTop, zc + halfTop, mats.hood, { radius: 0.008, segments: 2 });
  // subtle white-oak inlay bands on the tall chimney
  for (const by of [2.93, 3.03]) {
    addBounds(g, 'hood-chimney-oak-inlay', 0.36, 0.371, by, by + 0.014, zc - halfTop + 0.004, zc + halfTop - 0.004, mats.oak, { radius: 0.004, segments: 2 });
  }
}

// -----------------------------------------------------------------------------
// 33" double-bowl sink and matte bronze-black gooseneck faucet
// -----------------------------------------------------------------------------
function buildSinkV2(groups, mats) {
  const g = groups.sink;
  const { SINK_X: sx, CTOP_Y, L, WIN_X0, SINK_HOLE_HALF: half, SINK_HOLE_Z0: hz0, SINK_HOLE_Z1: hz1 } = DIM;
  const xh0 = sx - half, xh1 = sx + half, inset = 0.008;
  const bx0 = xh0 + inset, bx1 = xh1 - inset, bz0 = hz0 + inset, bz1 = hz1 - inset;
  const syBottom = 0.692, syTop = CTOP_Y - 0.008, midZ = (bz0 + bz1) / 2, wt = 0.008;
  addBounds(g, 'sink-basin-bottom', bx0, bx1, syBottom, syBottom + 0.010, bz0, bz1, mats.sinkSteel);
  addBounds(g, 'sink-wall-west', bx0, bx0 + wt, syBottom, syTop, bz0, bz1, mats.sinkSteel);
  addBounds(g, 'sink-wall-east', bx1 - wt, bx1, syBottom, syTop, bz0, bz1, mats.sinkSteel);
  addBounds(g, 'sink-wall-south', bx0 + wt, bx1 - wt, syBottom, syTop, bz0, bz0 + wt, mats.sinkSteel);
  addBounds(g, 'sink-wall-north', bx0 + wt, bx1 - wt, syBottom, syTop, bz1 - wt, bz1, mats.sinkSteel);
  addBounds(g, 'sink-divider', bx0 + wt, bx1 - wt, syBottom + 0.025, syTop - 0.028, midZ - 0.007, midZ + 0.007, mats.sinkSteel, { radius: 0.004, segments: 2 });
  for (const [ax0, ax1, az0, az1] of [
    [bx0 - 0.004, bx1 + 0.004, bz0 - 0.004, bz0 + 0.006], [bx0 - 0.004, bx1 + 0.004, bz1 - 0.006, bz1 + 0.004],
    [bx0 - 0.004, bx0 + 0.006, bz0, bz1], [bx1 - 0.006, bx1 + 0.004, bz0, bz1],
  ]) addBounds(g, 'sink-rolled-rim', ax0, ax1, syTop - 0.004, syTop + 0.004, az0, az1, mats.sinkSteel, { radius: 0.004, segments: 2 });
  for (const dz of [(bz0 + midZ) / 2, (midZ + bz1) / 2]) {
    addMesh(g, 'sink-drain-outer', new THREE.CylinderGeometry(0.036, 0.036, 0.007, 32), mats.steelDark, sx, syBottom + 0.014, dz, { cast: false });
    addMesh(g, 'sink-drain-inner', new THREE.CylinderGeometry(0.024, 0.024, 0.008, 28), mats.iron, sx, syBottom + 0.016, dz, { cast: false });
    for (let i = 0; i < 5; i++) addBounds(g, 'sink-drain-slot', sx - 0.018 + i * 0.009, sx - 0.015 + i * 0.009, syBottom + 0.020, syBottom + 0.021, dz - 0.013, dz + 0.013, mats.steelDark, { cast: false });
  }

  const fz = L - 0.060;
  addMesh(g, 'faucet-base', new THREE.CylinderGeometry(0.035, 0.04, 0.024, 32), mats.bronze, sx, CTOP_Y + 0.012, fz);
  addMesh(g, 'faucet-body', new THREE.CylinderGeometry(0.019, 0.023, 0.225, 28), mats.bronze, sx, CTOP_Y + 0.135, fz);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sx, CTOP_Y + 0.235, fz), new THREE.Vector3(sx, 1.24, fz),
    new THREE.Vector3(sx, 1.37, fz - 0.012), new THREE.Vector3(sx, 1.435, fz - 0.06),
    new THREE.Vector3(sx, 1.44, fz - 0.135), new THREE.Vector3(sx, 1.385, fz - 0.205),
    new THREE.Vector3(sx, 1.29, fz - 0.235), new THREE.Vector3(sx, 1.225, fz - 0.24),
  ]);
  addMesh(g, 'faucet-gooseneck', new THREE.TubeGeometry(curve, 72, 0.017, 14, false), mats.bronze);
  addMesh(g, 'faucet-aerator', new THREE.CylinderGeometry(0.022, 0.02, 0.036, 28), mats.bronze, sx, 1.215, fz - 0.24);
  addMesh(g, 'faucet-aerator-tip', new THREE.CylinderGeometry(0.016, 0.016, 0.007, 24), mats.steelDark, sx, 1.196, fz - 0.24);
  cylinderBetween(g, 'faucet-lever-collar', [sx + 0.02, CTOP_Y + 0.065, fz], [sx + 0.075, CTOP_Y + 0.068, fz], 0.016, 0.014, mats.bronze, 20);
  addMesh(g, 'faucet-lever-pivot', new THREE.SphereGeometry(0.021, 20, 14), mats.bronze, sx + 0.078, CTOP_Y + 0.069, fz);
  cylinderBetween(g, 'faucet-lever', [sx + 0.078, CTOP_Y + 0.075, fz], [sx + 0.116, CTOP_Y + 0.142, fz - 0.032], 0.010, 0.007, mats.bronze, 16);

  // matte clay soap pump on the counter right of the sink
  const px = WIN_X0 + 0.105, pz = L - 0.064;
  latheMesh(g, 'soap-bottle', [[0, 0], [0.031, 0], [0.038, 0.022], [0.038, 0.096], [0.026, 0.118], [0.018, 0.125], [0.018, 0.14], [0, 0.14]], mats.clay, px, CTOP_Y + 0.004, pz, { segments: 32 });
  addMesh(g, 'soap-pump-collar', new THREE.CylinderGeometry(0.020, 0.022, 0.022, 24), mats.bronze, px, CTOP_Y + 0.155, pz);
  addMesh(g, 'soap-pump-neck', new THREE.CylinderGeometry(0.009, 0.009, 0.045, 20), mats.bronze, px, CTOP_Y + 0.185, pz);
  addMesh(g, 'soap-pump-head', new RoundedBoxGeometry(0.062, 0.014, 0.018, 3, 0.006), mats.bronze, px - 0.022, CTOP_Y + 0.211, pz);
  addMesh(g, 'soap-pump-spout', new THREE.CylinderGeometry(0.006, 0.007, 0.028, 16), mats.bronze, px - 0.050, CTOP_Y + 0.198, pz);
}

// -----------------------------------------------------------------------------
// 36" two-door side-by-side fridge on the cooktop wall, just before the island
// -----------------------------------------------------------------------------
function buildFridgeV2(groups, mats) {
  const g = groups.fridge;
  const { L, CAB_D: D, CTOP_D: CT, FRIDGE_X0: x0, FRIDGE_X1: x1, UPPER_TOP: ut, WALL_T: T } = DIM;
  const cx = (x0 + x1) / 2, bay = x1 - x0;
  const frontZ = L - D - 0.075;
  const panelOuter = CT + 0.045;

  // oak surround: two side panels + top cap

  // fridge body, recessed behind the surround
  addBounds(g, 'fridge-body', x0 + 0.016, x1 - 0.016, 0.018, 1.80, L - 0.69, L - 0.030, mats.steelDark, { radius: 0.02, segments: 3 });
  addBounds(g, 'fridge-back-gap', x0 + 0.03, x1 - 0.03, 0.03, 1.78, L - 0.035, L - 0.024, mats.iron);

  // four-door front: two refrigerator doors above, two freezer doors below
  const faceGap = 0.012, outerW = bay - 0.024;
  const doorW = (outerW - faceGap) / 2;
  const topY0D = 0.82, topY1D = 1.79, botY0D = 0.060, botY1D = 0.800;
  const dZ = frontZ - 0.022;
  for (const side of [-1, 1]) {
    const dx = cx + side * (faceGap / 2 + doorW / 2);
    // refrigerator doors
    addMesh(g, `fridge-upper-door-${side < 0 ? 'w' : 'e'}`, new RoundedBoxGeometry(doorW, topY1D - topY0D, 0.046, 5, 0.017), mats.steel, dx, (topY0D + topY1D) / 2, dZ);
    // freezer doors
    addMesh(g, `fridge-lower-door-${side < 0 ? 'w' : 'e'}`, new RoundedBoxGeometry(doorW, botY1D - botY0D, 0.046, 5, 0.017), mats.steel, dx, (botY0D + botY1D) / 2, dZ);
    // long bronze/steel handles near the centre stile on the upper doors
    const hx = cx + side * 0.058;
    cylinderBetween(g, 'fridge-handle-upper', [hx, 1.08, dZ - 0.055], [hx, 1.54, dZ - 0.055], 0.0125, 0.0125, mats.steel, 18);
    for (const hy of [1.14, 1.48]) cylinderBetween(g, 'fridge-handle-upper-post', [hx, hy, dZ - 0.055], [hx, hy, dZ - 0.024], 0.008, 0.008, mats.steel, 12);
    // horizontal handles on the lower freezer doors
    const hz = dZ - 0.055;
    cylinderBetween(g, 'fridge-handle-lower', [dx - doorW * 0.28, 0.765, hz], [dx + doorW * 0.28, 0.765, hz], 0.0125, 0.0125, mats.steel, 18);
    for (const px of [dx - doorW * 0.22, dx + doorW * 0.22]) cylinderBetween(g, 'fridge-handle-lower-post', [px, 0.765, hz], [px, 0.765, dZ - 0.024], 0.008, 0.008, mats.steel, 12);
    // small temperature display, upper right door only
    addMesh(g, 'fridge-temp-display-bezel', new RoundedBoxGeometry(0.11, 0.05, 0.012, 3, 0.007), mats.charcoal, cx + 0.38, 1.62, dZ - 0.027);
    addMesh(g, 'fridge-temp-display', new THREE.PlaneGeometry(0.085, 0.032), makeTemperatureScreen(side > 0 ? '35°' : '35°'), cx + 0.38, 1.62, dZ - 0.0335, { rotY: Math.PI, cast: false, receive: false });
  }
  // water / ice dispenser in the west upper door
  const dispX = cx - bay * 0.27;
  addMesh(g, 'fridge-dispenser-bezel', new RoundedBoxGeometry(0.21, 0.34, 0.016, 4, 0.026), mats.charcoal, dispX, 1.30, dZ - 0.026);
  addMesh(g, 'fridge-dispenser-cavity', new RoundedBoxGeometry(0.15, 0.24, 0.012, 3, 0.016), mats.ovenGlass, dispX, 1.28, dZ - 0.035);
  addMesh(g, 'fridge-dispenser-paddle', new RoundedBoxGeometry(0.06, 0.085, 0.014, 3, 0.008), mats.steelDark, dispX, 1.22, dZ - 0.044);
  // bottom grille + hinge caps
  addBounds(g, 'fridge-grille', x0 + 0.03, x1 - 0.03, 0.006, 0.052, frontZ - 0.004, frontZ + 0.004, mats.iron, { radius: 0.004, segments: 2 });
  for (let i = 0; i < 3; i++) addBounds(g, 'fridge-grille-slat', x0 + 0.07, x1 - 0.07, 0.014 + i * 0.010, 0.017 + i * 0.010, frontZ + 0.004, frontZ + 0.008, mats.steelDark, { cast: false });
}

// -----------------------------------------------------------------------------
// 7'-0" x 2'-0" reeded-oak wall island closing the U, with 12" seating overhang
// -----------------------------------------------------------------------------
function buildIslandV2(groups, mats) {
  const g = groups.island;
  const { ISLAND_X0: tx0, ISLAND_X1: tx1, ISLAND_Z0: tz0, ISLAND_Z1: tz1, ISLAND_CX: cx, ISLAND_CZ: cz, BASE_TOP, TOE, CTOP_Y } = DIM;
  const bx0 = tx0 + 0.075, bx1 = tx1 - 0.075;
  const zS = tz0 + 0.3206, zN = tz1 - 0.029;
  const bcx = (bx0 + bx1) / 2, bw = bx1 - bx0;

  // single rounded stone top (84" x 24")
  addMesh(g, 'island-stone-top', new RoundedBoxGeometry(tx1 - tx0, 0.04, tz1 - tz0, 5, 0.014), mats.counter, cx, CTOP_Y - 0.02, cz);
  // slim oak under-top apron
  addBounds(g, 'island-under-top-apron', bx0, bx1, BASE_TOP - 0.026, BASE_TOP, zS - 0.006, zS + 0.01, mats.oakBase, { radius: 0.004, segments: 2 });
  addBounds(g, 'island-under-top-apron-n', bx0, bx1, BASE_TOP - 0.026, BASE_TOP, zN - 0.01, zN + 0.006, mats.oakBase, { radius: 0.004, segments: 2 });
  // base carcass + recessed toe-kick
  addBounds(g, 'island-base', bx0, bx1, TOE, BASE_TOP, zS + 0.012, zN - 0.012, mats.oakDark);
  addBounds(g, 'island-toe-kick', bx0 + 0.06, bx1 - 0.06, 0, TOE, zS + 0.04, zN - 0.04, mats.toe);
  addBounds(g, 'island-end-panel-w', bx0 - 0.018, bx0, 0, BASE_TOP, zS - 0.012, zN + 0.012, mats.oakBase, { radius: 0.004, segments: 2 });
  addBounds(g, 'island-end-panel-e', bx1, bx1 + 0.018, 0, BASE_TOP, zS - 0.012, zN + 0.012, mats.oakBase, { radius: 0.004, segments: 2 });

  // vertical reeded oak on BOTH long faces — three push-to-open drawer fields
  const pitch = 0.034, slatW = 0.022;
  const gap = 0.012;
  const fieldW = (bw - 0.036 - gap * 2) / 3;
  for (const face of ['south', 'north']) {
    const isSouth = face === 'south';
    const backZ0 = isSouth ? zS - 0.014 : zN + 0.002;
    const backZ1 = isSouth ? zS - 0.002 : zN + 0.014;
    addBounds(g, `island-reed-backing-${face}`, bx0 + 0.012, bx1 - 0.012, 0.114, BASE_TOP - 0.012, backZ0, backZ1, mats.reedBacking);
    for (let p = 0; p < 3; p++) {
      const p0 = bx0 + 0.018 + p * (fieldW + gap);
      const p1 = p0 + fieldW;
      const n = Math.max(1, Math.floor((fieldW + (pitch - slatW)) / pitch));
      const used = n * pitch - (pitch - slatW);
      const start = p0 + (fieldW - used) / 2 + slatW / 2;
      for (let i = 0; i < n; i++) {
        const x = start + i * pitch;
        const rz0 = isSouth ? zS - 0.028 : zN + 0.012;
        const rz1 = isSouth ? zS - 0.014 : zN + 0.026;
        addBounds(g, `island-reed-${face}`, x - slatW / 2, x + slatW / 2, 0.118, BASE_TOP - 0.018, rz0, rz1, mats.oakBase, { radius: 0.008, segments: 2 });
      }
    }
  }

  // two counter stools on the seating side, facing the island (north)
  makeCounterStool(g, mats, 1.75 * FT, DIM.ISLAND_Z0 - 0.1804, Math.PI + 0.045);
  makeCounterStool(g, mats, 5.25 * FT, DIM.ISLAND_Z0 - 0.1804, Math.PI - 0.040);
}

// -----------------------------------------------------------------------------
// Rice cooker, blender and air fryer in the 36" appliance nook (facing south)
// -----------------------------------------------------------------------------
function buildSmallAppliancesV2(groups, mats) {
  const g = groups.appliances;
  const { CTOP_Y, L } = DIM;
  const xR = 0.34, zR = 14.50 * FT;
  const xA = 0.34, zA = 13.10 * FT;
  const xB = 0.34, zB = 11.50 * FT;
  const xCoway = 6.25 * FT, zCoway = L - 0.345;

  // ---- rice cooker ----
  {
    const rg = group(g, 'rice-cooker');
    rg.position.set(xR, CTOP_Y, zR); rg.rotation.y = -Math.PI / 2;
    addBounds(rg, 'rice-cooker-linen-mat', -0.16, 0.16, 0.001, 0.005, -0.125, 0.125, mats.linen, { radius: 0.002, segments: 2, cast: false });
    latheMesh(rg, 'rice-cooker-body', [
      [0.0, 0.0], [0.102, 0.0], [0.122, 0.013], [0.131, 0.040], [0.130, 0.125],
      [0.122, 0.162], [0.101, 0.185], [0.068, 0.196], [0.0, 0.200],
    ], mats.white, 0, 0.014, 0, { segments: 48 });
    addMesh(rg, 'rice-cooker-foot', new THREE.CylinderGeometry(0.095, 0.095, 0.014, 36), mats.charcoal, 0, 0.008, 0);
    addTorus(rg, 'rice-cooker-shoulder-trim', 0.118, 0.006, 0, 0.184, 0, mats.bronze, { rotX: Math.PI / 2, radialSeg: 10, tubularSeg: 48 });
    addMesh(rg, 'rice-cooker-lid', new THREE.CylinderGeometry(0.097, 0.103, 0.021, 44), mats.charcoal, 0, 0.226, 0);
    addMesh(rg, 'rice-cooker-lid-dome', new THREE.SphereGeometry(0.09, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), mats.charcoal, 0, 0.235, 0, { scale: [1, 0.23, 1] });
    addMesh(rg, 'rice-cooker-knob', new THREE.CylinderGeometry(0.018, 0.022, 0.018, 24), mats.bronze, 0, 0.267, 0);
    addBounds(rg, 'rice-cooker-steam-vent', -0.028, 0.028, 0.253, 0.260, -0.052, -0.036, mats.iron, { radius: 0.004, segments: 2, cast: false });
    addMesh(rg, 'rice-cooker-control-panel', new RoundedBoxGeometry(0.080, 0.070, 0.018, 3, 0.012), mats.charcoal, 0, 0.125, -0.128);
    addMesh(rg, 'rice-cooker-display', new RoundedBoxGeometry(0.050, 0.026, 0.004, 2, 0.006), mats.screen, 0, 0.139, -0.1385, { cast: false });
    for (const bx of [-0.021, 0.021]) addMesh(rg, 'rice-cooker-button', new THREE.CylinderGeometry(0.006, 0.006, 0.004, 16), mats.bronze, bx, 0.104, -0.139, { rotX: Math.PI / 2, cast: false });
  }

  // ---- Coway-style countertop water dispenser at the west end of the sink run ----
  {
    const cg = group(g, 'coway-water-dispenser');
    cg.position.set(xCoway, CTOP_Y, zCoway);
    addBounds(cg, 'coway-linen-mat', -0.175, 0.175, 0.001, 0.005, -0.18, 0.18, mats.linen, { radius: 0.002, segments: 2, cast: false });
    addMesh(cg, 'coway-body', new RoundedBoxGeometry(0.300, 0.455, 0.280, 6, 0.045), mats.white, 0, 0.235, 0);
    addMesh(cg, 'coway-top-lid', new RoundedBoxGeometry(0.282, 0.022, 0.258, 4, 0.025), mats.cream, 0, 0.472, 0);
    addMesh(cg, 'coway-display-glass', new RoundedBoxGeometry(0.205, 0.095, 0.014, 4, 0.022), mats.blackGlass, 0, 0.395, -0.142);
    addMesh(cg, 'coway-display-screen', new RoundedBoxGeometry(0.115, 0.040, 0.004, 2, 0.006), mats.screen, 0, 0.402, -0.151, { cast: false });
    for (const bx of [-0.065, 0, 0.065]) addMesh(cg, 'coway-touch-key', new RoundedBoxGeometry(0.034, 0.007, 0.004, 2, 0.003), mats.steelDark, bx, 0.365, -0.151, { cast: false });
    addMesh(cg, 'coway-dispense-back', new RoundedBoxGeometry(0.225, 0.175, 0.014, 4, 0.020), mats.blackGlass, 0, 0.245, -0.141);
    addMesh(cg, 'coway-drip-tray', new RoundedBoxGeometry(0.235, 0.028, 0.112, 4, 0.012), mats.steelDark, 0, 0.050, -0.155);
    addBounds(cg, 'coway-drip-slot', -0.083, 0.083, 0.058, 0.061, -0.185, -0.135, mats.iron, { radius: 0.003, segments: 2, cast: false });
    for (const sx of [-0.050, 0.050]) {
      cylinderBetween(cg, 'coway-spout', [sx, 0.315, -0.130], [sx, 0.315, -0.190], 0.013, 0.013, mats.bronze, 16);
      addMesh(cg, 'coway-spout-nozzle', new THREE.CylinderGeometry(0.010, 0.012, 0.032, 16), mats.bronze, sx, 0.297, -0.190);
      addMesh(cg, 'coway-dispense-button', new RoundedBoxGeometry(0.030, 0.020, 0.012, 3, 0.006), mats.bronze, sx, 0.343, -0.151);
    }
    // a small glass under the dispenser
    latheMesh(cg, 'coway-water-glass', [[0,0],[0.030,0],[0.036,0.014],[0.036,0.100],[0.032,0.110],[0.030,0.110]], mats.glassClear, 0, 0.064, -0.165, { segments: 24 });
  }

  // ---- blender ----
  {
    const bg = group(g, 'blender');
    bg.position.set(xB, CTOP_Y, zB); bg.rotation.y = -Math.PI / 2;
    addBounds(bg, 'blender-linen-mat', -0.14, 0.14, 0.001, 0.004, -0.125, 0.125, mats.linen, { radius: 0.002, segments: 2, cast: false });
    addMesh(bg, 'blender-base', new RoundedBoxGeometry(0.17, 0.168, 0.158, 5, 0.038), mats.charcoal, 0, 0.102, 0);
    for (const fx of [-0.055, 0.055]) for (const fz of [-0.045, 0.045]) addMesh(bg, 'blender-foot', new THREE.CylinderGeometry(0.022, 0.022, 0.018, 20), mats.iron, fx, 0.010, fz);
    addMesh(bg, 'blender-collar', new THREE.CylinderGeometry(0.074, 0.080, 0.022, 36), mats.steelDark, 0, 0.196, 0);
    const blenderGlass = mats.glassClear.clone();
    blenderGlass.opacity = 0.32; blenderGlass.color = new THREE.Color(0xd7e1de); blenderGlass.roughness = 0.045; blenderGlass.envMapIntensity = 1.5;
    addMesh(bg, 'blender-pitcher', new THREE.CylinderGeometry(0.082, 0.050, 0.255, 40, 1, true), blenderGlass, 0, 0.335, 0);
    addMesh(bg, 'blender-pitcher-bottom', new THREE.CylinderGeometry(0.050, 0.050, 0.010, 36), mats.glassSmoke, 0, 0.211, 0, { cast: false });
    addMesh(bg, 'blender-smoothie', new THREE.CylinderGeometry(0.061, 0.047, 0.132, 36), new THREE.MeshStandardMaterial({ color: 0x8c9b68, roughness: 0.55 }), 0, 0.285, 0);
    addMesh(bg, 'blender-lid', new THREE.CylinderGeometry(0.086, 0.084, 0.022, 40), mats.charcoal, 0, 0.472, 0);
    addMesh(bg, 'blender-lid-cap', new THREE.CylinderGeometry(0.032, 0.037, 0.018, 28), mats.iron, 0, 0.491, 0);
    addTorus(bg, 'blender-pitcher-rim', 0.083, 0.0045, 0, 0.465, 0, mats.steelDark, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 40, cast: false });
    // handle on the +X side, visible from the front-left camera
    const hp = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.074, 0.438, 0), new THREE.Vector3(0.140, 0.405, 0), new THREE.Vector3(0.158, 0.345, 0),
      new THREE.Vector3(0.137, 0.265, 0), new THREE.Vector3(0.068, 0.235, 0),
    ]);
    addMesh(bg, 'blender-handle', new THREE.TubeGeometry(hp, 28, 0.013, 12, false), mats.charcoal);
    addMesh(bg, 'blender-dial', new THREE.CylinderGeometry(0.026, 0.026, 0.014, 28), mats.bronze, 0, 0.115, -0.086, { rotX: Math.PI / 2 });
    addMesh(bg, 'blender-dial-face', new THREE.CylinderGeometry(0.019, 0.019, 0.005, 24), mats.charcoal, 0, 0.115, -0.096, { rotX: Math.PI / 2, cast: false });
    addMesh(bg, 'blender-power-light', new THREE.SphereGeometry(0.006, 12, 8), mats.screen, 0.045, 0.158, -0.076, { cast: false });
  }

  // ---- air fryer ----
  {
    const ag = group(g, 'air-fryer');
    ag.position.set(xA, CTOP_Y, zA); ag.rotation.y = -Math.PI / 2;
    addBounds(ag, 'air-fryer-linen-mat', -0.145, 0.145, 0.001, 0.004, -0.14, 0.14, mats.linen, { radius: 0.002, segments: 2, cast: false });
    addMesh(ag, 'air-fryer-body', new RoundedBoxGeometry(0.250, 0.258, 0.260, 6, 0.064), mats.charcoal, 0, 0.172, 0);
    for (const fx of [-0.078, 0.078]) for (const fz of [-0.075, 0.075]) addMesh(ag, 'air-fryer-foot', new THREE.CylinderGeometry(0.023, 0.023, 0.022, 20), mats.iron, fx, 0.011, fz);
    addMesh(ag, 'air-fryer-basket-front', new RoundedBoxGeometry(0.205, 0.175, 0.022, 4, 0.045), mats.steelDark, 0, 0.142, -0.128);
    addMesh(ag, 'air-fryer-control-fascia', new RoundedBoxGeometry(0.218, 0.062, 0.023, 4, 0.025), mats.blackGlass, 0, 0.261, -0.134);
    addMesh(ag, 'air-fryer-display', new RoundedBoxGeometry(0.076, 0.030, 0.005, 2, 0.008), mats.screen, 0.048, 0.263, -0.148, { cast: false });
    addMesh(ag, 'air-fryer-dial', new THREE.CylinderGeometry(0.022, 0.022, 0.014, 28), mats.bronze, -0.058, 0.260, -0.149, { rotX: Math.PI / 2 });
    addMesh(ag, 'air-fryer-dial-face', new THREE.CylinderGeometry(0.015, 0.015, 0.005, 20), mats.charcoal, -0.058, 0.260, -0.158, { rotX: Math.PI / 2, cast: false });
    cylinderBetween(ag, 'air-fryer-handle', [-0.073, 0.148, -0.192], [0.073, 0.148, -0.192], 0.010, 0.010, mats.bronze, 18);
    for (const hx of [-0.060, 0.060]) cylinderBetween(ag, 'air-fryer-handle-post', [hx, 0.148, -0.137], [hx, 0.148, -0.192], 0.007, 0.007, mats.bronze, 12);
    for (let i = 0; i < 5; i++) addBounds(ag, 'air-fryer-top-vent', -0.068, 0.068, 0.300, 0.303, -0.076 + i * 0.038 - 0.005, -0.076 + i * 0.038 + 0.005, mats.iron, { radius: 0.002, segments: 2, cast: false });
  }

  // bronze outlets: one on the sink-run splash for the blender, two on the cooktop splash for rice cooker + air fryer
  addMesh(g, 'appliance-outlet-plate', new RoundedBoxGeometry(0.078, 0.112, 0.014, 3, 0.008), mats.bronze, xCoway, 1.135, L - 0.021);
  addBounds(g, 'appliance-outlet-insert', xCoway - 0.027, xCoway + 0.027, 1.110, 1.162, L - 0.031, L - 0.026, mats.iron, { radius: 0.004, segments: 2, cast: false });
  for (const dy of [-0.013, 0.013]) addBounds(g, 'appliance-outlet-slot', xCoway - 0.009, xCoway + 0.009, 1.135 + dy - 0.0055, 1.135 + dy + 0.0055, L - 0.0325, L - 0.0305, mats.toe, { radius: 0.002, segments: 2, cast: false });
  for (const oz of [zR, zA, zB]) {
    addMesh(g, 'appliance-outlet-plate-ew', new RoundedBoxGeometry(0.014, 0.112, 0.078, 3, 0.008), mats.bronze, 0.022, 1.135, oz);
    addBounds(g, 'appliance-outlet-insert-ew', 0.0285, 0.034, 1.110, 1.162, oz - 0.027, oz + 0.027, mats.iron, { radius: 0.004, segments: 2, cast: false });
    for (const dy of [-0.013, 0.013]) addBounds(g, 'appliance-outlet-slot-ew', 0.0345, 0.0365, 1.135 + dy - 0.0055, 1.135 + dy + 0.0055, oz - 0.009, oz + 0.009, mats.toe, { radius: 0.002, segments: 2, cast: false });
  }
}

function makeDonabeV2(parent, mats, name, { x, y, z, scale = 1 }) {
  const g = group(parent, name);
  g.position.set(x, y, z); g.scale.setScalar(scale);
  latheMesh(g, 'donabe-pot', [
    [0.0, 0.0], [0.100, 0.0], [0.122, 0.015], [0.134, 0.075], [0.130, 0.120],
    [0.112, 0.140], [0.110, 0.132], [0.118, 0.085], [0.108, 0.035], [0.0, 0.025],
  ], mats.stonewareDark, 0, 0, 0, { segments: 48 });
  addMesh(g, 'donabe-lid', new THREE.CylinderGeometry(0.111, 0.103, 0.024, 44), mats.stonewareDark, 0, 0.140, 0);
  addMesh(g, 'donabe-lid-dome', new THREE.SphereGeometry(0.085, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mats.stonewareDark, 0, 0.151, 0, { scale: [1, 0.22, 1] });
  addMesh(g, 'donabe-knob', new THREE.CylinderGeometry(0.018, 0.024, 0.022, 24), mats.charcoal, 0, 0.184, 0);
  for (const sx of [-1, 1]) {
    addTorus(g, 'donabe-ear', 0.028, 0.008, sx * 0.138, 0.095, 0, mats.stonewareDark, { rotY: Math.PI / 2, radialSeg: 8, tubularSeg: 28 });
  }
  for (let i = 0; i < 3; i++) addMesh(g, 'donabe-lid-vent', new THREE.CylinderGeometry(0.005, 0.005, 0.003, 12), mats.iron, 0.038, 0.171 - i * 0.002, 0.02 * (i - 1), { cast: false });
  return g;
}

function makeTeapotV2(parent, mats, name, { x, y, z, scale = 1 }) {
  const g = group(parent, name);
  g.position.set(x, y, z); g.scale.setScalar(scale);
  latheMesh(g, 'teapot-body', [
    [0.0, 0.0], [0.052, 0.0], [0.074, 0.022], [0.080, 0.070], [0.068, 0.100],
    [0.048, 0.116], [0.045, 0.126], [0.0, 0.126],
  ], mats.enamel, 0, 0, 0, { segments: 40 });
  addMesh(g, 'teapot-lid', new THREE.CylinderGeometry(0.047, 0.043, 0.014, 32), mats.enamel, 0, 0.130, 0);
  addMesh(g, 'teapot-lid-knob', new THREE.SphereGeometry(0.013, 18, 12), mats.bronze, 0, 0.150, 0);
  addTorus(g, 'teapot-overhandle', 0.060, 0.008, 0, 0.148, 0, mats.bronze, { arc: Math.PI, radialSeg: 10, tubularSeg: 36 });
  const sp = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.068, 0.062, 0), new THREE.Vector3(0.105, 0.072, 0),
    new THREE.Vector3(0.137, 0.098, 0), new THREE.Vector3(0.150, 0.122, 0),
  ]);
  addMesh(g, 'teapot-spout', new THREE.TubeGeometry(sp, 24, 0.018, 12, false), mats.enamel);
  addMesh(g, 'teapot-spout-lip', new THREE.CylinderGeometry(0.014, 0.018, 0.022, 20), mats.enamel, 0.153, 0.128, 0, { rotZ: -0.5 });
  // a tiny incised band near the shoulder
  addTorus(g, 'teapot-band', 0.079, 0.0028, 0, 0.088, 0, mats.bronze, { rotX: Math.PI / 2, radialSeg: 6, tubularSeg: 36, cast: false });
  return g;
}

// -----------------------------------------------------------------------------
// Japandi styling — oak shelves, ceramics, seasonal produce, ikebana, slats
// -----------------------------------------------------------------------------
function buildDecorV2(groups, mats) {
  const g = groups.decor;
  const { W, L, CTOP_Y, WIN_X0: wx0, WIN_X1: wx1, WIN_Y0: wy0 } = DIM;

  // --- two small herb pots on the sill, with a generous 1 ft splash gap

  const kd = group(g, 'kitchen-prep-decor');
  kd.position.z = DIM.L - 17 * FT;
  // --- north prep landing: hinoki board with daikon, shiitake and edamame
  addMesh(kd, 'prep-board-main', new RoundedBoxGeometry(0.30, 0.024, 0.31, 4, 0.026), mats.oakLight, 0.325, CTOP_Y + 0.012, 4.205);
  addMesh(kd, 'prep-board-handle', new RoundedBoxGeometry(0.085, 0.024, 0.125, 4, 0.024), mats.oakLight, 0.325, CTOP_Y + 0.012, 4.42);
  addMesh(kd, 'prep-board-hole', new THREE.CylinderGeometry(0.013, 0.013, 0.002, 24), mats.oakDark, 0.325, CTOP_Y + 0.0245, 4.446, { cast: false });
  const bt = CTOP_Y + 0.024;

  // daikon radish
  addMesh(kd, 'prep-daikon', new THREE.CylinderGeometry(0.029, 0.035, 0.145, 28), mats.daikon, 0.285, bt + 0.034, 4.22, { rotZ: Math.PI / 2 });
  for (let i = 0; i < 4; i++) {
    const leaf = addMesh(kd, 'prep-daikon-leaf', new THREE.SphereGeometry(1, 10, 7), i % 2 === 0 ? mats.leaf : mats.leafLight, 0.195 - i * 0.010, bt + 0.060 + i * 0.007, 4.22 + (i - 1.5) * 0.012, { scale: [0.038, 0.004, 0.012] });
    leaf.rotation.z = 0.5 + i * 0.18;
    leaf.rotation.y = 0.5 - i * 0.5;
  }
  // shiitake mushrooms
  for (const [mx, mz, ms] of [[0.385, 4.12, 0.050], [0.415, 4.20, 0.044], [0.335, 4.305, 0.047]]) {
    addMesh(kd, 'prep-mushroom-stem', new THREE.CylinderGeometry(0.011, 0.014, 0.042, 18), mats.white, mx, bt + 0.022, mz);
    const cap = addMesh(kd, 'prep-mushroom-cap', new THREE.SphereGeometry(1, 24, 16), mats.shiitake, mx, bt + 0.050, mz, { scale: [ms, ms * 0.50, ms * 0.95] });
    cap.rotation.y = mx * 20;
    addTorus(kd, 'prep-mushroom-cap-rim', ms * 0.82, 0.005, mx, bt + 0.041, mz, mats.stoneware, { rotX: Math.PI / 2, radialSeg: 6, tubularSeg: 24, cast: false });
  }
  // two edamame pods
  for (const [ex, ez, er] of [[0.43, 4.305, 0.25], [0.47, 4.275, -0.20]]) {
    const pod = addMesh(kd, 'prep-edamame', new THREE.SphereGeometry(1, 18, 10), mats.pepperGreen, ex, bt + 0.017, ez, { scale: [0.060, 0.016, 0.019] });
    pod.rotation.y = er;
  }
  // a small thyme sprig
  for (let k = 0; k < 6; k++) {
    addMesh(kd, 'prep-thyme-leaf', new THREE.SphereGeometry(1, 8, 5), mats.leaf, 0.235 + Math.sin(k * 0.7) * 0.028, bt + 0.009, 4.31 + k * 0.014, { scale: [0.007, 0.0025, 0.021], rotY: k * 0.55, rotX: Math.PI / 2 });
  }
  makeKnife(kd, mats, 'prep-knife', { x: 0.505, y: bt, z: 4.11, rotY: -0.14 });
  addMesh(kd, 'prep-linen-fold', new RoundedBoxGeometry(0.14, 0.016, 0.17, 3, 0.008), mats.linen, 0.53, CTOP_Y + 0.008, 4.46);

  // --- runner leading up the 3 ft aisle to the back-left door
  // runner moved in front of the sink/fridge run (as marked)
  addMesh(g, 'kitchen-floor-runner', new RoundedBoxGeometry(1.90, 0.006, 0.74, 4, 0.004), mats.jute, 1.55, 0.004, 5.42, { cast: false });
  // white-oak slat feature + ensō artwork on the corridor wall, facing the door approach
  addBounds(g, 'corridor-slat-backing', W - 0.018, W, 0.10, 2.50, 3.944, 5.204, mats.reedBacking);
  for (let i = 0; i < 33; i++) {
    const z = 3.974 + i * 0.038;
    addBounds(g, 'corridor-oak-slat', W - 0.044, W - 0.018, 0.14, 2.47, z - 0.015, z + 0.015, mats.oakBase, { radius: 0.008, segments: 2 });
  }
  // oak-framed ensō canvas centred above the slats
  const artZ = 4.574;
  addMesh(g, 'corridor-enso-art', new THREE.PlaneGeometry(0.54, 0.72), mats.enso, W - 0.022, 3.01, artZ, { rotY: -Math.PI / 2, cast: false, receive: false });
  addBounds(g, 'corridor-enso-frame-top', W - 0.032, W - 0.008, 3.37, 3.40, artZ - 0.30, artZ + 0.30, mats.oak, { radius: 0.004, segments: 2 });
  addBounds(g, 'corridor-enso-frame-bottom', W - 0.032, W - 0.008, 2.62, 2.65, artZ - 0.30, artZ + 0.30, mats.oak, { radius: 0.004, segments: 2 });
  addBounds(g, 'corridor-enso-frame-left', W - 0.032, W - 0.008, 2.62, 3.40, artZ - 0.30, artZ - 0.27, mats.oak, { radius: 0.004, segments: 2 });
  addBounds(g, 'corridor-enso-frame-right', W - 0.032, W - 0.008, 2.62, 3.40, artZ + 0.27, artZ + 0.30, mats.oak, { radius: 0.004, segments: 2 });
  makeHerbPot(g, mats, 'corridor-floor-herb', { x: 2.86, y: 0.004, z: 3.704, scale: 1.55, potMat: mats.stonewareDark, seed: 77 });

  const idg = group(g, 'island-decor');
  idg.position.z = DIM.ISLAND_Z0 - 0.9144;
  // --- island top: linen runner, two place settings, ikebana, cast-iron teapot
  const top = CTOP_Y;
  addMesh(idg, 'island-linen-runner', new RoundedBoxGeometry(1.42, 0.004, 0.34, 4, 0.002), mats.linen, 1.0668, top + 0.004, 1.27, { cast: false });
  const rt = top + 0.006;
  const seatX = [1.75 * FT, 5.25 * FT];
  const bowMats = [mats.stoneware, mats.stonewareDark];
  seatX.forEach((x, i) => {
    makeBowl(idg, `island-place-bowl-${i + 1}`, { x, y: rt, z: 1.205, r: 0.083, h: 0.053, mat: bowMats[i] });
    // nashi pear resting in each bowl
    const pear = addMesh(idg, 'island-nashi-pear', new THREE.SphereGeometry(1, 26, 18), mats.lemon, x, rt + 0.070, 1.205, { scale: [0.036, 0.043, 0.036] });
    pear.rotation.y = i * 1.3;
    cylinderBetween(idg, 'pear-stem', [x, rt + 0.110, 1.205], [x + 0.008, rt + 0.135, 1.203], 0.004, 0.003, mats.oakDark, 8);
    // pair of oak chopsticks on a small stone rest
    for (const dx of [-0.007, 0.007]) {
      cylinderBetween(idg, 'island-chopstick', [x + 0.145 + dx, rt + 0.008, 1.105], [x + 0.137 + dx, rt + 0.008, 1.315], 0.0032, 0.0042, mats.oakDark, 8);
    }
    addMesh(idg, 'island-chopstick-rest', new RoundedBoxGeometry(0.055, 0.014, 0.038, 3, 0.010), i === 0 ? mats.clay : mats.stoneware, x + 0.139, rt + 0.006, 1.295);
    // handleless stoneware teacup
    makeBowl(idg, `island-teacup-${i + 1}`, { x: x - 0.135, y: rt, z: 1.36, r: 0.036, h: 0.055, mat: i === 0 ? mats.clay : mats.stoneware });
  });
  // centre ikebana — a single quiet branch
  makeEucalyptusVase(idg, mats, 'island-ikebana', { x: 1.0668, y: rt, z: 1.385, scale: 0.66, seed: 41 });
  // cast-iron teapot on a walnut coaster at the east end
  addMesh(idg, 'island-teapot-trivet', new RoundedBoxGeometry(0.205, 0.012, 0.205, 4, 0.035), mats.oakDark, 1.925, top + 0.008, 1.30);
  makeTeapotV2(idg, mats, 'island-cast-iron-teapot', { x: 1.925, y: top + 0.014, z: 1.30, scale: 0.88 });
  // small ceramic tea caddy at the west end
  latheMesh(idg, 'island-tea-caddy', [[0,0],[0.045,0],[0.052,0.012],[0.052,0.085],[0.040,0.105],[0.025,0.110],[0.025,0.128],[0,0.128]], mats.clay, 0.24, top + 0.006, 1.34, { segments: 32 });
  addMesh(idg, 'island-tea-caddy-lid', new THREE.CylinderGeometry(0.030, 0.030, 0.012, 24), mats.oak, 0.24, top + 0.143, 1.34);
}

// -----------------------------------------------------------------------------
// South-wall mirror, paper sconces and oak ledge above the island seating
// -----------------------------------------------------------------------------
function buildSouthWallDecorV2(groups, mats) {
  const sw = groups.southWall;
  const cx = 0.80, my = 1.82, gap = 0.64;
  // two paper-shade sconces
  for (const side of [-1, 1]) {
    const sx = cx + side * gap;
    addMesh(sw, 'sconce-backplate', new THREE.CylinderGeometry(0.052, 0.052, 0.018, 32), mats.bronze, sx, 1.94, 0.014, { rotX: Math.PI / 2 });
    cylinderBetween(sw, 'sconce-arm', [sx, 1.94, 0.026], [sx, 1.94, 0.12], 0.008, 0.008, mats.bronze, 16);
    addMesh(sw, 'sconce-paper-shade', new THREE.CylinderGeometry(0.065, 0.100, 0.155, 40, 1, true), mats.paperShade, sx, 1.988, 0.155);
    addTorus(sw, 'sconce-bottom-ring', 0.100, 0.005, sx, 1.9105, 0.155, mats.oak, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 48 });
    addTorus(sw, 'sconce-top-ring', 0.065, 0.004, sx, 2.0655, 0.155, mats.oak, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 40 });
    // horizontal bamboo ribs around the paper shade
    for (const yy of [1.948, 2.006]) {
      const rr = 0.065 + (0.100 - 0.065) * ((2.0655 - yy) / 0.155);
      addTorus(sw, 'sconce-shade-rib', rr, 0.0024, sx, yy, 0.155, mats.lanternRib, { rotX: Math.PI / 2, radialSeg: 6, tubularSeg: 40, cast: false });
    }
    addMesh(sw, 'sconce-bulb', new THREE.SphereGeometry(0.024, 20, 14), mats.bulb, sx, 1.975, 0.155, { cast: false });
    addMesh(sw, 'sconce-bulb-cap', new THREE.CylinderGeometry(0.017, 0.022, 0.04, 20), mats.bronze, sx, 1.93, 0.155);
  }


}

// -----------------------------------------------------------------------------
// Two handmade washi paper lanterns over the island
// -----------------------------------------------------------------------------
function buildPaperPendantsV2(groups, mats) {
  const { H } = DIM;
  const specs = [
    { name: 'washi-pendant-west', x: 1.75 * FT, z: DIM.ISLAND_CZ - 0.0192, cy: 2.035, rx: 0.205, ry: 0.210 },
    { name: 'washi-pendant-east', x: 5.25 * FT, z: DIM.ISLAND_CZ - 0.0192, cy: 2.155, rx: 0.168, ry: 0.175 },
    { name: 'washi-pendant-dining', x: 0.80, z: 0.92, cy: 2.26, rx: 0.270, ry: 0.175 },
  ];
  for (const sp of specs) {
    const g = group(groups.pendants, sp.name);
    const topY = sp.cy + sp.ry, bottomY = sp.cy - sp.ry;
    addMesh(g, 'pendant-ceiling-canopy', new THREE.CylinderGeometry(0.052, 0.055, 0.022, 32), mats.bronze, sp.x, H - 0.018, sp.z);
    addMesh(g, 'pendant-cord', new THREE.CylinderGeometry(0.0048, 0.0048, H - 0.02 - (topY + 0.032), 12), mats.bronze, sp.x, (H - 0.02 + topY + 0.032) / 2, sp.z);
    addMesh(g, 'pendant-socket', new THREE.CylinderGeometry(0.036, 0.040, 0.050, 26), mats.bronze, sp.x, topY + 0.034, sp.z);
    addMesh(g, 'pendant-top-cap', new THREE.CylinderGeometry(0.050, 0.058, 0.022, 30), mats.oak, sp.x, topY + 0.005, sp.z);
    addMesh(g, 'pendant-bottom-cap', new THREE.CylinderGeometry(0.052, 0.030, 0.022, 30), mats.oak, sp.x, bottomY - 0.004, sp.z);
    // paper shell: a soft egg form, open at both ends for the caps
    const pts = [];
    const steps = 34;
    for (let i = 0; i <= steps; i++) {
      const phi = Math.PI * (0.055 + 0.89 * (i / steps));
      const rr = sp.rx * Math.pow(Math.sin(phi), 0.82);
      pts.push([rr, sp.cy - sp.ry * Math.cos(phi)]);
    }
    latheMesh(g, 'washi-lantern-shell', pts, mats.paper, sp.x, 0, sp.z, { segments: 56 });
    // bamboo ribs echoing a Noguchi-style lantern
    for (const t of [0.19, 0.29, 0.39, 0.49, 0.59, 0.69, 0.79]) {
      const phi = Math.PI * t;
      const rr = sp.rx * Math.pow(Math.sin(phi), 0.82) * 1.006;
      const yy = sp.cy - sp.ry * Math.cos(phi);
      addTorus(g, 'washi-bamboo-rib', rr, 0.0028, sp.x, yy, sp.z, mats.lanternRib, { rotX: Math.PI / 2, radialSeg: 6, tubularSeg: 64, cast: false });
    }
    // a visible hand-made seam on the south face
    const seamPts = [];
    for (let i = 0; i <= 20; i++) {
      const phi = Math.PI * (0.1 + 0.8 * (i / 20));
      const rr = sp.rx * Math.pow(Math.sin(phi), 0.82) + 0.002;
      seamPts.push(new THREE.Vector3(sp.x - 0.012, sp.cy - sp.ry * Math.cos(phi), sp.z - rr));
    }
    addMesh(g, 'washi-paper-seam', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seamPts), 24, 0.0022, 6, false), mats.lanternRib, 0, 0, 0, { cast: false });
    addMesh(g, 'lantern-warm-bulb', new THREE.SphereGeometry(0.032, 18, 12), mats.bulb, sp.x, sp.cy - 0.02, sp.z, { cast: false });
  }
}


// -----------------------------------------------------------------------------
// Kitchen dining area: 4-seat white-oak table, four upholstered chairs, rug
// -----------------------------------------------------------------------------
function makeDiningChairB(parent, mats, x, z, rot = 0) {
  const g = group(parent, 'dining-chair');
  g.position.set(x, 0, z); g.rotation.y = rot;
  const seatGeo = new THREE.CylinderGeometry(0.200, 0.218, 0.065, 40, 2);
  seatGeo.scale(1, 1, 0.90);
  addMesh(g, 'dining-chair-cushion', seatGeo, mats.boucle, 0, 0.475, 0);
  const underGeo = new THREE.CylinderGeometry(0.190, 0.197, 0.024, 36);
  underGeo.scale(1, 1, 0.90);
  addMesh(g, 'dining-chair-oak-seat', underGeo, mats.oak, 0, 0.431, 0);
  const legTops = [[-.130,.432,-.100],[.130,.432,-.100],[-.130,.432,.100],[.130,.432,.100]];
  const feet = [[-.177,0,-.145],[.177,0,-.145],[-.177,0,.145],[.177,0,.145]];
  for (let i=0;i<4;i++) cylinderBetween(g,'dining-chair-leg',feet[i],legTops[i],0.012,0.018,mats.oak,14);
  for (const f of feet) addMesh(g,'dining-chair-foot',new THREE.CylinderGeometry(0.014,0.013,0.020,14),mats.bronze,f[0],0.010,f[2]);
  // curved upholstered back, 10 cm lower than the counter stools
  const pts=[]; const N=12;
  for (let i=0;i<=N;i++) { const a=(i/N)*Math.PI; pts.push(new THREE.Vector3(0.200*Math.cos(a), 0.690+0.040*Math.sin(a), 0.085+0.145*Math.sin(a))); }
  const curve=new THREE.CatmullRomCurve3(pts);
  addMesh(g,'dining-chair-back',new THREE.TubeGeometry(curve,36,0.038,12,false),mats.boucle);
  addMesh(g,'dining-chair-back-cap-w',new THREE.SphereGeometry(0.038,16,10),mats.boucle,pts[0].x,pts[0].y,pts[0].z);
  addMesh(g,'dining-chair-back-cap-e',new THREE.SphereGeometry(0.038,16,10),mats.boucle,pts[N].x,pts[N].y,pts[N].z);
  cylinderBetween(g,'dining-chair-upright-w',[-0.115,0.448,0.072],[pts[0].x,pts[0].y-0.022,pts[0].z],0.015,0.016,mats.oak,12);
  cylinderBetween(g,'dining-chair-upright-e',[0.115,0.448,0.072],[pts[N].x,pts[N].y-0.022,pts[N].z],0.015,0.016,mats.oak,12);
}

function makeBanquetteB(parent, mats, cx, width) {
  const g = group(parent, 'dining-banquette'); g.position.set(cx, 0, 0);
  const w = width, d = 0.50;
  // oak plinth with forward-set seat, cream boucle cushion and three framed back pads
  addMesh(g, 'banquette-oak-base', new RoundedBoxGeometry(w, 0.36, d, 5, 0.035), mats.oakBase, 0, 0.19, 0.285);
  addMesh(g, 'banquette-oak-backboard', new RoundedBoxGeometry(w, 0.56, 0.046, 4, 0.025), mats.oakBase, 0, 0.66, 0.043);
  addMesh(g, 'banquette-seat-cushion', new RoundedBoxGeometry(w - 0.035, 0.105, d - 0.025, 6, 0.045), mats.boucle, 0, 0.425, 0.278);
  for (let i = 0; i < 3; i++) {
    addMesh(g, 'banquette-back-cushion', new RoundedBoxGeometry(0.495, 0.445, 0.105, 5, 0.040), mats.boucle, (i - 1) * 0.518, 0.705, 0.112);
  }
  // small oak end cheeks hide the base edges
  for (const sx of [-1, 1]) addMesh(g, 'banquette-oak-end-cheek', new RoundedBoxGeometry(0.050, 0.36, d + 0.012, 4, 0.025), mats.oakBase, sx * (w / 2 - 0.025), 0.19, 0.29);
  return g;
}

function buildDiningB(groups, mats) {
  const g = groups.dining;
  const { W } = DIM;
  const tx = 0.755, tz = 0.875, tw = 1.50, td = 0.86, topY = 0.76;

  // woven dining rug
  addMesh(g, 'dining-jute-rug', new RoundedBoxGeometry(1.60, 0.006, 1.88, 4, 0.008), mats.jute, 0.80, 0.004, 0.88, { cast: false });

  // table top, apron, legs and stretchers
  addMesh(g, 'dining-table-top', new RoundedBoxGeometry(tw, 0.045, td, 6, 0.035), mats.oakLight, tx, topY - 0.0225, tz);
  addBounds(g, 'dining-table-apron-x', tx - tw/2 + 0.12, tx + tw/2 - 0.12, topY - 0.105, topY - 0.045, tz - td/2 + 0.105, tz - td/2 + 0.127, mats.oakBase);
  addBounds(g, 'dining-table-apron-x2', tx - tw/2 + 0.12, tx + tw/2 - 0.12, topY - 0.105, topY - 0.045, tz + td/2 - 0.127, tz + td/2 - 0.105, mats.oakBase);
  const lix = tw/2 - 0.15, liz = td/2 - 0.115;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addBounds(g, 'dining-table-leg', tx + sx*lix - 0.030, tx + sx*lix + 0.030, 0, topY - 0.045, tz + sz*liz - 0.030, tz + sz*liz + 0.030, mats.oakBase, { radius: 0.007, segments: 3 });
  }
  for (const sz of [-1, 1]) {
    addBounds(g, 'dining-table-stretcher-x', tx - lix + 0.03, tx + lix - 0.03, 0.165, 0.195, tz + sz*liz - 0.022, tz + sz*liz + 0.022, mats.oakBase, { radius: 0.005, segments: 2 });
  }
  for (const sx of [-1, 1]) {
    addBounds(g, 'dining-table-stretcher-z', tx + sx*lix - 0.022, tx + sx*lix + 0.022, 0.195, 0.225, tz - liz + 0.03, tz + liz - 0.03, mats.oakBase, { radius: 0.005, segments: 2 });
  }

  // runner + four place settings
  addMesh(g, 'dining-linen-runner', new RoundedBoxGeometry(1.20, 0.004, 0.30, 4, 0.002), mats.linen, tx, topY + 0.004, tz, { cast: false });
  const rt = topY + 0.006;
  // south-side places (two) and end places (two)
  const places = [
    { x: tx - 0.35, z: tz - 0.265, ang: 0 },       // banquette seat 1
    { x: tx + 0.35, z: tz - 0.265, ang: 0 },       // banquette seat 2
    { x: tx - 0.36, z: tz + 0.265, ang: 0 },       // north-side chair 1
    { x: tx + 0.36, z: tz + 0.265, ang: 0 },       // north-side chair 2
  ];
  places.forEach((p, i) => {
    makeBowl(g, `dining-plate-${i+1}`, { x: p.x, y: topY + 0.005, z: p.z, r: 0.087, h: 0.027, mat: i % 2 === 0 ? mats.plate : mats.stoneware });
    makeBowl(g, `dining-teacup-${i+1}`, { x: p.x + (i < 2 ? 0.155 : 0), y: topY + 0.005, z: p.z + (i < 2 ? 0.02 : 0.125), r: 0.033, h: 0.049, mat: i < 2 ? mats.clay : mats.stonewareDark });
    for (const d of [-0.008, 0.008]) {
      if (i < 2) cylinderBetween(g, 'dining-chopstick', [p.x - 0.055 + d, topY + 0.012, p.z + 0.095], [p.x - 0.047 + d, topY + 0.012, p.z + 0.255], 0.003, 0.004, mats.oakDark, 8);
      else cylinderBetween(g, 'dining-chopstick', [p.x - 0.095, topY + 0.012, p.z - 0.055 + d], [p.x - 0.255, topY + 0.012, p.z - 0.047 + d], 0.003, 0.004, mats.oakDark, 8);
    }
    // small folded linen napkin at each place
    addMesh(g, 'dining-napkin', new RoundedBoxGeometry(0.075, 0.010, 0.050, 3, 0.006), mats.linen, p.x + (i < 2 ? -0.135 : -0.085), topY + 0.010, p.z + (i < 2 ? 0.0 : 0.10), { rotY: p.ang + 0.12 });
  });
  // centrepiece: small ikebana + low bowl of nashi pears
  makeEucalyptusVase(g, mats, 'dining-ikebana', { x: tx, y: topY + 0.006, z: tz + 0.03, scale: 0.64, seed: 91 });
  makeBowl(g, 'dining-pear-bowl', { x: tx + 0.24, y: topY + 0.006, z: tz + 0.065, r: 0.092, h: 0.050, mat: mats.stonewareDark });
  for (const [dx, dz, dy] of [[-0.04, 0.0, .045], [0.035, 0.012, .046], [0.0, -0.035, .055]]) {
    addMesh(g, 'dining-nashi-pear', new THREE.SphereGeometry(1, 22, 16), mats.lemon, tx + 0.24 + dx, topY + 0.060 + dy, tz + 0.065 + dz, { scale: [0.032, 0.040, 0.034] });
  }

  // four dining chairs: two on the south side, one at each end; north side stays open for the kitchen aisle
  makeBanquetteB(g, mats, 0.80, 1.56);
  makeDiningChairB(g, mats, tx - 0.36, tz + 0.66, 0);  // north-side chair 1
  makeDiningChairB(g, mats, tx + 0.36, tz + 0.66, 0);  // north-side chair 2

  // large woven wall hanging on the left wall of the dining zone
  addMesh(g, 'dining-woven-wall-disc', new THREE.CircleGeometry(0.56, 64), mats.jute, W - 0.024, 1.92, 1.06, { rotY: -Math.PI / 2, cast: false, receive: false });
  addMesh(g, 'dining-woven-inner-disc', new THREE.CircleGeometry(0.24, 48), mats.linen, W - 0.029, 1.96, 1.14, { rotY: -Math.PI / 2, cast: false, receive: false });
  addTorus(g, 'dining-wall-disc-oak-rim', 0.575, 0.024, W - 0.034, 1.92, 1.06, mats.oak, { rotY: Math.PI / 2, radialSeg: 10, tubularSeg: 80 });
  addTorus(g, 'dining-wall-disc-inner-rim', 0.252, 0.010, W - 0.039, 1.96, 1.14, mats.oak, { rotY: Math.PI / 2, radialSeg: 8, tubularSeg: 56 });
  // peg + linen cord for the wall disc
  addMesh(g, 'dining-wall-disc-peg', new THREE.CylinderGeometry(0.020, 0.026, 0.085, 20), mats.oak, W - 0.042, 2.56, 1.06, { rotZ: Math.PI / 2 });
  cylinderBetween(g, 'dining-wall-disc-cord-l', [W - 0.035, 2.55, 1.06], [W - 0.037, 2.47, 0.72], 0.004, 0.004, mats.linen, 8);
  cylinderBetween(g, 'dining-wall-disc-cord-r', [W - 0.035, 2.55, 1.06], [W - 0.037, 2.47, 1.40], 0.004, 0.004, mats.linen, 8);
}

// -----------------------------------------------------------------------------
// Lighting rig: tall window sun, washi lanterns, sconces, hood + cabinet LEDs
// -----------------------------------------------------------------------------

// -----------------------------------------------------------------------------
// View 2 utility / laundry wing: washer, stone utility counter + sink, tile, shelving
// -----------------------------------------------------------------------------
function buildUtilityB2(groups, mats) {
  const g = groups.utility;
  const { WING_X0: wx0, WING_X1: wx1, WING_Z0: wz0, L, DOOR_X0: dx0, DOOR_X1: dx1 } = DIM;
  const z0 = wz0;
  const washerX0 = 17.45 * FT, washerX1 = 19.94 * FT, wcx = (washerX0 + washerX1) / 2, ww = washerX1 - washerX0;

  // ---------- washing machine at the far west end, as drawn in Dapur View 2 ----------
  const wg = group(g, 'washing-machine');
  wg.position.set(wx1 - 0.30, 0, z0 + 0.02 + ww / 2);
  wg.rotation.y = -Math.PI / 2;  // front faces east, toward the kitchen opening / fridge direction
  addMesh(wg, 'washer-body', new RoundedBoxGeometry(ww - 0.010, 0.82, 0.60, 6, 0.030), mats.cream, 0, 0.440, 0);
  addBounds(wg, 'washer-plinth', -ww / 2 + 0.03, ww / 2 - 0.03, 0.0, 0.045, -0.27, 0.26, mats.charcoal, { radius: 0.010, segments: 2 });
  addTorus(wg, 'washer-door-ring', 0.235, 0.026, 0, 0.445, 0.310, mats.bronze, { radialSeg: 18, tubularSeg: 64 });
  addMesh(wg, 'washer-door-glass', new THREE.CircleGeometry(0.205, 48), mats.ovenGlass, 0, 0.445, 0.314, { cast: false, receive: false });
  addTorus(wg, 'washer-drum-ring', 0.145, 0.012, 0, 0.445, 0.316, mats.steelDark, { radialSeg: 10, tubularSeg: 48 });
  addMesh(wg, 'washer-drum-glass', new THREE.CircleGeometry(0.130, 40), mats.blackGlass, 0, 0.445, 0.318, { cast: false, receive: false });
  addMesh(wg, 'washer-door-handle', new RoundedBoxGeometry(0.18, 0.030, 0.030, 4, 0.012), mats.bronze, 0.145, 0.54, 0.336);
  addMesh(wg, 'washer-control-strip', new RoundedBoxGeometry(ww - 0.055, 0.092, 0.018, 3, 0.010), mats.cream, 0, 0.855, 0.306);
  addMesh(wg, 'washer-dial', new THREE.CylinderGeometry(0.027, 0.027, 0.016, 28), mats.bronze, -ww * 0.31, 0.855, 0.324, { rotX: Math.PI / 2 });
  addMesh(wg, 'washer-dial-face', new THREE.CylinderGeometry(0.020, 0.020, 0.006, 24), mats.charcoal, -ww * 0.31, 0.855, 0.333, { rotX: Math.PI / 2, cast: false });
  addMesh(wg, 'washer-display', new RoundedBoxGeometry(0.092, 0.035, 0.005, 2, 0.006), mats.screen, 0, 0.857, 0.318, { cast: false });
  for (let i = 0; i < 3; i++) addMesh(wg, 'washer-button', new THREE.CylinderGeometry(0.008, 0.008, 0.006, 16), mats.steelDark, ww * 0.18 + i * 0.035, 0.854, 0.322, { rotX: Math.PI / 2, cast: false });

  // ---------- wall-mounted laundry storage on the WEST wall behind the washer ----------
  const wall = group(groups.utility, 'laundry-wall-group');
  const wL0 = wz0 + 0.22, wL1 = L - 0.22, wLc = (wL0 + wL1) / 2, wLen = wL1 - wL0;
  const wXc = wx1 - 0.125;
  for (const sy of [1.56, 2.02]) {
    addMesh(wall, 'laundry-oak-shelf', new RoundedBoxGeometry(0.25, 0.032, wLen, 4, 0.010), mats.oak, wXc, sy, wLc);
    for (const bz of [wL0 + 0.20, wL1 - 0.20]) {
      addBounds(wall, 'laundry-shelf-bracket', wx1 - 0.235, wx1 - 0.015, sy - 0.105, sy + 0.015, bz - 0.009, bz + 0.009, mats.bronze);
      addBounds(wall, 'laundry-shelf-bracket-arm', wx1 - 0.23, wx1 - 0.012, sy - 0.014, sy, bz - 0.009, bz + 0.009, mats.bronze);
    }
  }
  // lower shelf: laundry jars + woven basket
  makeGlassJar(wall, mats, 'laundry-detergent-jar', { x: wx1 - 0.12, y: 1.576, z: wL0 + 0.19, r: 0.048, h: 0.160, fillMat: mats.white, fill: 0.62, lidMat: mats.oak });
  makeGlassJar(wall, mats, 'laundry-softener-jar', { x: wx1 - 0.12, y: 1.576, z: wL0 + 0.42, r: 0.042, h: 0.125, fillMat: mats.plate, fill: 0.55, lidMat: mats.oak });
  addMesh(wall, 'laundry-woven-basket-s', new RoundedBoxGeometry(0.235, 0.275, 0.36, 4, 0.042), mats.jute, wx1 - 0.125, 1.715, wL0 + 0.74);
  addMesh(wall, 'laundry-oak-basket-lid', new RoundedBoxGeometry(0.26, 0.024, 0.39, 4, 0.020), mats.oak, wx1 - 0.125, 1.882, wL0 + 0.74);
  // upper shelf: linen stack, small herb pot and stoneware bowl
  addMesh(wall, 'laundry-towel-stack', new RoundedBoxGeometry(0.22, 0.085, 0.29, 4, 0.028), mats.linen, wx1 - 0.125, 1.620, wL0 + 0.30, { rotY: 0.06 });
  addMesh(wall, 'laundry-towel-stack-top', new RoundedBoxGeometry(0.20, 0.044, 0.24, 3, 0.018), mats.linen, wx1 - 0.125, 1.685, wL0 + 0.30, { rotY: -0.07 });
  makeHerbPot(wall, mats, 'laundry-shelf-herb', { x: wx1 - 0.125, y: 2.036, z: wL0 + 0.62, scale: 0.58, potMat: mats.clay, seed: 118 });
  makeBowl(wall, 'laundry-shelf-bowl', { x: wx1 - 0.125, y: 2.036, z: wL0 + 0.86, r: 0.075, h: 0.047, mat: mats.stonewareDark });
  // peg rail along the west wall
  cylinderBetween(wall, 'laundry-peg-rail', [wx1 - 0.035, 1.28, wL0 + 0.08], [wx1 - 0.035, 1.28, wL1 - 0.08], 0.012, 0.012, mats.bronze, 14);
  for (let i = 0; i < 6; i++) {
    const pz = wL0 + 0.17 + i * ((wLen - 0.34) / 5);
    cylinderBetween(wall, 'laundry-peg', [wx1 - 0.035, 1.28, pz], [wx1 - 0.105, 1.28, pz], 0.008, 0.010, mats.bronze, 12);
    addMesh(wall, 'laundry-peg-cap', new THREE.SphereGeometry(0.017, 14, 10), mats.bronze, wx1 - 0.110, 1.28, pz);
  }
  // hanging linen tote and towel flat against the west wall
  addMesh(wall, 'laundry-hanging-tote', new RoundedBoxGeometry(0.060, 0.43, 0.30, 4, 0.030), mats.linen, wx1 - 0.105, 1.005, wL0 + 0.27, { rotY: 0.02 });
  addMesh(wall, 'laundry-hanging-tote-strap', new RoundedBoxGeometry(0.035, 0.25, 0.05, 3, 0.012), mats.linen, wx1 - 0.095, 1.315, wL0 + 0.27, { rotZ: -0.08 });
  addMesh(wall, 'laundry-hanging-towel', new RoundedBoxGeometry(0.025, 0.39, 0.25, 4, 0.010), mats.linen, wx1 - 0.08, 1.055, wL0 + 0.70, { rotY: -0.025 });
  addMesh(wall, 'laundry-hanging-towel-fold', new RoundedBoxGeometry(0.030, 0.022, 0.27, 3, 0.008), mats.linen, wx1 - 0.085, 1.235, wL0 + 0.70);

  // doormat + a clear runner from the top door to the kitchen opening
  addMesh(g, 'utility-doormat', new RoundedBoxGeometry(0.70, 0.006, 0.52, 4, 0.010), mats.jute, (dx0 + dx1) / 2, 0.004, L - 0.66, { cast: false });
  addMesh(g, 'laundry-aisle-runner', new RoundedBoxGeometry(0.72, 0.006, 1.15, 4, 0.006), mats.jute, (dx0 + dx1) / 2, 0.004, 19.0 * FT, { cast: false });

  // one small woven basket beside the washer; the rest of the floor is deliberately clear
  const bg = group(g, 'laundry-basket');
  bg.position.set(5.82, 0.004, 6.16);
  addMesh(bg, 'basket-base', new THREE.CylinderGeometry(0.190, 0.180, 0.37, 32, 1, true), mats.jute, 0, 0.185, 0, { cast: false });
  addMesh(bg, 'basket-bottom', new THREE.CylinderGeometry(0.178, 0.178, 0.012, 32), mats.jute, 0, 0.010, 0);
  addTorus(bg, 'basket-rim', 0.190, 0.022, 0, 0.370, 0, mats.jute, { rotX: Math.PI / 2, radialSeg: 10, tubularSeg: 48 });
  addMesh(bg, 'basket-linen', new RoundedBoxGeometry(0.30, 0.062, 0.24, 4, 0.030), mats.linen, 0, 0.365, 0);
  addMesh(bg, 'basket-linen-fold', new RoundedBoxGeometry(0.25, 0.026, 0.19, 3, 0.015), mats.linen, 0.015, 0.402, 0.01, { rotY: 0.14 });
}

function buildLightsV2(scene, root, groups, mats) {
  const { W, L, H, SINK_X, RANGE_ZC, CTOP_Y, DOOR_X0: dx0, DOOR_X1: dx1, ENTRY_X0: ex0, ENTRY_X1: ex1, WING_X0: wgx0, WING_X1: wgx1, WING_Z0: wgz0 } = DIM;
  const lg = new THREE.Group();
  lg.name = 'lightingGroup';
  scene.add(lg);
  lg.add(new THREE.HemisphereLight(0xfff4e7, 0x7f6e5c, 0.34));
  lg.add(new THREE.AmbientLight(0xfff0de, 0.05));

  const sun = new THREE.DirectionalLight(0xffecd2, 2.35);
  sun.name = 'window-sun';
  sun.position.set(0.72, 4.85, L + 3.7);
  sun.target.position.set(2.60, 0.36, 3.55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.camera.left = -4.0; sun.shadow.camera.right = 4.0;
  sun.shadow.camera.top = 5.6; sun.shadow.camera.bottom = -4.4;
  sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 17;
  sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.024; sun.shadow.radius = 4;
  lg.add(sun, sun.target);

  const westSun = new THREE.DirectionalLight(0xffe8c9, 1.35);
  westSun.name = 'west-window-sun';
  westSun.position.set(16.8 * FT + 1.0, 4.3, L + 3.6);
  westSun.target.position.set(16.8 * FT, 0.45, 5.6);
  westSun.castShadow = true; westSun.shadow.mapSize.set(2048, 2048);
  westSun.shadow.camera.left = -2.9; westSun.shadow.camera.right = 2.9;
  westSun.shadow.camera.top = 2.8; westSun.shadow.camera.bottom = -2.8;
  westSun.shadow.camera.near = 0.5; westSun.shadow.camera.far = 12;
  westSun.shadow.bias = -0.0003; westSun.shadow.normalBias = 0.025; westSun.shadow.radius = 3.5;
  lg.add(westSun, westSun.target);

  const mkRect = (name, color, intensity, width, height, pos, target) => {
    const r = new THREE.RectAreaLight(color, intensity, width, height);
    r.name = name; r.position.set(...pos); r.lookAt(new THREE.Vector3(...target)); lg.add(r); return r;
  };
  mkRect('window-soft-key', 0xfff3e2, 4.2, 1.05, 1.50, [SINK_X, 2.08, L - 0.10], [SINK_X, 1.4, L - 1.55]);
  mkRect('wing-window-soft-key', 0xfff3e2, 3.7, 1.05, 1.50, [16.8 * FT, 2.08, L - 0.10], [16.8 * FT, 1.4, L - 1.55]);
  mkRect('hood-task-light', 0xffd7a5, 4.0, 0.58, 0.29, [0.28, 1.686, RANGE_ZC], [0.40, 1.04, RANGE_ZC]);
  mkRect('appliance-shelf-underlight', 0xffd5a2, 3.0, 1.20, 0.17, [0.30, 1.655, 12.65 * FT], [0.63, 1.05, 12.65 * FT]);
  mkRect('prep-shelf-underlight', 0xffd5a2, 1.8, 0.50, 0.16, [0.30, 1.655, 19.02 * FT], [0.63, 1.25, 19.02 * FT]);
  mkRect('laundry-wall-shelf-light', 0xffd5a2, 2.0, 1.85, 0.18, [3.46, 2.04, 5.52], [3.46, 1.35, 5.55]);

  const pend1 = new THREE.PointLight(0xffc98c, 7.0, 4.4, 2); pend1.position.set(1.75 * FT, 2.04, DIM.ISLAND_CZ - 0.0192); lg.add(pend1);
  const pend2 = new THREE.PointLight(0xffc98c, 5.5, 4.0, 2); pend2.position.set(5.25 * FT, 2.16, DIM.ISLAND_CZ - 0.0192); lg.add(pend2);
  const pend3 = new THREE.PointLight(0xffc98c, 8.0, 4.8, 2); pend3.position.set(0.80, 2.25, 0.92); lg.add(pend3);
  for (const sx of [0.80 - 0.64, 0.80 + 0.64]) {
    const s = new THREE.PointLight(0xffc784, 2.3, 2.6, 2); s.position.set(sx, 1.985, 0.29); lg.add(s);
  }
  const doorGlow = new THREE.PointLight(0xffd3a2, 1.6, 2.2, 2); doorGlow.position.set((dx0 + dx1) / 2, 1.55, L + DIM.WALL_T + 0.22); lg.add(doorGlow);
  const utilP1 = new THREE.PointLight(0xffd6a9, 4.2, 4.2, 2); utilP1.position.set(3.95, 2.45, 5.86); lg.add(utilP1);
  const utilP2 = new THREE.PointLight(0xffd6a9, 3.2, 4.0, 2); utilP2.position.set(5.25, 2.45, 5.95); lg.add(utilP2);
  const hallP = new THREE.PointLight(0xffd3a2, 1.5, 2.6, 2); hallP.position.set((ex0 + ex1) / 2, 1.85, -0.55); lg.add(hallP);

  const spot = new THREE.SpotLight(0xfff3e2, 24.0, 12, Math.PI / 2.6, 0.95, 2);
  spot.position.set(1.38, H - 0.08, ISLAND_Z_FOR_LIGHT(DIM) + 1.30); spot.target.position.set(1.38, 0.3, ISLAND_Z_FOR_LIGHT(DIM) + 1.20); lg.add(spot, spot.target);
  const spot2 = new THREE.SpotLight(0xfff0de, 16.0, 11, Math.PI / 2.6, 1.0, 2);
  spot2.position.set(1.08, H - 0.08, 0.95); spot2.target.position.set(1.02, 0.3, 1.0); lg.add(spot2, spot2.target);
  const spot3 = new THREE.SpotLight(0xfff0de, 13.0, 10, Math.PI / 2.7, 1.0, 2);
  spot3.position.set(2.45, H - 0.08, L - 1.3); spot3.target.position.set(2.50, 0.3, L - 1.4); lg.add(spot3, spot3.target);

  const fill = new THREE.DirectionalLight(0xfff1de, 1.0);
  fill.name = 'overview-fill';
  fill.position.set(2.50, 6.4, -8.0); fill.target.position.set(2.50, 1.1, 3.0);
  lg.add(fill, fill.target); fill.visible = false;
  return lg;
}

function ISLAND_Z_FOR_LIGHT(DIM) { return (DIM.ISLAND_Z0 + DIM.ISLAND_Z1) / 2; }


