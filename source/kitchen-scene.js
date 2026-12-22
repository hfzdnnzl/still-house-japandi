import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

RectAreaLightUniformsLib.init();

// -----------------------------------------------------------------------------
// 17' x 10' U-SHAPED KITCHEN — parametric scene
// X = room width (west -> east), Z = room length (south -> north), Y = up.
// All model geometry is authored in metres at real-world scale.
// -----------------------------------------------------------------------------
const FT = 0.3048;
const IN = 0.0254;

export const DIM = {
  W: 10 * FT,
  L: 17 * FT,
  H: 2.85,
  WALL_T: 0.14,
  CAB_D: 24 * IN,
  CTOP_D: 26 * IN,
  CTOP_Y: 36.2 * IN,
  CTOP_TH: 0.04,
  BASE_TOP: 36.2 * IN - 0.04,
  TOE: 0.10,
  U_FRONT: 8 * FT,
  U_LEN: 9 * FT,
  RANGE_W: 30 * IN,
  ISLAND_W: 60 * IN,
  ISLAND_TOP_D: 36 * IN,
  UPPER_BOTTOM: 1.48,
  UPPER_TOP: 2.50,
  UPPER_D: 0.34,
  DOOR_Z0: 0.32,
  DOOR_Z1: 1.22,
  DOOR_H: 2.10,
};

DIM.BACK_FRONT = DIM.L - DIM.CAB_D;
DIM.RANGE_Z0 = DIM.L - (2 * FT + 27 * IN + DIM.RANGE_W); // 10'3"
DIM.RANGE_Z1 = DIM.RANGE_Z0 + DIM.RANGE_W;
DIM.RANGE_ZC = (DIM.RANGE_Z0 + DIM.RANGE_Z1) / 2;
DIM.SINK_X = 5.5 * FT;
DIM.WIN_X0 = DIM.SINK_X - 25.2 * IN;
DIM.WIN_X1 = DIM.SINK_X + 25.2 * IN;
DIM.WIN_Y0 = 1.14;
DIM.WIN_Y1 = 2.28;
DIM.ISLAND_X0 = (DIM.W - DIM.ISLAND_W) / 2;
DIM.ISLAND_X1 = (DIM.W + DIM.ISLAND_W) / 2;
DIM.ISLAND_TOP_Z = DIM.ISLAND_TOP_D;
DIM.DW_X0 = DIM.CAB_D;
DIM.DW_X1 = DIM.CAB_D + 24 * IN;
DIM.SINK_BAY_X0 = DIM.DW_X1;
DIM.SINK_BAY_X1 = DIM.SINK_BAY_X0 + 36 * IN;
DIM.PULLOUT_X0 = DIM.SINK_BAY_X1;
DIM.PULLOUT_X1 = DIM.W - DIM.CAB_D;
DIM.SINK_HOLE_HALF = 33 * IN / 2;
DIM.SINK_HOLE_Z0 = DIM.BACK_FRONT - 0.002;
DIM.SINK_HOLE_Z1 = DIM.L - 0.115;
DIM.APPLIANCE_Z0 = 11 * FT;
DIM.APPLIANCE_Z1 = DIM.BACK_FRONT;
DIM.FRIDGE_Z0 = DIM.U_FRONT;
DIM.FRIDGE_Z1 = DIM.APPLIANCE_Z0;
DIM.FRIDGE_ZC = (DIM.FRIDGE_Z0 + DIM.FRIDGE_Z1) / 2;

export const COLORS = {
  plaster: 0xe6ddd0,
  ceiling: 0xf1ece2,
  sage: 0x7b8a70,
  sageDeep: 0x64735b,
  cream: 0xece5d8,
  oak: 0xb58a5c,
  oakDark: 0x8a6540,
  brass: 0xb48c56,
  quartz: 0xeee9df,
  charcoal: 0x242322,
  iron: 0x171817,
  steel: 0xc2c6c8,
  terracotta: 0xb87655,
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

// -----------------------------------------------------------------------------
// View / camera helpers
// -----------------------------------------------------------------------------
export function getViewSpecs() {
  return {
    cutaway: {
      type: 'perspective',
      fov: 30,
      aspect: 1.6,
      position: [1.5, 6.25, -7.0],
      target: [1.52, 1.0, 2.65],
      hide: ['ceilingGroup', 'southWallGroup', 'pendantGroup', 'hallGroup'],
    },
    perspective: {
      type: 'perspective',
      fov: 65,
      aspect: 1.5,
      position: [1.42, 1.58, 1.30],
      target: [1.40, 1.23, 4.30],
      hide: [],
    },
    range: {
      type: 'perspective',
      fov: 62,
      aspect: 1.3,
      position: [2.14, 1.62, 2.25],
      target: [0.24, 1.38, 3.56],
      hide: [],
    },
    appliances: {
      type: 'perspective',
      fov: 47,
      aspect: 1.25,
      position: [1.16, 1.58, 3.03],
      target: [2.86, 1.22, 3.94],
      hide: [],
    },
    island: {
      type: 'perspective',
      fov: 60,
      aspect: 1.5,
      position: [1.5, 1.66, 3.43],
      target: [1.52, 1.28, 0.43],
      hide: [],
    },
    plan: {
      type: 'ortho',
      aspect: 3.048 / 5.1816,
      position: [1.524, 8.5, 2.5908],
      target: [1.524, 0, 2.5908],
      up: [0, 0, 1],
      halfHeight: 2.84,
      hide: ['ceilingGroup', 'pendantGroup', 'hallGroup', 'southWallGroup'],
    },
  };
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

// =============================================================================
// Main scene builder
// =============================================================================
export function buildKitchen(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe8e3db);
  scene.environmentIntensity = 0.38;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.035);
  scene.environment = envRT.texture;

  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const tex = makeTextures(maxAniso);
  const mats = makeMaterials(tex, maxAniso);

  const root = new THREE.Group();
  root.name = 'Kitchen_17x10ft';
  scene.add(root);

  const groups = {
    structure: group(root, 'structure'),
    floor: group(root, 'floorGroup'),
    walls: group(root, 'wallsGroup'),
    ceiling: group(root, 'ceilingGroup'),
    southWall: group(root, 'southWallGroup'),
    window: group(root, 'windowGroup'),
    base: group(root, 'baseCabinets'),
    uppers: group(root, 'upperCabinets'),
    counters: group(root, 'countertops'),
    range: group(root, 'rangeGroup'),
    hood: group(root, 'hoodGroup'),
    sink: group(root, 'sinkGroup'),
    fridge: group(root, 'fridgeGroup'),
    island: group(root, 'islandGroup'),
    appliances: group(root, 'smallAppliances'),
    decor: group(root, 'decorGroup'),
    pendants: group(root, 'pendantGroup'),
    fixtures: group(root, 'lightingFixtures'),
    hall: group(root, 'hallGroup'),
  };

  buildStructure(scene, root, groups, mats, tex);
  buildBaseCabinets(groups, mats);
  buildUpperCabinets(groups, mats);
  buildCountertops(groups, mats);
  buildRange(groups, mats);
  buildHood(groups, mats);
  buildSink(groups, mats);
  buildFridge(groups, mats);
  buildIsland(groups, mats, tex);
  buildSmallAppliances(groups, mats);
  buildDecor(groups, mats);
  buildPendantsAndSconces(groups, mats);
  const lightGroup = buildLights(scene, root, groups, mats);

  return {
    scene,
    root,
    groups,
    mats,
    tex,
    lightGroup,
    environmentTexture: envRT.texture,
    dispose: () => {
      envRT.dispose();
      pmrem.dispose();
    },
  };
}

// -----------------------------------------------------------------------------
// Architecture: walls, floor, ceiling, window and the assumed east-side opening
// -----------------------------------------------------------------------------
function buildStructure(scene, root, groups, mats, tex) {
  const { W, L, H, WALL_T: T, WIN_X0: wx0, WIN_X1: wx1, WIN_Y0: wy0, WIN_Y1: wy1, DOOR_Z0: dz0, DOOR_Z1: dz1, DOOR_H: dh } = DIM;

  // Model plinth + limestone tile floor
  addBounds(
    groups.floor, 'plinth', -T - 0.035, W + T + 0.035, -0.115, -0.001, -T - 0.035, L + T + 0.035,
    mats.floorSlab, { radius: 0.014, segments: 3 }
  );
  addMesh(
    groups.floor, 'limestone-floor', new THREE.PlaneGeometry(W + 0.004, L + 0.004), mats.floor,
    W / 2, 0.002, L / 2, { rotX: -Math.PI / 2, cast: false, receive: true }
  );
  // A very discreet perimeter shadow line where floor meets walls
  addBounds(groups.floor, 'shadow-line-n', 0, W, 0.001, 0.004, L - 0.008, L, mats.toe, { cast: false });
  addBounds(groups.floor, 'shadow-line-w', 0, 0.008, 0.001, 0.004, 0, L, mats.toe, { cast: false });

  // North wall in four pieces around the window opening
  addBounds(groups.walls, 'north-wall-left', -T, wx0, 0, H, L, L + T, mats.wall);
  addBounds(groups.walls, 'north-wall-right', wx1, W + T, 0, H, L, L + T, mats.wall);
  addBounds(groups.walls, 'north-wall-below-window', wx0, wx1, 0, wy0, L, L + T, mats.wall);
  addBounds(groups.walls, 'north-wall-above-window', wx0, wx1, wy1, H, L, L + T, mats.wall);
  addBounds(groups.walls, 'west-wall', -T, 0, 0, H, -T, L + T, mats.wall);

  // East wall around the assumed cased opening
  addBounds(groups.walls, 'east-wall-south', W, W + T, 0, H, -T, dz0, mats.wall);
  addBounds(groups.walls, 'east-wall-north', W, W + T, 0, H, dz1, L + T, mats.wall);
  addBounds(groups.walls, 'east-wall-above-door', W, W + T, dh, H, dz0, dz1, mats.wall);
  // reveal lining
  addBounds(groups.walls, 'door-reveal-s', W - 0.004, W + T, 0, dh, dz0, dz0 + 0.018, mats.oakDark);
  addBounds(groups.walls, 'door-reveal-n', W - 0.004, W + T, 0, dh, dz1 - 0.018, dz1, mats.oakDark);
  addBounds(groups.walls, 'door-reveal-head', W - 0.004, W + T, dh - 0.018, dh, dz0 + 0.018, dz1 - 0.018, mats.oakDark);
  // slim black casing on the room side
  addBounds(groups.walls, 'door-casing-s', W - 0.018, W, 0, dh + 0.028, dz0 - 0.028, dz0, mats.iron);
  addBounds(groups.walls, 'door-casing-n', W - 0.018, W, 0, dh + 0.028, dz1, dz1 + 0.028, mats.iron);
  addBounds(groups.walls, 'door-casing-head', W - 0.018, W, dh, dh + 0.028, dz0 - 0.028, dz1 + 0.028, mats.iron);
  addBounds(groups.walls, 'door-threshold', W - 0.008, W + T, -0.006, 0.010, dz0 - 0.03, dz1 + 0.03, mats.stoneware, {
    radius: 0.006,
    segments: 2,
  });
  // warm hall glimpse close behind the opening (compact so it never reads as
  // a stray slab in the cutaway view)
  const hallMat = mats.wall.clone();
  hallMat.color = new THREE.Color(0xc7bdac);
  addMesh(
    groups.hall, 'hall-backdrop', new THREE.PlaneGeometry(1.55, 2.45), hallMat,
    W + T + 0.17, 1.225, (dz0 + dz1) / 2, { rotY: -Math.PI / 2, cast: false, receive: false }
  );
  addBounds(groups.hall, 'hall-floor', W + T - 0.002, W + T + 0.18, -0.012, 0.004, dz0 - 0.05, dz1 + 0.05, mats.stoneware, { cast: false });

  // South wall (a separate group so it can be hidden for the cutaway)
  addBounds(groups.southWall, 'south-wall', -T, W + T, 0, H, -T, 0, mats.wall);
  addBounds(groups.southWall, 'baseboard-south-w', 0.02, DIM.ISLAND_X0 - 0.02, 0, 0.09, 0.0, 0.018, mats.baseboard);
  addBounds(groups.southWall, 'baseboard-south-e', DIM.ISLAND_X1 + 0.02, W - 0.02, 0, 0.09, 0.0, 0.018, mats.baseboard);
  // east wall baseboard on the short piece near the south corner

  // Ceiling (hidden for cutaway & plan)
  addMesh(
    groups.ceiling, 'ceiling-plane', new THREE.PlaneGeometry(W, L), mats.ceiling,
    W / 2, H - 0.008, L / 2, { rotX: Math.PI / 2, cast: false, receive: true }
  );
  const spotPositions = [
    [0.86, 1.74], [2.19, 1.74],
    [0.80, 2.93], [2.24, 2.93],
    [0.86, 4.10], [2.20, 4.10],
  ];
  for (const [sx, sz] of spotPositions) {
    addMesh(groups.ceiling, 'downlight-trim', new THREE.TorusGeometry(0.048, 0.009, 10, 32), mats.iron, sx, H - 0.017, sz, { rotX: Math.PI / 2, cast: false });
    addMesh(groups.ceiling, 'downlight-lens', new THREE.CylinderGeometry(0.037, 0.037, 0.008, 32), mats.bulb, sx, H - 0.019, sz, { cast: false });
  }
  // a small flush light over the island
  addMesh(groups.ceiling, 'downlight-island-trim', new THREE.TorusGeometry(0.048, 0.009, 10, 32), mats.iron, 1.524, H - 0.017, 1.75, { rotX: Math.PI / 2, cast: false });
  addMesh(groups.ceiling, 'downlight-island-lens', new THREE.CylinderGeometry(0.037, 0.037, 0.008, 32), mats.bulb, 1.524, H - 0.019, 1.75, { cast: false });

  buildWindow(groups, mats);
}

function buildWindow(groups, mats) {
  const { L, WIN_X0: x0, WIN_X1: x1, WIN_Y0: y0, WIN_Y1: y1, SINK_X: cx } = DIM;
  const g = groups.window;
  const frameMat = mats.iron;
  const fw = 0.042;
  const zf0 = L - 0.018;
  const zf1 = L + 0.075;
  const addBar = (name, bx0, bx1, by0, by1) => addBounds(g, `window-${name}`, bx0, bx1, by0, by1, zf0, zf1, frameMat);
  addBar('frame-left', x0, x0 + fw, y0, y1);
  addBar('frame-right', x1 - fw, x1, y0, y1);
  addBar('frame-bottom', x0 + fw, x1 - fw, y0, y0 + fw);
  addBar('frame-top', x0 + fw, x1 - fw, y1 - fw, y1);
  // vertical glazing bars — three mullions make four lights
  for (let i = 1; i <= 3; i++) {
    const mx = x0 + ((x1 - x0) * i) / 4;
    addBounds(g, `window-mullion-v${i}`, mx - 0.013, mx + 0.013, y0 + fw, y1 - fw, zf0 + 0.012, zf1 - 0.014, frameMat);
  }
  // slim horizontal transom set two-thirds up
  const ty = y0 + (y1 - y0) * 0.64;
  addBounds(g, 'window-transom', x0 + fw, x1 - fw, ty - 0.011, ty + 0.011, zf0 + 0.014, zf1 - 0.012, frameMat);
  // Glass
  addMesh(
    g, 'window-glass', new THREE.PlaneGeometry(x1 - x0 - fw * 1.5, y1 - y0 - fw * 1.5), mats.glassClear,
    cx, (y0 + y1) / 2, L + 0.052, { cast: false, receive: false }
  );
  // A bright, soft-focus garden beyond the glass
  addMesh(
    g, 'garden-backdrop', new THREE.PlaneGeometry(2.2, 1.55), mats.garden,
    cx, 1.68, L + 0.58, { cast: false, receive: false }
  );
  // Honed stone sill with a soft nosing
  addBounds(g, 'window-sill', x0 - 0.055, x1 + 0.055, y0 - 0.036, y0 + 0.002, L - 0.125, L + 0.04, mats.counter, {
    radius: 0.009,
    segments: 3,
  });
}

// -----------------------------------------------------------------------------
// Base cabinetry — U-shaped run: west cooktop wall, north sink wall, east
// appliance + fridge wall. All doors are individual shaker fronts.
// -----------------------------------------------------------------------------
function buildBaseCabinets(groups, mats) {
  const g = groups.base;
  const {
    W, L, CAB_D, CTOP_D, TOE, BASE_TOP, U_FRONT, BACK_FRONT, RANGE_Z0, RANGE_Z1,
    APPLIANCE_Z0,
  } = DIM;
  const y0 = TOE + 0.003;
  const y1 = BASE_TOP - 0.003;
  const cy = (y0 + y1) / 2;
  const frontH = y1 - y0;
  const F_OFF = 0.011;

  // --- Carcasses ---
  addBounds(g, 'base-west-south-carcass', 0, CAB_D, TOE, BASE_TOP, U_FRONT, RANGE_Z0, mats.sage);
  addBounds(g, 'base-west-north-carcass', 0, CAB_D, TOE, BASE_TOP, RANGE_Z1, BACK_FRONT, mats.sage);
  addBounds(g, 'base-west-corner-carcass', 0, CAB_D, TOE, BASE_TOP, BACK_FRONT, L, mats.sage);
  addBounds(g, 'base-west-end-panel', 0, CTOP_D, 0, BASE_TOP, U_FRONT - 0.018, U_FRONT, mats.sage);
  addBounds(g, 'toe-west', CAB_D - 0.062, CAB_D - 0.004, 0, TOE, U_FRONT, L, mats.toe);
  addBounds(g, 'base-east-appliance-carcass', W - CAB_D, W, TOE, BASE_TOP, APPLIANCE_Z0, BACK_FRONT, mats.sage);
  addBounds(g, 'base-east-corner-carcass', W - CAB_D, W, TOE, BASE_TOP, BACK_FRONT, L, mats.sage);
  addBounds(g, 'base-east-end-panel', W - CTOP_D, W, 0, BASE_TOP, APPLIANCE_Z0 - 0.018, APPLIANCE_Z0, mats.sage);
  addBounds(g, 'toe-east', W - CAB_D + 0.004, W - CAB_D + 0.062, 0, TOE, APPLIANCE_Z0, L, mats.toe);
  addBounds(g, 'base-north-carcass', CAB_D, W - CAB_D, TOE, BASE_TOP, BACK_FRONT, L, mats.sage);
  addBounds(g, 'toe-north', CAB_D, W - CAB_D, 0, TOE, BACK_FRONT + 0.004, BACK_FRONT + 0.062, mats.toe);

  // --- West run fronts (facing +X) ---
  const westAnchorX = CAB_D + F_OFF;
  const westRot = Math.PI / 2;
  doubleDoor(g, 'west-south-prep-doors', {
    width: RANGE_Z0 - U_FRONT, height: frontH, cy, anchor: { cx: westAnchorX, cz: (U_FRONT + RANGE_Z0) / 2 },
    rotY: westRot, mat: mats.sage, hardwareMat: mats.brass, knobY: 0.072,
  });
  doubleDoor(g, 'west-north-prep-doors', {
    width: BACK_FRONT - RANGE_Z1, height: frontH, cy, anchor: { cx: westAnchorX, cz: (RANGE_Z1 + BACK_FRONT) / 2 },
    rotY: westRot, mat: mats.sage, hardwareMat: mats.brass, knobY: 0.072,
  });
  singleDoor(g, 'west-corner-door', {
    width: (L - BACK_FRONT) - 0.012, height: frontH, cy, anchor: { cx: westAnchorX, cz: (BACK_FRONT + L) / 2 },
    rotY: westRot, mat: mats.sage, hardwareMat: mats.brass, knobX: 0.22, knobY: 0.072,
  });

  // --- East run fronts (facing -X) ---
  const eastAnchorX = W - CAB_D - F_OFF;
  const eastRot = -Math.PI / 2;
  singleDoor(g, 'east-corner-door', {
    width: (L - BACK_FRONT) - 0.012, height: frontH, cy, anchor: { cx: eastAnchorX, cz: (BACK_FRONT + L) / 2 },
    rotY: eastRot, mat: mats.sage, hardwareMat: mats.brass, knobX: 0.22, knobY: 0.072,
  });
  const bayW = (BACK_FRONT - APPLIANCE_Z0) / 2; // two 24" bays
  for (let i = 0; i < 2; i++) {
    const cz = APPLIANCE_Z0 + bayW * (i + 0.5);
    drawerStack(g, `east-appliance-${i === 0 ? 'south' : 'north'}-bay`, {
      anchor: { cx: eastAnchorX, cz }, rotY: eastRot, bayWidth: bayW, y0, y1, mat: mats.sage,
      hardwareMat: mats.brass, innerMarginX: 0.006,
    });
  }

  // --- North run fronts (facing -Z) ---
  const northAnchorZ = BACK_FRONT - F_OFF;
  const northRot = Math.PI;
  const dwCenter = (DIM.DW_X0 + DIM.DW_X1) / 2;
  const dwW = DIM.DW_X1 - DIM.DW_X0;
  const dw = addFront(g, 'integrated-dishwasher', {
    w: dwW - 0.008, h: frontH, mat: mats.sage, hardwareMat: mats.brass, style: 'slab',
    handles: [{ type: 'pullH', x: 0, y: frontH / 2 - 0.075, len: 0.42, mat: mats.steel }],
    cx: dwCenter, cy, cz: northAnchorZ, rotY: northRot,
  });
  addBounds(dw, 'dw-control-band', -0.19, 0.19, frontH / 2 - 0.035, frontH / 2 - 0.024, 0.010, 0.014, mats.steelDark, { cast: false });
  addBounds(dw, 'dw-display', -0.02, 0.02, frontH / 2 - 0.032, frontH / 2 - 0.027, 0.014, 0.018, mats.screen, { cast: false });
  for (const px of [-0.12, -0.09, 0.09, 0.12]) {
    addMesh(dw, 'dw-button', new THREE.CylinderGeometry(0.0045, 0.0045, 0.004, 10), mats.iron, px, frontH / 2 - 0.0295, 0.015, { rotX: Math.PI / 2, cast: false });
  }
  doubleDoor(g, 'sink-base-doors', {
    width: DIM.SINK_BAY_X1 - DIM.SINK_BAY_X0, height: frontH, cy,
    anchor: { cx: (DIM.SINK_BAY_X0 + DIM.SINK_BAY_X1) / 2, cz: northAnchorZ },
    rotY: northRot, mat: mats.sage, hardwareMat: mats.brass, knobY: 0.072,
  });
  singleDoor(g, 'pullout-door', {
    width: (DIM.PULLOUT_X1 - DIM.PULLOUT_X0) - 0.008, height: frontH, cy,
    anchor: { cx: (DIM.PULLOUT_X0 + DIM.PULLOUT_X1) / 2, cz: northAnchorZ },
    rotY: northRot, mat: mats.sage, hardwareMat: mats.brass, knobX: 0.09, knobY: 0.072,
  });
}

// -----------------------------------------------------------------------------
// Upper cabinetry
// -----------------------------------------------------------------------------
function buildUpperCabinets(groups, mats) {
  const g = groups.uppers;
  const {
    W, L, UPPER_D, UPPER_BOTTOM: ub, UPPER_TOP: ut, WIN_X0: wx0, WIN_X1: wx1,
    APPLIANCE_Z0: az0, BACK_FRONT: bf,
  } = DIM;
  const ud = UPPER_D;
  const F = 0.011;
  const frontH = ut - ub - 0.016;
  const cy = (ub + ut) / 2;

  // --- North wall: flanking cabinets in warm cream ---
  const nlX0 = 0.035;
  const nlX1 = wx0 - 0.038;
  const nrX0 = wx1 + 0.038;
  const nrX1 = W - ud - 0.018;
  addBounds(g, 'upper-north-left-carcass', nlX0, nlX1, ub, ut, L - ud + 0.010, L - 0.012, mats.cream);
  addBounds(g, 'upper-north-right-carcass', nrX0, nrX1, ub, ut, L - ud + 0.010, L - 0.012, mats.cream);
  const northUpperZ = L - ud - F;
  const northRot = Math.PI;
  doubleDoor(g, 'upper-north-left-doors', {
    width: nlX1 - nlX0, height: frontH, cy, anchor: { cx: (nlX0 + nlX1) / 2, cz: northUpperZ },
    rotY: northRot, mat: mats.cream, hardwareMat: mats.brass, knobY: 0.072, margin: 0.003,
  });
  singleDoor(g, 'upper-north-right-door', {
    width: nrX1 - nrX0 - 0.006, height: frontH, cy, anchor: { cx: (nrX0 + nrX1) / 2, cz: northUpperZ },
    rotY: northRot, mat: mats.cream, hardwareMat: mats.brass, knobX: -0.10, knobY: 0.072,
  });
  addBounds(g, 'upper-north-left-cornice', nlX0 - 0.012, nlX1 + 0.012, ut, ut + 0.025, L - ud - 0.024, L - 0.008, mats.cream);
  addBounds(g, 'upper-north-right-cornice', nrX0 - 0.012, nrX1 + 0.012, ut, ut + 0.025, L - ud - 0.024, L - 0.008, mats.cream);

  // --- East wall: appliance upper run with built-in microwave ---
  const xC0 = W - ud;
  const xC1 = W - 0.018;
  const zColS0 = az0;
  const zColS1 = az0 + 12 * IN;
  const zMicro0 = zColS1;
  const zMicro1 = zMicro0 + 24 * IN;
  const zColN0 = zMicro1;
  const zColN1 = bf;
  const zCorner0 = bf;
  const zCorner1 = L - 0.012;
  const microOpenY0 = ub + 0.018;
  const microOpenY1 = microOpenY0 + 0.40;

  addBounds(g, 'upper-east-col-s-carcass', xC0 + 0.01, xC1, ub, ut, zColS0, zColS1 - 0.003, mats.cream);
  addBounds(g, 'upper-east-col-n-carcass', xC0 + 0.01, xC1, ub, ut, zColN0 + 0.003, zColN1, mats.cream);
  addBounds(g, 'upper-east-col-micro-top-carcass', xC0 + 0.01, xC1, microOpenY1 + 0.035, ut, zMicro0 + 0.003, zMicro1 - 0.003, mats.cream);
  addBounds(g, 'upper-east-col-micro-back', xC1 - 0.035, xC1, ub, microOpenY1 + 0.04, zMicro0, zMicro1, mats.cream);
  addBounds(g, 'upper-east-col-micro-bottom', xC0 + 0.01, xC1, ub, microOpenY0, zMicro0, zMicro1, mats.cream);
  addBounds(g, 'upper-east-corner-carcass', xC0 + 0.01, xC1, ub, ut, zCorner0 + 0.003, zCorner1, mats.cream);

  const eastUpperX = xC0 - F;
  const eastRot = -Math.PI / 2;
  singleDoor(g, 'upper-east-narrow-s-door', {
    width: zColS1 - zColS0 - 0.006, height: frontH, cy, anchor: { cx: eastUpperX, cz: (zColS0 + zColS1) / 2 },
    rotY: eastRot, mat: mats.cream, hardwareMat: mats.brass, knobX: 0.10, knobY: 0.072,
  });
  singleDoor(g, 'upper-east-narrow-n-door', {
    width: zColN1 - zColN0 - 0.006, height: frontH, cy, anchor: { cx: eastUpperX, cz: (zColN0 + zColN1) / 2 },
    rotY: eastRot, mat: mats.cream, hardwareMat: mats.brass, knobX: -0.10, knobY: 0.072,
  });
  const topY0 = microOpenY1 + 0.035;
  const topDoorH = ut - topY0 - 0.014;
  doubleDoor(g, 'upper-east-over-microwave-doors', {
    width: zMicro1 - zMicro0, height: topDoorH, cy: topY0 + 0.007 + topDoorH / 2,
    anchor: { cx: eastUpperX, cz: (zMicro0 + zMicro1) / 2 },
    rotY: eastRot, mat: mats.cream, hardwareMat: mats.brass, knobY: 0.068, margin: 0.003,
  });
  doubleDoor(g, 'upper-east-corner-doors', {
    width: zCorner1 - zCorner0, height: frontH, cy, anchor: { cx: eastUpperX, cz: (zCorner0 + zCorner1) / 2 },
    rotY: eastRot, mat: mats.cream, hardwareMat: mats.brass, knobY: 0.072, margin: 0.003,
  });
  addBounds(g, 'upper-east-cornice', xC0 - 0.024, xC1 + 0.012, ut, ut + 0.025, az0 - 0.012, L - 0.008, mats.cream);

  // Brushed-metal trim lining the cream cabinet niche for the microwave
  const mwZ0 = zMicro0 + 0.006;
  const mwZ1 = zMicro1 - 0.006;
  addBounds(g, 'microwave-niche-trim-s', eastUpperX + 0.003, eastUpperX + 0.02, microOpenY0, microOpenY1, mwZ0, mwZ0 + 0.015, mats.steelDark);
  addBounds(g, 'microwave-niche-trim-n', eastUpperX + 0.003, eastUpperX + 0.02, microOpenY0, microOpenY1, mwZ1 - 0.015, mwZ1, mats.steelDark);
  addBounds(g, 'microwave-niche-trim-b', eastUpperX + 0.003, eastUpperX + 0.02, microOpenY0, microOpenY0 + 0.015, mwZ0 + 0.015, mwZ1 - 0.015, mats.steelDark);
  addBounds(g, 'microwave-niche-trim-t', eastUpperX + 0.003, eastUpperX + 0.02, microOpenY1 - 0.015, microOpenY1, mwZ0 + 0.015, mwZ1 - 0.015, mats.steelDark);

  buildMicrowave(groups, mats, {
    xFront: eastUpperX - 0.002, z0: mwZ0 + 0.015, z1: mwZ1 - 0.015, y0: microOpenY0 + 0.015, y1: microOpenY1 - 0.015,
  });
}

// -----------------------------------------------------------------------------
// Countertops — each run is separate, and the sink is a true cut-out.
// -----------------------------------------------------------------------------
function buildCountertops(groups, mats) {
  const g = groups.counters;
  const { W, L, CTOP_D, CTOP_Y, BASE_TOP, U_FRONT, RANGE_Z0, RANGE_Z1, APPLIANCE_Z0, BACK_FRONT } = DIM;
  const y0 = BASE_TOP;
  const y1 = CTOP_Y;

  // West cooktop run, interrupted by the slide-in range
  addBounds(g, 'counter-west-south', 0, CTOP_D, y0, y1, U_FRONT, RANGE_Z0, mats.counter);
  addBounds(g, 'counter-west-north', 0, CTOP_D, y0, y1, RANGE_Z1, L, mats.counter);
  // East appliance run + corner
  addBounds(g, 'counter-east', W - CTOP_D, W, y0, y1, APPLIANCE_Z0, L, mats.counter);

  // North centre run, split around the large double-bowl sink cut-out
  const xLeft = CTOP_D;
  const xRight = W - CTOP_D;
  const zFront = L - CTOP_D;
  const hx0 = DIM.SINK_X - DIM.SINK_HOLE_HALF;
  const hx1 = DIM.SINK_X + DIM.SINK_HOLE_HALF;
  const hz0 = DIM.SINK_HOLE_Z0;
  const hz1 = DIM.SINK_HOLE_Z1;
  addBounds(g, 'counter-north-left-of-sink', xLeft, hx0, y0, y1, zFront, L, mats.counter);
  addBounds(g, 'counter-north-right-of-sink', hx1, xRight, y0, y1, zFront, L, mats.counter);
  addBounds(g, 'counter-north-front-lip', hx0, hx1, y0, y1, zFront, hz0, mats.counter);
  addBounds(g, 'counter-north-back-lip', hx0, hx1, y0, y1, hz1, L, mats.counter);
  // Four 2.5 mm bevel strips give the sink edge a crisp exposed-stone look
  addBounds(g, 'sink-cut-left-edge', hx0 - 0.0025, hx0 + 0.0025, y1 - 0.008, y1 + 0.002, hz0, hz1, mats.counter, { cast: false });
  addBounds(g, 'sink-cut-right-edge', hx1 - 0.0025, hx1 + 0.0025, y1 - 0.008, y1 + 0.002, hz0, hz1, mats.counter, { cast: false });
  addBounds(g, 'sink-cut-front-edge', hx0, hx1, y1 - 0.008, y1 + 0.002, hz0 - 0.0025, hz0 + 0.0025, mats.counter, { cast: false });
  addBounds(g, 'sink-cut-back-edge', hx0, hx1, y1 - 0.008, y1 + 0.002, hz1 - 0.0025, hz1 + 0.0025, mats.counter, { cast: false });

  // Tiled backsplash planes: north, west, east (stop at the underside of uppers)
  const bsY0 = CTOP_Y;
  const bsY1 = DIM.UPPER_BOTTOM - 0.002;
  const bsH = bsY1 - bsY0;
  const tileRepeatWorld = 0.44;
  const makeTileMat = (width, height) => {
    const t = cloneTex(mats.tileBase.map, width / tileRepeatWorld, height / tileRepeatWorld);
    const bt = cloneTex(mats.tileBase.bumpMap, width / tileRepeatWorld, height / tileRepeatWorld);
    const mt = new THREE.MeshPhysicalMaterial({
      ...mats.tileBase,
      map: t,
      bumpMap: bt,
    });
    return mt;
  };
  // north
  const northW = W - 0.03;
  addMesh(g, 'backsplash-north', new THREE.PlaneGeometry(northW, bsH), makeTileMat(northW, bsH), W / 2, bsY0 + bsH / 2, L - 0.012, {
    rotY: Math.PI, cast: false, receive: true,
  });
  // west
  const westW = DIM.U_LEN;
  addMesh(g, 'backsplash-west', new THREE.PlaneGeometry(westW, bsH), makeTileMat(westW, bsH), 0.012, bsY0 + bsH / 2, (U_FRONT + L) / 2, {
    rotY: Math.PI / 2, cast: false, receive: true,
  });
  // east (runs from the fridge bay to the back corner)
  const eastW = L - APPLIANCE_Z0;
  addMesh(g, 'backsplash-east', new THREE.PlaneGeometry(eastW, bsH), makeTileMat(eastW, bsH), W - 0.012, bsY0 + bsH / 2, (APPLIANCE_Z0 + L) / 2, {
    rotY: -Math.PI / 2, cast: false, receive: true,
  });
}

// -----------------------------------------------------------------------------
// Built-in microwave (upper east cabinet, above the small-appliance counter)
// -----------------------------------------------------------------------------
function buildMicrowave(groups, mats, { xFront, z0, z1, y0, y1 }) {
  const g = groups.uppers;
  const zc = (z0 + z1) / 2;
  const h = y1 - y0;
  const w = z1 - z0;
  const cy = (y0 + y1) / 2;
  const fx = xFront;

  // Chassis recessed into the cream cabinet
  addBounds(g, 'microwave-chassis', fx + 0.028, fx + 0.34, y0 + 0.01, y1 - 0.01, z0 + 0.01, z1 - 0.01, mats.charcoal);
  // Outer face / frame
  addBounds(g, 'microwave-face-frame', fx - 0.010, fx + 0.022, y0, y0 + 0.022, z0, z1, mats.steelDark);
  addBounds(g, 'microwave-face-frame-top', fx - 0.010, fx + 0.022, y1 - 0.022, y1, z0, z1, mats.steelDark);
  addBounds(g, 'microwave-face-frame-s', fx - 0.010, fx + 0.022, y0 + 0.022, y1 - 0.022, z0, z0 + 0.022, mats.steelDark);
  addBounds(g, 'microwave-face-frame-n', fx - 0.010, fx + 0.022, y0 + 0.022, y1 - 0.022, z1 - 0.022, z1, mats.steelDark);
  // Control column is on the right (south side) when viewed from the room.
  const ctrlW = 0.062;
  const zCtrl0 = z0 + 0.026;
  const zCtrl1 = zCtrl0 + ctrlW;
  addBounds(g, 'microwave-control-column', fx - 0.013, fx + 0.008, y0 + 0.03, y1 - 0.03, zCtrl0, zCtrl1, mats.blackGlass);
  // Glass door
  const doorZ0 = zCtrl1 + 0.012;
  const doorZ1 = z1 - 0.03;
  addBounds(g, 'microwave-door-glass', fx - 0.010, fx + 0.012, y0 + 0.035, y1 - 0.035, doorZ0, doorZ1, mats.ovenGlass);
  // Door frame
  addBounds(g, 'microwave-door-frame-top', fx - 0.014, fx + 0.006, y1 - 0.046, y1 - 0.032, doorZ0, doorZ1, mats.steel);
  addBounds(g, 'microwave-door-frame-bottom', fx - 0.014, fx + 0.006, y0 + 0.032, y0 + 0.046, doorZ0, doorZ1, mats.steel);
  addBounds(g, 'microwave-door-frame-s', fx - 0.014, fx + 0.006, y0 + 0.046, y1 - 0.046, doorZ0, doorZ0 + 0.012, mats.steel);
  addBounds(g, 'microwave-door-frame-n', fx - 0.014, fx + 0.006, y0 + 0.046, y1 - 0.046, doorZ1 - 0.012, doorZ1, mats.steel);
  // Dark window within the stainless door frame
  addBounds(g, 'microwave-door-window', fx - 0.016, fx - 0.008, y0 + 0.07, y1 - 0.07, doorZ0 + 0.038, doorZ1 - 0.038, mats.ovenGlass);
  // Display + tiny keypad in the control column
  addBounds(g, 'microwave-display-bezel', fx - 0.018, fx - 0.012, y1 - 0.105, y1 - 0.058, zCtrl0 + 0.008, zCtrl1 - 0.008, mats.charcoal);
  addBounds(g, 'microwave-display', fx - 0.020, fx - 0.016, y1 - 0.097, y1 - 0.068, zCtrl0 + 0.016, zCtrl1 - 0.016, mats.screen, { cast: false });
  for (let i = 0; i < 4; i++) {
    addBounds(g, 'microwave-key', fx - 0.019, fx - 0.012, y0 + 0.075 + i * 0.031, y0 + 0.094 + i * 0.031, zCtrl0 + 0.018, zCtrl1 - 0.018, mats.steelDark, { cast: false });
  }
  // Protruding vertical handle on the control side of the door
  const hz = doorZ0 + 0.018;
  cylinderBetween(g, 'microwave-handle', [fx - 0.062, cy - 0.115, hz], [fx - 0.062, cy + 0.115, hz], 0.0085, 0.0085, mats.steel, 14);
  for (const yy of [cy - 0.085, cy + 0.085]) {
    cylinderBetween(g, 'microwave-handle-mount', [fx - 0.012, yy, hz], [fx - 0.062, yy, hz], 0.006, 0.006, mats.steel, 10);
  }
  // Vent slits along the bottom edge
  for (let i = 0; i < 3; i++) {
    addBounds(g, 'microwave-vent', fx - 0.012, fx - 0.007, y0 + 0.005 + i * 0.005, y0 + 0.008 + i * 0.005, doorZ0, doorZ1, mats.iron, { cast: false });
  }
}

// -----------------------------------------------------------------------------
// 30" slide-in induction range with built-in oven
// -----------------------------------------------------------------------------
function buildRange(groups, mats) {
  const g = groups.range;
  const { RANGE_Z0: z0, RANGE_Z1: z1, RANGE_ZC: zc, CTOP_Y } = DIM;
  const zA = z0 + 0.006;
  const zB = z1 - 0.006;
  const topY = CTOP_Y + 0.006;

  // plinth and body
  addBounds(g, 'range-plinth', 0.045, 0.635, 0, 0.10, zA + 0.01, zB - 0.01, mats.toe);
  addBounds(g, 'range-body', 0.025, 0.655, 0.10, topY - 0.02, zA, zB, mats.steelDark);
  addBounds(g, 'range-side-shadow-s', 0.03, 0.63, 0.10, topY - 0.02, z0 + 0.001, zA, mats.iron);
  addBounds(g, 'range-side-shadow-n', 0.03, 0.63, 0.10, topY - 0.02, zB, z1 - 0.001, mats.iron);

  // Black ceramic cooktop
  addBounds(g, 'induction-cooktop', 0.03, 0.65, topY - 0.018, topY, zA + 0.005, zB - 0.005, mats.blackGlass, { radius: 0.008, segments: 2 });
  addBounds(g, 'cooktop-front-edge', 0.651, 0.661, topY - 0.022, topY - 0.004, zA + 0.01, zB - 0.01, mats.steel);
  const burnerX = [0.19, 0.485];
  const burnerZ = [zc - 0.18, zc + 0.18];
  for (const bx of burnerX) {
    for (const bz of burnerZ) {
      addTorus(g, 'induction-ring-outer', 0.068, 0.0045, bx, topY + 0.001, bz, mats.steelDark, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 48, cast: false });
      addTorus(g, 'induction-ring-inner', 0.033, 0.0035, bx, topY + 0.001, bz, mats.steelDark, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 36, cast: false });
      addMesh(g, 'induction-ring-dot', new THREE.CylinderGeometry(0.007, 0.007, 0.002, 16), mats.steelDark, bx, topY + 0.002, bz, { cast: false });
    }
  }
  // faint touch controls along the front of the glass
  for (let i = 0; i < 5; i++) {
    addBounds(g, 'induction-touch-marker', 0.646, 0.652, topY - 0.0002, topY + 0.0008, zc - 0.18 + i * 0.09 - 0.013, zc - 0.18 + i * 0.09 + 0.013, mats.steelDark, { cast: false });
  }

  // Oven door with handle + glass
  addBounds(g, 'oven-door', 0.649, 0.674, 0.142, 0.698, zA + 0.018, zB - 0.018, mats.steel, { radius: 0.010, segments: 3 });
  addBounds(g, 'oven-door-glass', 0.674, 0.679, 0.225, 0.615, zc - 0.27, zc + 0.27, mats.ovenGlass, { radius: 0.008, segments: 2 });
  addBounds(g, 'oven-inner-window', 0.679, 0.680, 0.265, 0.575, zc - 0.22, zc + 0.22, mats.blackGlass, { radius: 0.008, segments: 2, cast: false });
  // A warm little oven light hint inside the window
  addBounds(g, 'oven-light-hint', 0.6801, 0.6806, 0.29, 0.304, zc - 0.16, zc + 0.16, new THREE.MeshBasicMaterial({ color: 0xffdba6, toneMapped: false }), { cast: false });
  // Handle
  cylinderBetween(g, 'oven-handle', [0.742, 0.668, zc - 0.31], [0.742, 0.668, zc + 0.31], 0.012, 0.012, mats.steel, 20);
  for (const hz of [zc - 0.255, zc + 0.255]) {
    cylinderBetween(g, 'oven-handle-mount', [0.678, 0.668, hz], [0.742, 0.668, hz], 0.009, 0.009, mats.steelDark, 12);
  }
  // Control fascia
  addBounds(g, 'range-control-fascia', 0.65, 0.68, 0.705, topY - 0.025, zA + 0.02, zB - 0.02, mats.blackGlass, { radius: 0.007, segments: 2 });
  const knobZ = [zc - 0.245, zc - 0.085, zc + 0.085, zc + 0.245];
  for (const kz of knobZ) {
    addMesh(g, 'range-control-knob', new THREE.CylinderGeometry(0.028, 0.032, 0.024, 28), mats.steel, 0.692, 0.785, kz, { rotZ: Math.PI / 2 });
    addMesh(g, 'range-control-knob-face', new THREE.CylinderGeometry(0.022, 0.022, 0.006, 24), mats.charcoal, 0.707, 0.785, kz, { rotZ: Math.PI / 2, cast: false });
    addBounds(g, 'range-control-knob-mark', 0.710, 0.712, 0.795, 0.800, kz - 0.0015, kz + 0.0015, mats.brass, { cast: false });
  }
  addBounds(g, 'range-digital-display-bezel', 0.680, 0.689, 0.838, 0.872, zc - 0.055, zc + 0.055, mats.iron);
  addBounds(g, 'range-digital-display', 0.689, 0.691, 0.843, 0.867, zc - 0.044, zc + 0.044, mats.screen, { cast: false });
  // small steam vent
  addBounds(g, 'range-vent', 0.656, 0.678, topY - 0.035, topY - 0.024, zc - 0.18, zc + 0.18, mats.iron);
  // kick grille
  addBounds(g, 'oven-kick-grille', 0.656, 0.668, 0.105, 0.132, zc - 0.28, zc + 0.28, mats.iron);
  for (let i = 0; i < 4; i++) {
    addBounds(g, 'oven-kick-slot', 0.668, 0.671, 0.109 + i * 0.005, 0.1115 + i * 0.005, zc - 0.25, zc + 0.25, mats.steelDark, { cast: false });
  }
}

// -----------------------------------------------------------------------------
// Plaster chimney hood
// -----------------------------------------------------------------------------
function buildHood(groups, mats) {
  const g = groups.hood;
  const { RANGE_ZC: zc, H } = DIM;
  const bottom = 1.70;
  const broadTop = 1.88;
  const taperTop = 2.17;
  const halfBroad = 0.455;
  const halfTop = 0.275;

  // Lower broad canopy
  addBounds(g, 'hood-canopy', 0.008, 0.535, bottom + 0.022, broadTop, zc - halfBroad, zc + halfBroad, mats.hood, { radius: 0.010, segments: 3 });
  // Brass lip
  addBounds(g, 'hood-brass-lip', 0.004, 0.558, bottom, bottom + 0.024, zc - halfBroad - 0.012, zc + halfBroad + 0.012, mats.brassSoft, { radius: 0.006, segments: 3 });
  // Dark underside/filter + a pair of slim warm LED strips
  addBounds(g, 'hood-filter', 0.07, 0.49, bottom - 0.002, bottom + 0.006, zc - 0.34, zc + 0.34, mats.steelDark, { cast: false });
  for (const lz of [zc - 0.21, zc + 0.21]) {
    addBounds(g, 'hood-led', 0.13, 0.43, bottom - 0.006, bottom - 0.001, lz - 0.014, lz + 0.014, mats.led, { cast: false });
  }
  // Tapered plaster transition
  const hoodMat = mats.hood.clone();
  hoodMat.side = THREE.DoubleSide;
  const xIn = 0.008;
  const bd = 0.535; // front depth from wall at bottom
  const td = 0.36; // front depth at top
  const y0 = broadTop;
  const y1 = taperTop;
  const v = [
    xIn, y0, zc - halfBroad, // b0
    bd, y0, zc - halfBroad, // b1
    bd, y0, zc + halfBroad, // b2
    xIn, y0, zc + halfBroad, // b3
    xIn, y1, zc - halfTop, // t0
    td, y1, zc - halfTop, // t1
    td, y1, zc + halfTop, // t2
    xIn, y1, zc + halfTop, // t3
  ];
  const idx = [
    0, 1, 2, 0, 2, 3, // bottom
    4, 6, 5, 4, 7, 6, // top
    1, 2, 6, 1, 6, 5, // front (+X)
    3, 0, 4, 3, 4, 7, // back
    2, 3, 7, 2, 7, 6, // north side
    0, 1, 5, 0, 5, 4, // south side
  ];
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  hg.setIndex(idx);
  hg.computeVertexNormals();
  addMesh(g, 'hood-tapered-transition', hg, hoodMat, 0, 0, 0);
  // Chimney
  addBounds(g, 'hood-chimney', 0.008, 0.36, taperTop - 0.002, H, zc - halfTop, zc + halfTop, mats.hood, { radius: 0.008, segments: 2 });
  // very fine shadow reveal at the wall joint
}

// -----------------------------------------------------------------------------
// Big double-bowl sink, gooseneck brass faucet and soap dispenser
// -----------------------------------------------------------------------------
function buildSink(groups, mats) {
  const g = groups.sink;
  const { SINK_X: sx, CTOP_Y, L, WIN_X0 } = DIM;
  const xh0 = sx - DIM.SINK_HOLE_HALF;
  const xh1 = sx + DIM.SINK_HOLE_HALF;
  const hz0 = DIM.SINK_HOLE_Z0;
  const hz1 = DIM.SINK_HOLE_Z1;
  const inset = 0.008;
  const bx0 = xh0 + inset;
  const bx1 = xh1 - inset;
  const bz0 = hz0 + inset;
  const bz1 = hz1 - inset;
  const syBottom = 0.692;
  const syTop = CTOP_Y - 0.008;
  const midZ = (bz0 + bz1) / 2;
  const wt = 0.008;

  // stainless basin: bottom + four walls + centre divider
  addBounds(g, 'sink-basin-bottom', bx0, bx1, syBottom, syBottom + 0.010, bz0, bz1, mats.sinkSteel);
  addBounds(g, 'sink-wall-west', bx0, bx0 + wt, syBottom, syTop, bz0, bz1, mats.sinkSteel);
  addBounds(g, 'sink-wall-east', bx1 - wt, bx1, syBottom, syTop, bz0, bz1, mats.sinkSteel);
  addBounds(g, 'sink-wall-south', bx0 + wt, bx1 - wt, syBottom, syTop, bz0, bz0 + wt, mats.sinkSteel);
  addBounds(g, 'sink-wall-north', bx0 + wt, bx1 - wt, syBottom, syTop, bz1 - wt, bz1, mats.sinkSteel);
  addBounds(g, 'sink-divider', bx0 + wt, bx1 - wt, syBottom + 0.025, syTop - 0.028, midZ - 0.007, midZ + 0.007, mats.sinkSteel, { radius: 0.004, segments: 2 });
  // rolled top edges
  for (const [ax0, ax1, az0, az1] of [
    [bx0 - 0.004, bx1 + 0.004, bz0 - 0.004, bz0 + 0.006],
    [bx0 - 0.004, bx1 + 0.004, bz1 - 0.006, bz1 + 0.004],
    [bx0 - 0.004, bx0 + 0.006, bz0, bz1],
    [bx1 - 0.006, bx1 + 0.004, bz0, bz1],
  ]) {
    addBounds(g, 'sink-rolled-rim', ax0, ax1, syTop - 0.004, syTop + 0.004, az0, az1, mats.sinkSteel, { radius: 0.004, segments: 2 });
  }
  // drains in each bowl
  for (const dz of [(bz0 + midZ) / 2, (midZ + bz1) / 2]) {
    addMesh(g, 'sink-drain-outer', new THREE.CylinderGeometry(0.036, 0.036, 0.007, 32), mats.steelDark, sx, syBottom + 0.014, dz, { cast: false });
    addMesh(g, 'sink-drain-inner', new THREE.CylinderGeometry(0.024, 0.024, 0.008, 28), mats.iron, sx, syBottom + 0.016, dz, { cast: false });
    for (let i = 0; i < 5; i++) {
      addBounds(g, 'sink-drain-slot', sx - 0.018 + i * 0.009, sx - 0.015 + i * 0.009, syBottom + 0.020, syBottom + 0.021, dz - 0.013, dz + 0.013, mats.steelDark, { cast: false });
    }
  }

  // Faucet set behind the sink
  const fz = L - 0.085;
  addMesh(g, 'faucet-base', new THREE.CylinderGeometry(0.035, 0.04, 0.024, 32), mats.brass, sx, CTOP_Y + 0.012, fz);
  addMesh(g, 'faucet-body', new THREE.CylinderGeometry(0.019, 0.023, 0.225, 28), mats.brass, sx, CTOP_Y + 0.135, fz);
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sx, CTOP_Y + 0.235, fz),
    new THREE.Vector3(sx, 1.24, fz),
    new THREE.Vector3(sx, 1.37, fz - 0.012),
    new THREE.Vector3(sx, 1.435, fz - 0.06),
    new THREE.Vector3(sx, 1.44, fz - 0.135),
    new THREE.Vector3(sx, 1.385, fz - 0.205),
    new THREE.Vector3(sx, 1.29, fz - 0.235),
    new THREE.Vector3(sx, 1.225, fz - 0.24),
  ]);
  addMesh(g, 'faucet-gooseneck', new THREE.TubeGeometry(faucetCurve, 72, 0.017, 14, false), mats.brass);
  addMesh(g, 'faucet-aerator', new THREE.CylinderGeometry(0.022, 0.02, 0.036, 28), mats.brass, sx, 1.215, fz - 0.24);
  addMesh(g, 'faucet-aerator-tip', new THREE.CylinderGeometry(0.016, 0.016, 0.007, 24), mats.steelDark, sx, 1.196, fz - 0.24);
  // single lever mixer on a side collar
  cylinderBetween(g, 'faucet-lever-collar', [sx + 0.02, CTOP_Y + 0.065, fz], [sx + 0.075, CTOP_Y + 0.068, fz], 0.016, 0.014, mats.brass, 20);
  addMesh(g, 'faucet-lever-pivot', new THREE.SphereGeometry(0.021, 20, 14), mats.brass, sx + 0.078, CTOP_Y + 0.069, fz);
  cylinderBetween(g, 'faucet-lever', [sx + 0.078, CTOP_Y + 0.075, fz], [sx + 0.116, CTOP_Y + 0.142, fz - 0.032], 0.010, 0.007, mats.brass, 16);

  // amber glass soap pump to the left of the sink
  const px = WIN_X0 + 0.105;
  const pz = L - 0.072;
  latheMesh(g, 'soap-bottle', [
    [0.0, 0.0], [0.031, 0.0], [0.038, 0.022], [0.038, 0.096], [0.026, 0.118], [0.018, 0.125], [0.018, 0.14], [0.0, 0.14],
  ], mats.glassAmber, px, CTOP_Y + 0.004, pz, { segments: 32 });
  addMesh(g, 'soap-pump-collar', new THREE.CylinderGeometry(0.020, 0.022, 0.022, 24), mats.brass, px, CTOP_Y + 0.155, pz);
  addMesh(g, 'soap-pump-neck', new THREE.CylinderGeometry(0.009, 0.009, 0.045, 20), mats.brass, px, CTOP_Y + 0.185, pz);
  addMesh(g, 'soap-pump-head', new RoundedBoxGeometry(0.062, 0.014, 0.018, 3, 0.006), mats.brass, px - 0.022, CTOP_Y + 0.211, pz);
  addMesh(g, 'soap-pump-spout', new THREE.CylinderGeometry(0.006, 0.007, 0.028, 16), mats.brass, px - 0.050, CTOP_Y + 0.198, pz);
}

// -----------------------------------------------------------------------------
// 36" two-door side-by-side refrigerator in a sage tall unit
// -----------------------------------------------------------------------------
function buildFridge(groups, mats) {
  const g = groups.fridge;
  const { W, U_FRONT: z0, APPLIANCE_Z0: z1, FRIDGE_ZC: zc, CTOP_Y } = DIM;
  const bayW = z1 - z0; // 36"

  // Tall side panels (full height) + top bridge cabinet
  addBounds(g, 'fridge-side-panel-s', 2.36, W, 0, 2.525, z0 - 0.024, z0, mats.sage, { radius: 0.004, segments: 2 });
  addBounds(g, 'fridge-side-panel-n', 2.36, W, 0, 2.525, z1, z1 + 0.024, mats.sage, { radius: 0.004, segments: 2 });
  addBounds(g, 'fridge-upper-carcass', 2.375, W - 0.01, 1.86, 2.50, z0 + 0.004, z1 - 0.004, mats.sage);
  addBounds(g, 'fridge-top-reveal', 2.38, W - 0.01, 1.80, 1.86, z0 + 0.008, z1 - 0.008, mats.sageDeep);
  addBounds(g, 'fridge-cornice', 2.34, W, 2.50, 2.525, z0 - 0.024, z1 + 0.024, mats.sage, { radius: 0.003, segments: 2 });
  addBounds(g, 'fridge-crown-lip', 2.335, 2.365, 2.50, 2.53, z0 - 0.028, z1 + 0.028, mats.sage, { radius: 0.004, segments: 2 });

  // two shaker doors above the fridge
  const topY0 = 1.868;
  const topY1 = 2.488;
  const topH = topY1 - topY0;
  const topCy = (topY0 + topY1) / 2;
  const doorW = (bayW - 0.026) / 2;
  for (const side of [-1, 1]) {
    const worldZ = zc + side * (0.006 + doorW / 2);
    addFront(g, `fridge-upper-door-${side < 0 ? 's' : 'n'}`, {
      w: doorW, h: topH, mat: mats.sage, hardwareMat: mats.brass, style: 'shaker',
      handles: [{ type: 'pullV', x: -side * (doorW / 2 - 0.055), y: -topH / 2 + 0.15, len: 0.17 }],
      cx: 2.349, cy: topCy, cz: worldZ, rotY: -Math.PI / 2,
    });
  }

  // Outer case
  addBounds(g, 'fridge-body', 2.392, W - 0.02, 0.02, 1.80, z0 + 0.012, z1 - 0.012, mats.steelDark, { radius: 0.02, segments: 3 });
  addBounds(g, 'fridge-back-reveal', W - 0.022, W, 0.035, 1.80, z0 + 0.02, z1 - 0.02, mats.iron);

  // Two full-height doors
  const faceGap = 0.012;
  const doorZW = (bayW - 0.020 - faceGap) / 2;
  const doorH = 1.742;
  const doorCy = 0.055 + doorH / 2; // 0.926
  const doorFrontX = 2.342;
  const handleX = 2.283;
  for (const side of [-1, 1]) {
    const dz = zc + side * (faceGap / 2 + doorZW / 2);
    const door = addMesh(
      g, `fridge-door-${side < 0 ? 'refrigerator' : 'freezer'}`,
      new RoundedBoxGeometry(0.046, doorH, doorZW, 5, 0.017), mats.steel,
      doorFrontX + 0.023, doorCy, dz
    );
    // crisp shadow line around the door, from a dark gasket just behind it
    addBounds(g, 'fridge-door-gasket', 2.388, 2.398, 0.060, 1.792, dz - doorZW / 2 - 0.004, dz + doorZW / 2 + 0.004, mats.iron, { cast: false });
    // Long brushed-steel handles at the meeting stile
    const hz = zc + side * 0.046;
    cylinderBetween(g, 'fridge-handle', [handleX, 0.69, hz], [handleX, 1.53, hz], 0.0125, 0.0125, mats.steel, 20);
    for (const hy of [0.80, 1.42]) {
      cylinderBetween(g, 'fridge-handle-post', [handleX, hy, hz], [doorFrontX, hy, hz], 0.009, 0.009, mats.steel, 14);
    }
    for (const hy of [0.685, 1.535]) {
      addMesh(g, 'fridge-handle-cap', new THREE.CylinderGeometry(0.014, 0.014, 0.012, 20), mats.steelDark, handleX, hy, hz);
    }
    // small digital temperature readout near the top of each door
    addMesh(
      g, 'fridge-temp-display-bezel', new RoundedBoxGeometry(0.012, 0.058, 0.108, 3, 0.008), mats.charcoal,
      doorFrontX - 0.006, 1.655, dz, {}
    );
    addMesh(
      g, 'fridge-temp-display', new THREE.PlaneGeometry(0.085, 0.036), makeTemperatureScreen(side < 0 ? '03°' : '-18°'),
      doorFrontX - 0.0125, 1.655, dz, { rotY: -Math.PI / 2, cast: false, receive: false }
    );
  }
  // ice + water dispenser in the freezer door (north / left as viewed)
  const dispZ = zc + 0.205;
  addMesh(g, 'fridge-dispenser-bezel', new RoundedBoxGeometry(0.016, 0.34, 0.22, 4, 0.028), mats.charcoal, doorFrontX - 0.004, 1.24, dispZ);
  addMesh(g, 'fridge-dispenser-cavity', new RoundedBoxGeometry(0.012, 0.25, 0.16, 3, 0.018), mats.blackGlass, doorFrontX - 0.013, 1.22, dispZ);
  addMesh(g, 'fridge-dispenser-paddle', new RoundedBoxGeometry(0.014, 0.085, 0.07, 3, 0.008), mats.steelDark, doorFrontX - 0.023, 1.165, dispZ);
  for (let i = 0; i < 3; i++) {
    addMesh(g, 'fridge-dispenser-indicator', new THREE.SphereGeometry(0.006, 12, 8), i === 0 ? mats.screen : mats.steelDark, doorFrontX - 0.018, 1.385, dispZ - 0.035 + i * 0.035, { cast: false });
  }
  // Bottom ventilation grille
  addBounds(g, 'fridge-grille', 2.341, 2.393, 0.008, 0.055, z0 + 0.014, z1 - 0.014, mats.iron, { radius: 0.005, segments: 2 });
  for (let i = 0; i < 5; i++) {
    addBounds(g, 'fridge-grille-slat', 2.337, 2.343, 0.014 + i * 0.008, 0.017 + i * 0.008, z0 + 0.035, z1 - 0.035, mats.steelDark, { cast: false });
  }
  // Top hinge caps for a bit of appliance detail
  for (const side of [-1, 1]) {
    addBounds(g, 'fridge-top-hinge', 2.358, 2.39, 1.802, 1.818, zc + side * (bayW / 2 - 0.06) - 0.022, zc + side * (bayW / 2 - 0.06) + 0.022, mats.steelDark);
  }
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

// -----------------------------------------------------------------------------
// Wall-anchored breakfast island with two upholstered oak counter stools
// -----------------------------------------------------------------------------
function buildIsland(groups, mats, tex) {
  const g = groups.island;
  const { W, CAB_D, CTOP_D, BASE_TOP, CTOP_Y, TOE, ISLAND_X0: x0, ISLAND_X1: x1, ISLAND_W: iw } = DIM;
  const cx = (x0 + x1) / 2;
  const y0 = TOE + 0.003;
  const y1 = BASE_TOP - 0.003;
  const frontH = y1 - y0;
  const cy = (y0 + y1) / 2;
  const F_OFF = 0.011;

  // base
  addBounds(g, 'island-carcass', x0, x1, TOE, BASE_TOP, 0.0, CAB_D, mats.sage);
  addBounds(g, 'island-toe-kick', x0, x1, 0, TOE, CAB_D - 0.065, CAB_D - 0.004, mats.toe);
  addBounds(g, 'island-end-panel-w', x0 - 0.020, x0, 0, BASE_TOP, 0, DIM.ISLAND_TOP_D, mats.sage, { radius: 0.004, segments: 2 });
  addBounds(g, 'island-end-panel-e', x1, x1 + 0.020, 0, BASE_TOP, 0, DIM.ISLAND_TOP_D, mats.sage, { radius: 0.004, segments: 2 });
  // finished wall-side back (a hero cutaway exposes it; not coplanar with the
  // carcass, so there is no z-fighting on the large sage surface)
  addBounds(g, 'island-back-panel', x0, x1, 0, BASE_TOP, -0.022, 0.002, mats.sage, { radius: 0.004, segments: 2 });
  for (let i = 1; i < 3; i++) {
    const sx = x0 + (iw / 3) * i;
    addBounds(g, 'island-back-panel-joint', sx - 0.004, sx + 0.004, 0.08, BASE_TOP - 0.045, -0.0215, -0.0195, mats.sageDeep, { cast: false });
  }
  addBounds(g, 'island-back-top-shadow-gap', x0 + 0.03, x1 - 0.03, BASE_TOP - 0.038, BASE_TOP - 0.028, -0.0215, -0.0195, mats.sageDeep, { cast: false });

  // fronts — bay 1 door, bay 2 three drawers, bay 3 door
  const bayW = iw / 3;
  const frontZ = CAB_D + F_OFF;
  const dw = bayW - 0.008;
  singleDoor(g, 'island-left-door', {
    width: dw, height: frontH, cy, anchor: { cx: x0 + bayW * 0.5, cz: frontZ }, rotY: 0,
    mat: mats.sage, hardwareMat: mats.brass, knobX: dw / 2 - 0.06, knobY: 0.072,
  });
  drawerStack(g, 'island-centre-drawers', {
    anchor: { cx: x0 + bayW * 1.5, cz: frontZ }, rotY: 0, bayWidth: bayW, y0, y1, mat: mats.sage,
    hardwareMat: mats.brass, innerMarginX: 0.006,
  });
  singleDoor(g, 'island-right-door', {
    width: dw, height: frontH, cy, anchor: { cx: x0 + bayW * 2.5, cz: frontZ }, rotY: 0,
    mat: mats.sage, hardwareMat: mats.brass, knobX: -dw / 2 + 0.06, knobY: 0.072,
  });

  // thick mitred-look stone top with 12" seating overhang
  addMesh(
    g, 'island-stone-top', new RoundedBoxGeometry(iw, 0.04, DIM.ISLAND_TOP_D, 5, 0.014), mats.counter,
    cx, CTOP_Y - 0.02, DIM.ISLAND_TOP_D / 2
  );
  // slim brass shadow strip under the front edge of the top
  addBounds(g, 'island-brass-shadow-band', x0 + 0.012, x1 - 0.012, BASE_TOP - 0.010, BASE_TOP, CAB_D - 0.008, CAB_D - 0.002, mats.brassSoft, { cast: false });

  // Two counter stools
  makeCounterStool(g, mats, cx - 0.43, 1.055, 0.055);
  makeCounterStool(g, mats, cx + 0.43, 1.055, -0.045);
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

// -----------------------------------------------------------------------------
// Small appliances on the dedicated 48" east-wall counter
// -----------------------------------------------------------------------------
function buildSmallAppliances(groups, mats) {
  const g = groups.appliances;
  const { CTOP_Y, W, UPPER_D, L, UPPER_BOTTOM, APPLIANCE_Z0, UPPER_BOTTOM: ub } = DIM;
  const cx = 2.69;
  const zRice = 3.535;
  const zBlend = 3.845;
  const zAir = 4.205;

  // ----------------------------- Rice cooker -----------------------------
  {
    const rg = group(g, 'rice-cooker');
    rg.position.set(cx, CTOP_Y, zRice);
    latheMesh(rg, 'rice-cooker-body', [
      [0.0, 0.0], [0.102, 0.0], [0.122, 0.013], [0.131, 0.040], [0.130, 0.125],
      [0.122, 0.162], [0.101, 0.185], [0.068, 0.196], [0.0, 0.200],
    ], mats.white, 0, 0.014, 0, { segments: 48 });
    addMesh(rg, 'rice-cooker-foot', new THREE.CylinderGeometry(0.095, 0.095, 0.014, 36), mats.charcoal, 0, 0.008, 0);
    addTorus(rg, 'rice-cooker-shoulder-trim', 0.118, 0.006, 0, 0.184, 0, mats.brass, { rotX: Math.PI / 2, radialSeg: 10, tubularSeg: 48 });
    addMesh(rg, 'rice-cooker-lid', new THREE.CylinderGeometry(0.097, 0.103, 0.021, 44), mats.charcoal, 0, 0.226, 0);
    const dome = addMesh(rg, 'rice-cooker-lid-dome', new THREE.SphereGeometry(0.09, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), mats.charcoal, 0, 0.235, 0, { scale: [1, 0.23, 1] });
    addMesh(rg, 'rice-cooker-knob', new THREE.CylinderGeometry(0.018, 0.022, 0.018, 24), mats.brass, 0, 0.267, 0);
    addBounds(rg, 'rice-cooker-steam-vent', -0.028, 0.028, 0.253, 0.260, -0.052, -0.036, mats.iron, { radius: 0.004, segments: 2, cast: false });
    addMesh(rg, 'rice-cooker-control-panel', new RoundedBoxGeometry(0.018, 0.070, 0.080, 3, 0.012), mats.charcoal, -0.128, 0.125, 0);
    addMesh(rg, 'rice-cooker-display', new RoundedBoxGeometry(0.004, 0.026, 0.050, 2, 0.006), mats.screen, -0.1385, 0.139, 0, { cast: false });
    for (const bz of [-0.021, 0.021]) {
      addMesh(rg, 'rice-cooker-button', new THREE.CylinderGeometry(0.006, 0.006, 0.004, 16), mats.brass, -0.139, 0.104, bz, { rotZ: Math.PI / 2, cast: false });
    }
    // A folded linen cloth under the cooker
    addBounds(rg, 'rice-cooker-linen-mat', -0.175, 0.17, 0.001, 0.005, -0.15, 0.145, mats.linen, { radius: 0.002, segments: 2, cast: false });
  }

  // ------------------------------- Blender -------------------------------
  {
    const bg = group(g, 'blender');
    bg.position.set(cx, CTOP_Y, zBlend);
    const blenderGlass = mats.glassClear.clone();
    blenderGlass.opacity = 0.32;
    blenderGlass.color = new THREE.Color(0xd7e1de);
    blenderGlass.roughness = 0.045;
    blenderGlass.envMapIntensity = 1.5;
    addMesh(bg, 'blender-base', new RoundedBoxGeometry(0.17, 0.168, 0.158, 5, 0.038), mats.charcoal, 0, 0.102, 0);
    for (const fx of [-0.055, 0.055]) {
      for (const fz of [-0.045, 0.045]) {
        addMesh(bg, 'blender-foot', new THREE.CylinderGeometry(0.022, 0.022, 0.018, 20), mats.iron, fx, 0.010, fz);
      }
    }
    addMesh(bg, 'blender-hex-collar', new THREE.CylinderGeometry(0.074, 0.080, 0.022, 36), mats.steelDark, 0, 0.196, 0);
    addMesh(bg, 'blender-pitcher', new THREE.CylinderGeometry(0.082, 0.050, 0.255, 40, 1, true), blenderGlass, 0, 0.335, 0);
    addMesh(bg, 'blender-pitcher-bottom', new THREE.CylinderGeometry(0.050, 0.050, 0.010, 36), mats.glassSmoke, 0, 0.211, 0, { cast: false });
    // green smoothie inside, visible through the glass
    addMesh(
      bg, 'blender-smoothie', new THREE.CylinderGeometry(0.061, 0.047, 0.135, 36),
      new THREE.MeshStandardMaterial({ color: 0x829754, roughness: 0.55 }), 0, 0.287, 0
    );
    addMesh(bg, 'blender-lid', new THREE.CylinderGeometry(0.086, 0.084, 0.022, 40), mats.charcoal, 0, 0.472, 0);
    addMesh(bg, 'blender-lid-cap', new THREE.CylinderGeometry(0.032, 0.037, 0.018, 28), mats.iron, 0, 0.491, 0);
    addTorus(bg, 'blender-pitcher-rim', 0.083, 0.0045, 0, 0.465, 0, mats.steelDark, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 40, cast: false });
    // Handle on the visible south side
    const hp = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.438, -0.074),
      new THREE.Vector3(0, 0.405, -0.140),
      new THREE.Vector3(0, 0.345, -0.158),
      new THREE.Vector3(0, 0.265, -0.137),
      new THREE.Vector3(0, 0.235, -0.068),
    ]);
    addMesh(bg, 'blender-handle', new THREE.TubeGeometry(hp, 28, 0.013, 12, false), mats.charcoal);
    addMesh(bg, 'blender-dial', new THREE.CylinderGeometry(0.026, 0.026, 0.014, 28), mats.brass, -0.090, 0.115, 0, { rotZ: Math.PI / 2 });
    addMesh(bg, 'blender-dial-face', new THREE.CylinderGeometry(0.019, 0.019, 0.005, 24), mats.charcoal, -0.099, 0.115, 0, { rotZ: Math.PI / 2, cast: false });
    addMesh(bg, 'blender-power-light', new THREE.SphereGeometry(0.006, 12, 8), mats.screen, -0.087, 0.158, 0.045, { cast: false });
    addBounds(bg, 'blender-linen-mat', -0.15, 0.14, 0.001, 0.004, -0.12, 0.12, mats.linen, { radius: 0.002, segments: 2, cast: false });
  }

  // ------------------------------- Air fryer -------------------------------
  {
    const ag = group(g, 'air-fryer');
    ag.position.set(cx, CTOP_Y, zAir);
    addMesh(ag, 'air-fryer-body', new RoundedBoxGeometry(0.26, 0.258, 0.248, 6, 0.064), mats.charcoal, 0, 0.172, 0);
    for (const fx of [-0.08, 0.08]) {
      for (const fz of [-0.07, 0.07]) {
        addMesh(ag, 'air-fryer-foot', new THREE.CylinderGeometry(0.023, 0.023, 0.022, 20), mats.iron, fx, 0.011, fz);
      }
    }
    addMesh(ag, 'air-fryer-basket-front', new RoundedBoxGeometry(0.022, 0.175, 0.200, 4, 0.045), mats.steelDark, -0.128, 0.142, 0);
    addMesh(ag, 'air-fryer-control-fascia', new RoundedBoxGeometry(0.023, 0.062, 0.214, 4, 0.025), mats.blackGlass, -0.133, 0.261, 0);
    addMesh(ag, 'air-fryer-display', new RoundedBoxGeometry(0.005, 0.030, 0.074, 2, 0.008), mats.screen, -0.147, 0.263, 0.047, { cast: false });
    addMesh(ag, 'air-fryer-dial', new THREE.CylinderGeometry(0.022, 0.022, 0.014, 28), mats.brass, -0.148, 0.260, -0.056, { rotZ: Math.PI / 2 });
    addMesh(ag, 'air-fryer-dial-face', new THREE.CylinderGeometry(0.015, 0.015, 0.005, 20), mats.charcoal, -0.157, 0.260, -0.056, { rotZ: Math.PI / 2, cast: false });
    // horizontal bar handle on the basket drawer
    cylinderBetween(ag, 'air-fryer-handle', [-0.192, 0.148, -0.073], [-0.192, 0.148, 0.073], 0.010, 0.010, mats.brass, 18);
    for (const hz of [-0.060, 0.060]) {
      cylinderBetween(ag, 'air-fryer-handle-post', [-0.137, 0.148, hz], [-0.192, 0.148, hz], 0.007, 0.007, mats.brass, 12);
    }
    // top vent slots
    for (let i = 0; i < 5; i++) {
      addBounds(ag, 'air-fryer-top-vent', -0.068, 0.068, 0.300, 0.303, -0.076 + i * 0.038 - 0.005, -0.076 + i * 0.038 + 0.005, mats.iron, { radius: 0.002, segments: 2, cast: false });
    }
    addBounds(ag, 'air-fryer-linen-mat', -0.17, 0.16, 0.001, 0.004, -0.145, 0.14, mats.linen, { radius: 0.002, segments: 2, cast: false });
  }

  // Brass outlets on the backsplash, one above each small appliance
  for (const oz of [zRice, zBlend, zAir]) {
    addMesh(g, 'appliance-outlet-plate', new RoundedBoxGeometry(0.014, 0.118, 0.076, 3, 0.008), mats.brassSoft, W - 0.022, 1.22, oz);
    addBounds(g, 'appliance-outlet-insert', W - 0.031, W - 0.026, 1.193, 1.247, oz - 0.027, oz + 0.027, mats.iron, { radius: 0.004, segments: 2, cast: false });
    for (const dy of [-0.013, 0.013]) {
      addBounds(g, 'appliance-outlet-slot', W - 0.0325, W - 0.0305, 1.22 + dy - 0.0055, 1.22 + dy + 0.0055, oz - 0.009, oz + 0.009, mats.toe, { radius: 0.002, segments: 2, cast: false });
    }
  }

  // ------------- LED strips under the wall cabinets -------------
  const led = groups.fixtures;
  const { WIN_X0: wx0, WIN_X1: wx1 } = DIM;
  const nlX0 = 0.035;
  const nlX1 = wx0 - 0.038;
  const nrX0 = wx1 + 0.038;
  const nrX1 = W - UPPER_D - 0.018;
  addBounds(led, 'led-north-left', nlX0 + 0.03, nlX1 - 0.03, ub - 0.008, ub - 0.003, L - UPPER_D + 0.055, L - UPPER_D + 0.069, mats.led, { cast: false });
  addBounds(led, 'led-north-right', nrX0 + 0.03, nrX1 - 0.03, ub - 0.008, ub - 0.003, L - UPPER_D + 0.055, L - UPPER_D + 0.069, mats.led, { cast: false });
  addBounds(led, 'led-east', W - UPPER_D + 0.055, W - UPPER_D + 0.069, ub - 0.008, ub - 0.003, APPLIANCE_Z0 + 0.04, L - 0.07, mats.led, { cast: false });
}

// -----------------------------------------------------------------------------
// Styling helpers (vessels, greenery, small tabletop objects)
// -----------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------
// Final styling: oak shelves, counter vignettes, island dressing, window herbs
// -----------------------------------------------------------------------------
function buildDecor(groups, mats) {
  const g = groups.decor;
  const { W, L, CTOP_Y, WIN_X0: wx0, WIN_X1: wx1, WIN_Y0: wy0, ISLAND_X0: ix0, ISLAND_X1: ix1 } = DIM;

  // ----------------------------- West wall shelves -----------------------------
  const shelfX = 0.145;
  const shelfDepth = 0.25;
  const shelfCentersZ = [2.75, 4.265];
  const shelfCentersY = [1.50, 1.92];
  for (const sz of shelfCentersZ) {
    for (const sy of shelfCentersY) {
      addMesh(g, 'oak-floating-shelf', new RoundedBoxGeometry(shelfDepth, 0.035, 0.52, 4, 0.012), mats.oak, shelfX, sy, sz);
      for (const dz of [-0.19, 0.19]) {
        const bottom = sy - 0.0175;
        addBounds(g, 'shelf-brass-bracket-plate', 0.004, 0.014, bottom - 0.14, bottom + 0.018, sz + dz - 0.011, sz + dz + 0.011, mats.brass);
        addBounds(g, 'shelf-brass-bracket-arm', 0.01, 0.24, bottom - 0.013, bottom, sz + dz - 0.011, sz + dz + 0.011, mats.brass);
      }
    }
  }
  const slS = shelfCentersY[0] + 0.0175; // south lower shelf surface
  const suS = shelfCentersY[1] + 0.0175; // south upper shelf surface
  const slN = shelfCentersY[0] + 0.0175;
  const suN = shelfCentersY[1] + 0.0175;

  // South lower shelf: plates, bowls and a small jam jar
  makePlateStack(g, mats, 'shelf-south-plates', 0.145, slS, 2.64, 4, 0.093);
  makeBowl(g, 'shelf-south-bowl-1', { x: 0.14, y: slS, z: 2.835, r: 0.088, h: 0.052, mat: mats.stonewareDark });
  makeBowl(g, 'shelf-south-bowl-2', { x: 0.14, y: slS + 0.020, z: 2.835, r: 0.084, h: 0.049, mat: mats.plate });
  makeGlassJar(g, mats, 'shelf-south-jam-jar', { x: 0.14, y: slS, z: 2.955, r: 0.034, h: 0.07, fillMat: mats.orange, fill: 0.70, lidMat: mats.brassSoft });
  // South upper shelf: glass storage jars
  makeGlassJar(g, mats, 'shelf-south-oats', { x: 0.14, y: suS, z: 2.645, r: 0.044, h: 0.16, fillMat: mats.plate, fill: 0.62 });
  makeGlassJar(g, mats, 'shelf-south-beans', { x: 0.14, y: suS, z: 2.775, r: 0.043, h: 0.13, fillMat: mats.oakDark, fill: 0.56 });
  makeGlassJar(g, mats, 'shelf-south-rice', { x: 0.14, y: suS, z: 2.895, r: 0.036, h: 0.105, fillMat: mats.white, fill: 0.62, lidMat: mats.brassSoft });

  // North lower shelf: nested bowls, oil and vinegar
  makeBowl(g, 'shelf-north-bowl-1', { x: 0.14, y: slN, z: 4.12, r: 0.090, h: 0.060, mat: mats.plate });
  makeBowl(g, 'shelf-north-bowl-2', { x: 0.14, y: slN + 0.021, z: 4.12, r: 0.086, h: 0.057, mat: mats.stoneware });
  makeOilBottle(g, mats, 'shelf-olive-oil', { x: 0.135, y: slN, z: 4.30, scale: 0.66, glassMat: mats.glassGreen, label: true, seed: 2 });
  makeOilBottle(g, mats, 'shelf-vinegar', { x: 0.14, y: slN, z: 4.41, scale: 0.64, glassMat: mats.glassAmber, label: true, seed: 3 });
  // North upper shelf: a small stack of cookbooks + short eucalyptus
  const bookCols = [0x63705d, 0xc5b6a0, 0xa26f55, 0x514b43];
  for (let i = 0; i < 4; i++) {
    const bm = new THREE.MeshStandardMaterial({ color: bookCols[i], roughness: 0.8 });
    const book = addMesh(g, 'cookbook', new RoundedBoxGeometry(0.18 - i * 0.009, 0.020, 0.13 - i * 0.006, 2, 0.003), bm, 0.135, suN + 0.010 + i * 0.021, 4.105);
    book.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.045;
    // pale page block on the fore-edge
    addBounds(g, 'cookbook-pages', 0.045, 0.225 - i * 0.009, suN + 0.005 + i * 0.021, suN + 0.017 + i * 0.021, 4.155 - i * 0.003, 4.166 - i * 0.003, mats.plate, { cast: false });
  }
  makeEucalyptusVase(g, mats, 'shelf-eucalyptus', { x: 0.14, y: suN, z: 4.415, scale: 0.62, seed: 41 });

  // ----------------------------- Window-sill herbs -----------------------------
  makeHerbPot(g, mats, 'sill-herb-left', { x: wx0 + 0.15, y: wy0 + 0.005, z: L - 0.072, scale: 0.70, potMat: mats.stoneware, seed: 13 });
  makeHerbPot(g, mats, 'sill-herb-right', { x: wx1 - 0.15, y: wy0 + 0.005, z: L - 0.072, scale: 0.68, potMat: mats.cream, seed: 21 });

  // ----------------------------- North prep zone -----------------------------
  // White-oak board with handle, vegetables, knife and herbs between the range and corner
  addMesh(g, 'prep-board-north-main', new RoundedBoxGeometry(0.30, 0.024, 0.30, 4, 0.025), mats.oak, 0.355, CTOP_Y + 0.012, 4.17);
  addMesh(g, 'prep-board-north-handle', new RoundedBoxGeometry(0.088, 0.024, 0.125, 4, 0.025), mats.oak, 0.355, CTOP_Y + 0.012, 4.357);
  addMesh(g, 'prep-board-hanging-hole', new THREE.CylinderGeometry(0.014, 0.014, 0.002, 28), mats.oakDark, 0.355, CTOP_Y + 0.0245, 4.383, { cast: false });
  const boardTop = CTOP_Y + 0.024;
  // peppers
  for (const [px, pz, size, mat, stemRot] of [
    [0.305, 4.10, 0.063, mats.pepperRed, 0.2],
    [0.425, 4.14, 0.058, mats.lemon, 1.1],
    [0.335, 4.255, 0.061, mats.pepperGreen, 2.2],
  ]) {
    const p = addMesh(g, 'prep-pepper', new THREE.SphereGeometry(1, 28, 20), mat, px, boardTop + size * 0.62, pz, { scale: [size * 0.82, size * 0.70, size] });
    p.rotation.z = size * 2;
    cylinderBetween(g, 'pepper-stem', [px, boardTop + size * 1.25, pz], [px + Math.sin(stemRot) * 0.02, boardTop + size * 1.25 + 0.035, pz + Math.cos(stemRot) * 0.02], 0.006, 0.004, mats.leaf, 10);
    addTorus(g, 'pepper-calyx', size * 0.27, 0.006, px, boardTop + size * 1.26, pz, mats.leaf, { rotX: Math.PI / 2, radialSeg: 6, tubularSeg: 20, cast: false });
  }
  // tomatoes
  for (const [px, pz, r] of [[0.45, 4.255, 0.034], [0.43, 4.315, 0.029], [0.465, 4.085, 0.026]]) {
    addMesh(g, 'prep-tomato', new THREE.SphereGeometry(r, 24, 16), mats.tomato, px, boardTop + r * 0.9, pz, { scale: [1, 0.88, 1] });
    addTorus(g, 'tomato-calyx', r * 0.28, 0.0025, px, boardTop + r * 1.8, pz, mats.leaf, { rotX: Math.PI / 2, radialSeg: 6, tubularSeg: 18, cast: false });
  }
  // A sprig of thyme and a chef's knife resting on the right
  for (let i = 0; i < 3; i++) {
    const sx = 0.255 + i * 0.016;
    cylinderBetween(g, 'thyme-stem', [sx, boardTop + 0.005, 4.31], [sx + 0.035, boardTop + 0.007, 4.36 - i * 0.015], 0.002, 0.002, mats.leaf, 6);
    for (let k = 0; k < 4; k++) {
      const tt = 0.25 + k * 0.18;
      addMesh(g, 'thyme-leaf', new THREE.SphereGeometry(1, 8, 5), mats.leafLight, THREE.MathUtils.lerp(sx, sx + 0.035, tt) + (k % 2 === 0 ? 0.007 : -0.007), boardTop + 0.008, THREE.MathUtils.lerp(4.31, 4.36 - i * 0.015, tt), { scale: [0.010, 0.0025, 0.006], rotY: 0.4 * k });
    }
  }
  makeKnife(g, mats, 'prep-chefs-knife', { x: 0.486, y: boardTop, z: 4.14, rotY: 0.10 });
  // folded linen napkin beside the board
  addMesh(g, 'prep-linen-fold', new RoundedBoxGeometry(0.15, 0.014, 0.19, 3, 0.008), mats.linen, 0.545, CTOP_Y + 0.007, 4.405);

  // ----------------------------- South prep zone -----------------------------
  makePlatter(g, 'south-prep-platter', { x: 0.36, y: CTOP_Y, z: 2.78, r: 0.145, h: 0.014, mat: mats.stonewareDark });
  const platterTop = CTOP_Y + 0.010;
  makeOilBottle(g, mats, 'prep-olive-oil', { x: 0.31, y: platterTop, z: 2.73, scale: 0.90, glassMat: mats.glassGreen, seed: 2 });
  makeOilBottle(g, mats, 'prep-vinegar', { x: 0.405, y: platterTop, z: 2.82, scale: 0.86, glassMat: mats.glassAmber, seed: 3 });
  makeBowl(g, 'prep-salt-bowl', { x: 0.278, y: platterTop, z: 2.845, r: 0.045, h: 0.030, mat: mats.plate });
  addMesh(g, 'prep-salt', new THREE.CylinderGeometry(0.031, 0.028, 0.009, 24), mats.white, 0.278, platterTop + 0.019, 2.845, { cast: false });
  // wooden pepper mill
  const mill = group(g, 'pepper-mill');
  mill.position.set(0.468, CTOP_Y, 2.715);
  latheMesh(mill, 'pepper-mill-body', [
    [0.0, 0.0], [0.026, 0.0], [0.030, 0.014], [0.024, 0.060], [0.029, 0.125], [0.030, 0.145], [0.018, 0.158], [0.0, 0.160],
  ], mats.oakDark, 0, 0, 0, { segments: 32 });
  addMesh(mill, 'pepper-mill-cap', new THREE.CylinderGeometry(0.021, 0.026, 0.018, 28), mats.brass, 0, 0.161, 0);
  addMesh(mill, 'pepper-mill-knob', new THREE.SphereGeometry(0.014, 20, 12), mats.brass, 0, 0.180, 0);
  // a couple of garlic cloves on the platter
  for (const [gx, gz, gr] of [[0.36, 2.88, 0.022], [0.396, 2.898, 0.018]]) {
    const clue = addMesh(g, 'garlic-clove', new THREE.SphereGeometry(1, 18, 12), mats.plate, gx, platterTop + gr * 0.75, gz, { scale: [gr * 1.2, gr, gr * 0.8] });
    clue.rotation.y = gx * 30;
  }
  // tiny sprig of rosemary
  for (let k = 0; k < 6; k++) {
    addMesh(g, 'rosemary-leaf', new THREE.SphereGeometry(1, 8, 5), mats.leaf, 0.35 + Math.sin(k * 0.6) * 0.03, platterTop + 0.012, 2.66 + k * 0.017, { scale: [0.007, 0.003, 0.027], rotX: Math.PI / 2, rotY: k * 0.45 });
  }

  // ----------------------------- Sink-side / back counter -----------------------------
  makeEucalyptusVase(g, mats, 'back-counter-eucalyptus', { x: 0.89, y: CTOP_Y, z: 4.89, scale: 0.72, seed: 47 });
  makeUtensilCrock(g, mats, 'back-corner-utensil-crock', { x: 2.265, y: CTOP_Y, z: 4.99, seed: 29 });
  // folded dish towel hung over the integrated dishwasher handle (softens the sink run)
  const towel = addMesh(g, 'dish-towel-over-dw', new RoundedBoxGeometry(0.015, 0.31, 0.25, 4, 0.007), mats.linen, 0.915, 0.765, DIM.BACK_FRONT - 0.072);
  towel.rotation.z = 0.025;

  // ----------------------------- Appliance counter corner herb -----------------------------
  makeHerbPot(g, mats, 'appliance-counter-herb', { x: 2.78, y: CTOP_Y, z: 4.46, scale: 0.62, potMat: mats.stonewareDark, seed: 53 });

  // ----------------------------- Island top styling -----------------------------
  const topY = CTOP_Y;
  // woven linen runner
  addMesh(g, 'island-linen-runner', new RoundedBoxGeometry(1.27, 0.004, 0.33, 4, 0.002), mats.linen, 1.524, topY + 0.004, 0.495, { cast: false });
  const runnerTop = topY + 0.006;
  // two shallow stoneware place bowls
  makeBowl(g, 'island-place-bowl-w', { x: 1.094, y: runnerTop, z: 0.595, r: 0.082, h: 0.053, mat: mats.stoneware });
  makeBowl(g, 'island-place-bowl-e', { x: 1.954, y: runnerTop, z: 0.595, r: 0.082, h: 0.053, mat: mats.stoneware });
  // small folded napkins beside each bowl
  addMesh(g, 'island-napkin-w', new RoundedBoxGeometry(0.080, 0.010, 0.050, 3, 0.006), mats.cream, 1.095, runnerTop + 0.006, 0.712);
  addMesh(g, 'island-napkin-e', new RoundedBoxGeometry(0.080, 0.010, 0.050, 3, 0.006), mats.cream, 1.955, runnerTop + 0.006, 0.712);
  makeSpoon(g, mats, 'island-spoon-w', { x: 1.21, y: runnerTop + 0.001, z: 0.61, rotY: 0.22, mat: mats.brass, scale: 0.9 });
  makeSpoon(g, mats, 'island-spoon-e', { x: 1.835, y: runnerTop + 0.001, z: 0.61, rotY: -0.18, mat: mats.brass, scale: 0.9 });

  // generous stoneware fruit bowl with citrus
  makeBowl(g, 'island-fruit-bowl', { x: 1.524, y: runnerTop, z: 0.455, r: 0.152, h: 0.092, mat: mats.stoneware });
  const fruit = [
    [1.455, 0.440, 0.049, mats.orange], [1.578, 0.430, 0.047, mats.orange],
    [1.510, 0.548, 0.047, mats.lemon], [1.598, 0.510, 0.044, mats.orange],
    [1.458, 0.514, 0.042, mats.lemon], [1.526, 0.488, 0.045, mats.orange],
    [1.512, 0.463, 0.041, mats.lemon],
  ];
  let fi = 0;
  for (const [fx, fz, fr, fm] of fruit) {
    const layer = fi >= 5 ? 0.045 : 0;
    const fm2 = fm;
    const f = addMesh(g, 'island-citrus', new THREE.SphereGeometry(fr, 24, 18), fm2, fx + (fi % 2 === 0 ? -0.004 : 0.004), runnerTop + 0.065 + layer + (fi === 6 ? 0.030 : 0), fz, { scale: [1, 0.95, 1] });
    f.rotation.y = fi * 1.2;
    addMesh(g, 'citrus-blossom-end', new THREE.SphereGeometry(0.007, 10, 8), mats.leafOlive, fx, runnerTop + 0.065 + layer + (fi === 6 ? 0.030 : 0) + fr * 0.86, fz, { scale: [1, 0.5, 1], cast: false });
    fi++;
  }
  // small oak board with a scored sourdough loaf, at the back-left of the runner
  const breadBoard = addMesh(g, 'island-bread-board', new RoundedBoxGeometry(0.30, 0.020, 0.185, 4, 0.045), mats.oak, 1.07, runnerTop + 0.010, 0.415);
  breadBoard.rotation.y = -0.06;
  addMesh(g, 'island-bread-board-handle', new RoundedBoxGeometry(0.055, 0.018, 0.085, 3, 0.022), mats.oak, 1.214, runnerTop + 0.010, 0.393, { rotY: -0.22 });
  const loaf = addMesh(g, 'island-sourdough', new THREE.SphereGeometry(1, 32, 20), mats.bread, 1.05, runnerTop + 0.069, 0.422, { scale: [0.100, 0.058, 0.070], rotY: 0.25 });
  for (let i = 0; i < 3; i++) {
    const score = addMesh(g, 'sourdough-score', new RoundedBoxGeometry(0.012, 0.010, 0.075, 2, 0.004), mats.breadDark, 1.02 + i * 0.030, runnerTop + 0.116, 0.422 + (i - 1) * 0.012, { rotY: 0.35, rotZ: 0.42 });
    score.castShadow = false;
  }
  // eucalyptus in a stoneware vase at the back-right corner of the island
  makeEucalyptusVase(g, mats, 'island-eucalyptus', { x: 2.155, y: topY, z: 0.765, scale: 0.90, seed: 61 });
  // a little sea-salt bowl and tiny scoop for the table
  makeBowl(g, 'island-salt-cellar', { x: 1.745, y: runnerTop, z: 0.38, r: 0.036, h: 0.025, mat: mats.plate });
  addMesh(g, 'island-salt', new THREE.CylinderGeometry(0.025, 0.024, 0.007, 24), mats.white, 1.745, runnerTop + 0.020, 0.38, { cast: false });

  // ----------------------------- A slim runner in the work zone -----------------------------
  const rug = addMesh(g, 'woven-work-zone-runner', new RoundedBoxGeometry(0.76, 0.006, 0.95, 4, 0.004), mats.jute, 1.524, 0.006, 1.72, { cast: false });
}

// -----------------------------------------------------------------------------
// Pendants over the island, oversized round mirror, wall sconces and feature ledge
// -----------------------------------------------------------------------------
function buildPendantsAndSconces(groups, mats) {
  const { H, L, CTOP_Y, ISLAND_W } = DIM;
  const cx = 1.524;
  const gap = 0.43;
  const pz = 0.52;

  // Two opal glass globe pendants aligned with the stools
  for (const [idx, px] of [cx - gap, cx + gap].entries()) {
    const g = group(groups.pendants, `opal-globe-pendant-${idx + 1}`);
    const globeY = 1.985;
    addMesh(g, 'pendant-ceiling-canopy', new THREE.CylinderGeometry(0.055, 0.058, 0.02, 32), mats.brass, px, H - 0.018, pz);
    addMesh(g, 'pendant-rod', new THREE.CylinderGeometry(0.006, 0.006, H - 2.145, 12), mats.brass, px, (H + 2.145) / 2 - 0.01, pz);
    addMesh(g, 'pendant-socket', new THREE.CylinderGeometry(0.042, 0.037, 0.062, 28), mats.brass, px, 2.145, pz);
    addMesh(g, 'pendant-globe', new THREE.SphereGeometry(0.155, 48, 28), mats.pendantGlass, px, globeY, pz);
    addMesh(g, 'pendant-bottom-finial', new THREE.SphereGeometry(0.018, 18, 12), mats.brass, px, globeY - 0.158, pz);
    addTorus(g, 'pendant-socket-ring', 0.036, 0.006, px, 2.114, pz, mats.brass, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 28 });
  }

  // South wall feature group: mirror, sconces and ledge (hidden in the cutaway)
  const sw = groups.southWall;
  const my = 1.80;
  addMesh(sw, 'round-mirror-glass', new THREE.CylinderGeometry(0.475, 0.475, 0.018, 72), mats.mirror, cx, my, 0.018, { rotX: Math.PI / 2, cast: false });
  addTorus(sw, 'round-mirror-frame', 0.488, 0.019, cx, my, 0.040, mats.brass, { radialSeg: 14, tubularSeg: 96 });
  addTorus(sw, 'round-mirror-inner-fillet', 0.462, 0.0045, cx, my, 0.033, mats.brassSoft, { radialSeg: 8, tubularSeg: 72, cast: false });
  // Mirror hanger, just visible at the top
  addBounds(sw, 'mirror-hanger', cx - 0.025, cx + 0.025, my + 0.495, my + 0.54, 0.006, 0.022, mats.brass);

  // Two wall sconces flanking the mirror
  for (const side of [-1, 1]) {
    const sx = cx + side * 0.80;
    addMesh(sw, 'sconce-backplate', new THREE.CylinderGeometry(0.055, 0.055, 0.018, 32), mats.brass, sx, 1.94, 0.014, { rotX: Math.PI / 2 });
    cylinderBetween(sw, 'sconce-arm', [sx, 1.94, 0.026], [sx, 1.94, 0.12], 0.009, 0.009, mats.brass, 16);
    addMesh(sw, 'sconce-shade', new THREE.CylinderGeometry(0.070, 0.105, 0.148, 40, 1, true), mats.sconceShade, sx, 1.985, 0.155);
    addTorus(sw, 'sconce-shade-bottom-ring', 0.105, 0.005, sx, 1.911, 0.155, mats.brassSoft, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 48 });
    addTorus(sw, 'sconce-shade-top-ring', 0.070, 0.004, sx, 2.059, 0.155, mats.brassSoft, { rotX: Math.PI / 2, radialSeg: 8, tubularSeg: 40 });
    addMesh(sw, 'sconce-bulb', new THREE.SphereGeometry(0.026, 20, 14), mats.bulb, sx, 1.975, 0.155, { cast: false });
    addMesh(sw, 'sconce-bulb-cap', new THREE.CylinderGeometry(0.017, 0.022, 0.04, 20), mats.brass, sx, 1.93, 0.155);
  }

  // Slim oak display ledge under the mirror
  addMesh(sw, 'south-wall-oak-ledge', new RoundedBoxGeometry(1.16, 0.030, 0.135, 4, 0.010), mats.oak, cx, 1.262, 0.0675);
  for (const dx of [-0.42, 0.42]) {
    addBounds(sw, 'ledge-brass-bracket', cx + dx - 0.012, cx + dx + 0.012, 1.10, 1.247, 0.006, 0.105, mats.brassSoft);
  }
  // simple ceramic vignette on the ledge
  makeBowl(sw, 'ledge-bowl', { x: cx - 0.34, y: 1.278, z: 0.066, r: 0.070, h: 0.045, mat: mats.stonewareDark });
  makeEucalyptusVase(sw, mats, 'ledge-eucalyptus', { x: cx - 0.12, y: 1.278, z: 0.066, scale: 0.40, seed: 73 });
  // two small stacked coasters/books to the right
  addMesh(sw, 'ledge-book-1', new RoundedBoxGeometry(0.17, 0.018, 0.105, 3, 0.004), new THREE.MeshStandardMaterial({ color: 0xd5c8b5, roughness: 0.85 }), cx + 0.25, 1.287, 0.066, { rotY: 0.06 });
  addMesh(sw, 'ledge-book-2', new RoundedBoxGeometry(0.15, 0.015, 0.095, 3, 0.004), new THREE.MeshStandardMaterial({ color: 0x6c7967, roughness: 0.85 }), cx + 0.255, 1.303, 0.068, { rotY: -0.07 });
  // small stoneware candle cup
  latheMesh(sw, 'ledge-candle-cup', [
    [0.0, 0.0], [0.028, 0.0], [0.034, 0.010], [0.036, 0.062], [0.033, 0.065], [0.029, 0.055], [0.028, 0.012], [0.0, 0.012],
  ], mats.stoneware, cx + 0.42, 1.278, 0.066, { segments: 32 });
  addMesh(sw, 'ledge-candle-wax', new THREE.CylinderGeometry(0.028, 0.028, 0.010, 24), mats.cream, cx + 0.42, 1.335, 0.066, { cast: false });
}

// -----------------------------------------------------------------------------
// Lighting rig: window sun + sky fill, cabinet LEDs, hood light, pendants, sconces
// -----------------------------------------------------------------------------
function buildLights(scene, root, groups, mats) {
  const { W, L, H, SINK_X, RANGE_ZC, CTOP_Y, WIN_Y0: wy0, WIN_Y1: wy1, DOOR_Z0: dz0, DOOR_Z1: dz1, UPPER_D, UPPER_BOTTOM: ub, APPLIANCE_Z0 } = DIM;
  const lg = new THREE.Group();
  lg.name = 'lightingGroup';
  scene.add(lg);

  // soft sky/ambient bounce
  const hemi = new THREE.HemisphereLight(0xfff5e8, 0x87735f, 0.30);
  lg.add(hemi);
  const ambient = new THREE.AmbientLight(0xfff0de, 0.04);
  lg.add(ambient);

  // sunlight entering through the north window
  const sun = new THREE.DirectionalLight(0xffedd5, 2.2);
  sun.name = 'window-sun';
  sun.position.set(0.90, 3.85, L + 3.6);
  sun.target.position.set(1.58, 0.38, 2.45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.camera.left = -3.3;
  sun.shadow.camera.right = 3.3;
  sun.shadow.camera.top = 4.6;
  sun.shadow.camera.bottom = -3.0;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 14;
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.022;
  sun.shadow.radius = 3.5;
  lg.add(sun, sun.target);

  const mkRect = (name, color, intensity, width, height, pos, target) => {
    const r = new THREE.RectAreaLight(color, intensity, width, height);
    r.name = name;
    r.position.set(...pos);
    r.lookAt(new THREE.Vector3(...target));
    lg.add(r);
    return r;
  };

  // luminous window aperture — the main soft key for the sink wall
  mkRect('window-soft-key', 0xfff4e5, 3.0, 1.22, wy1 - wy0 - 0.10, [SINK_X, (wy0 + wy1) / 2, L - 0.095], [SINK_X, 1.2, 3.7]);
  // underwall-cabinet washing light
  mkRect('under-cab-north-left', 0xffd8a6, 2.8, 0.80, 0.075, [0.52, 1.462, L - 0.30], [0.52, 1.10, L - 0.56]);
  mkRect('under-cab-north-right', 0xffd8a6, 1.8, 0.26, 0.07, [2.53, 1.462, L - 0.30], [2.53, 1.10, L - 0.56]);
  mkRect('under-cab-east', 0xffd7a3, 3.4, 1.60, 0.07, [W - UPPER_D + 0.075, 1.462, 4.35], [W - UPPER_D - 0.32, 1.06, 4.35]);
  // hood task light
  mkRect('hood-task-light', 0xffd7a5, 3.4, 0.58, 0.29, [0.28, 1.685, RANGE_ZC], [0.40, 1.05, RANGE_ZC]);
  // gentle under-shelf wash on the cooktop wall
  mkRect('shelf-wash-south', 0xffd7a5, 0.9, 0.38, 0.04, [0.24, 1.475, 2.75], [0.48, 1.00, 2.75]);
  mkRect('shelf-wash-north', 0xffd7a5, 0.9, 0.38, 0.04, [0.24, 1.475, 4.265], [0.48, 1.00, 4.265]);

  // hidden warm strips under the floating shelves (visual)
  const fixtures = groups.fixtures;
  addBounds(fixtures, 'shelf-led-south', 0.075, 0.225, 1.470, 1.476, 2.62, 2.675, mats.led, { cast: false });
  addBounds(fixtures, 'shelf-led-north', 0.075, 0.225, 1.470, 1.476, 4.13, 4.185, mats.led, { cast: false });

  // Pendants over the island
  for (const px of [1.094, 1.954]) {
    const p = new THREE.PointLight(0xffc98e, 5.0, 3.8, 2);
    p.name = 'pendant-warm-bulb';
    p.position.set(px, 1.985, 0.52);
    lg.add(p);
  }
  // Sconces
  for (const sx of [0.724, 2.324]) {
    const s = new THREE.PointLight(0xffc784, 2.0, 2.5, 2);
    s.name = 'sconce-warm-bulb';
    s.position.set(sx, 1.985, 0.28);
    lg.add(s);
  }
  // Hall glow beyond the east opening
  const hall = new THREE.PointLight(0xffd6a5, 1.2, 2.6, 2);
  hall.name = 'hall-glow';
  hall.position.set(W + 0.28, 1.88, (dz0 + dz1) / 2);
  lg.add(hall);

  // broad overhead fill (subtle, so the model still shows shaped shadows)
  const spot = new THREE.SpotLight(0xfff3e2, 6.5, 9, Math.PI / 2.8, 0.9, 2);
  spot.name = 'ceiling-bounce-workzone';
  spot.position.set(1.52, H - 0.06, 3.55);
  spot.target.position.set(1.52, 0.3, 3.35);
  lg.add(spot, spot.target);
  const spot2 = new THREE.SpotLight(0xfff1df, 3.2, 8, Math.PI / 2.9, 1.0, 2);
  spot2.name = 'ceiling-bounce-entry';
  spot2.position.set(1.52, H - 0.06, 2.05);
  spot2.target.position.set(1.52, 0.3, 2.35);
  lg.add(spot2, spot2.target);
  // Studio fill enabled only for the cutaway view (toggled by the render
  // driver). A directional fill is more stable here than a huge extra area
  // light once all the task lights are active.
  const cutawayFill = new THREE.DirectionalLight(0xfff1de, 0.95);
  cutawayFill.name = 'cutaway-fill';
  cutawayFill.position.set(1.45, 4.3, -4.8);
  cutawayFill.target.position.set(1.52, 1.05, 1.5);
  lg.add(cutawayFill, cutawayFill.target);
  cutawayFill.visible = false;
  return lg;
}
