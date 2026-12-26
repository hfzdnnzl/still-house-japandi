export function furnishBedrooms(p) {
  const { THREE, m, box, round, cyl, sphere } = p;
  const fabric = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.97 });
  const oatmeal = fabric('#c9bba5');
  const mushroom = fabric('#a89183');
  const moss = fabric('#727963');
  const rust = fabric('#a86f56');
  const warmWhite = fabric('#e5ded0');
  const paper = fabric('#efe1c2');
  const mirror = new THREE.MeshStandardMaterial({ color: '#aebfc2', metalness: 0.54, roughness: 0.19 });

  // Model furniture in its own coordinates, +z toward the foot or front.
  function group(title, ox, oz, a = 0) {
    const c = Math.cos(a), s = Math.sin(a);
    const xw = (x, z) => ox + c * x + s * z;
    const zw = (x, z) => oz - s * x + c * z;
    const facing = (mesh, yaw = 0) => { mesh.rotation.y = a + yaw; return mesh; };
    const name = (part) => `${title} · ${part}`;
    return {
      b: (part, x, y, z, w, h, d, mat, yaw) => facing(box(name(part), xw(x, z), y, zw(x, z), w, h, d, mat), yaw),
      r: (part, x, y, z, w, h, d, mat, radius, yaw) => facing(round(name(part), xw(x, z), y, zw(x, z), w, h, d, mat, radius), yaw),
      c: (part, x, y, z, rt, rb, h, mat, n) => cyl(name(part), xw(x, z), y, zw(x, z), rt, rb, h, mat, n),
      e: (part, x, y, z, w, h, d, mat, yaw) => facing(sphere(name(part), xw(x, z), y, zw(x, z), w, h, d, mat), yaw),
    };
  }

  function bed(g, w, wood, cover, throwMaterial, accent, headStyle) {
    g.r('recessed plinth', 0, 0.085, 0, w - 0.21, 0.14, 1.89, m.darkOak, 0.02);
    g.r('rounded solid timber platform', 0, 0.23, 0, w, 0.19, 2.13, wood, 0.047);
    g.r('inset mattress', 0, 0.397, 0.027, w - 0.12, 0.178, 1.98, warmWhite, 0.075);
    g.r('linen duvet drop', 0, 0.452, 0.271, w - 0.083, 0.176, 1.43, cover, 0.078);
    g.r('folded duvet edge', 0, 0.549, -0.424, w - 0.115, 0.055, 0.24, cover, 0.022);
    g.r('woven end throw', 0, 0.555, 0.718, w - 0.098, 0.041, 0.49, throwMaterial, 0.016);
    g.r('woven end throw drape', (w - 0.085) / 2 - 0.01, 0.474, 0.718, 0.044, 0.174, 0.49, throwMaterial, 0.015);
    for (let i = 0; i < 4; i++) {
      g.r('contrast yarn in throw', 0, 0.578, 0.78 + 0.039 * i, w - 0.135, 0.006, 0.009, accent, 0.002);
    }
    for (const x of w > 1.4 ? [-w * 0.218, w * 0.218] : [0]) {
      g.r('sleeping pillow', x, 0.55, -0.75, w > 1.4 ? 0.595 : 0.63, 0.132, 0.37, m.linen, 0.061, x < 0 ? -0.045 : 0.04);
    }
    g.r('accent lumbar cushion', w > 1.4 ? 0.112 : -0.08, 0.615, -0.589, 0.44, 0.15, 0.179, accent, 0.057, -0.06);

    if (headStyle === 'slatted') {
      g.r('headboard surround', 0, 0.605, -1.024, w, 0.989, 0.072, wood, 0.026);
      g.r('shadow backing behind slats', 0, 0.745, -0.986, w - 0.087, 0.596, 0.017, m.darkOak, 0.006);
      for (let i = 0; i < 20; i++) {
        g.r('headboard flute', (i - 9.5) * (w - 0.135) / 19, 0.745, -0.969, 0.041, 0.607, 0.035, wood, 0.009);
      }
    } else if (headStyle === 'upholstered') {
      g.r('upholstered headboard oak shell', 0, 0.602, -1.019, w, 0.987, 0.083, wood, 0.041);
      g.r('soft upholstered headboard insert', 0, 0.675, -0.965, w - 0.126, 0.746, 0.075, m.boucle, 0.037);
      for (const x of [-0.30, 0.30]) g.r('headboard welt', x, 0.731, -0.927, 0.011, 0.51, 0.009, oatmeal, 0.004);
    } else {
      for (const x of [-w * 0.43, w * 0.43]) g.r('open headboard stanchion', x, 0.523, -1.031, 0.066, 0.856, 0.064, wood, 0.015);
      for (const y of [0.61, 0.775, 0.929]) g.r('open headboard timber rail', 0, y, -1.031, w - 0.016, 0.096, 0.069, wood, 0.019);
    }
  }

  function rug(g, w, d, body, binding) {
    g.r('low pile rug', 0, 0.014, 0, w, 0.022, d, body, 0.01);
    for (const x of [-w / 2 + 0.051, w / 2 - 0.051]) {
      g.r('woven contrasting selvedge', x, 0.026, 0, 0.023, 0.005, d - 0.08, binding, 0.002);
    }
  }

  function lamp(g, x, z, baseY, mat) {
    g.c('lamp foot', x, baseY + 0.012, z, 0.074, 0.078, 0.022, mat);
    g.c('lamp stem', x, baseY + 0.111, z, 0.009, 0.009, 0.20, mat);
    g.c('tapered shade', x, baseY + 0.233, z, 0.081, 0.123, 0.155, paper);
    g.c('top shade finial', x, baseY + 0.316, z, 0.014, 0.014, 0.012, mat);
  }

  function books(g, x, y, z, cloth = m.olive) {
    g.r('dark book cover', x, y + 0.018, z, 0.193, 0.033, 0.139, cloth, 0.006, 0.09);
    g.r('paper edge', x, y + 0.017, z + 0.057, 0.163, 0.021, 0.034, warmWhite, 0.004, 0.09);
    g.r('small second book', x - 0.023, y + 0.046, z - 0.007, 0.138, 0.024, 0.106, m.linen, 0.004, -0.14);
  }

  function nightstand(g, wood, facing, withLamp, w = 0.405) {
    g.r('nightstand toe kick', 0, 0.061, 0, w - 0.067, 0.1, 0.292, m.darkOak, 0.014);
    g.r('nightstand carcass', 0, 0.289, 0, w, 0.382, 0.375, wood, 0.028);
    g.r('floating drawer front', 0, 0.340, 0.189, w - 0.042, 0.147, 0.027, facing, 0.012);
    g.r('drawer finger pull', 0, 0.352, 0.208, 0.099, 0.016, 0.021, m.brass, 0.006);
    if (withLamp) lamp(g, -0.024, -0.019, 0.480, m.brass);
    else books(g, 0, 0.485, 0.025, m.ink);
  }

  function wardrobe(g, w, wood, fronts, detail) {
    g.r('wardrobe plinth', 0, 0.063, 0, w - 0.075, 0.117, 0.47, m.darkOak, 0.013);
    g.r('wardrobe cabinet', 0, 1.07, 0, w, 1.999, 0.538, wood, 0.024);
    const panelW = (w - 0.081) / 2;
    const sliding = detail === 'sliding';
    if (sliding) {
      for (const y of [0.126, 2.036]) g.r('paired sliding-door track', 0, y, 0.283, w - 0.044, 0.023, 0.057, wood, 0.007);
    }
    for (const x of [-panelW * 0.518, panelW * 0.518]) {
      const z = sliding && x > 0 ? 0.294 : 0.27;
      g.r(sliding ? 'bypass wardrobe panel' : 'inset wardrobe door', x, 1.083, z, panelW, 1.877, 0.038, fronts, 0.012);
      if (detail === 'flutes') {
        for (let i = -3; i <= 3; i++) g.r('lower door flute', x + i * (panelW - 0.07) / 7, 0.47, 0.292, 0.008, 0.515, 0.009, wood, 0.004);
      }
    }
    for (const x of [-0.053, 0.053]) {
      g.r(sliding ? 'shallow wardrobe pull' : 'long wardrobe pull', x, 1.095, sliding ? (x > 0 ? 0.317 : 0.293) : 0.31, 0.019, 0.229, sliding ? 0.011 : 0.025, m.brass, 0.005);
    }
  }

  function desk(g, w, wood, seatMat, use) {
    g.r('soft-edge worktop', 0, 0.75, 0, w, 0.062, 0.452, wood, 0.024);
    g.r('slim writing drawer', 0.07, 0.691, 0.149, w - 0.30, 0.076, 0.119, wood, 0.013);
    g.r('writing drawer pull', 0.07, 0.69, 0.217, 0.08, 0.012, 0.019, m.brass, 0.006);
    for (const x of [-w / 2 + 0.073, w / 2 - 0.073]) {
      for (const z of [-0.159, 0.154]) g.r('tapered appearance desk leg', x, 0.359, z, 0.046, 0.717, 0.043, wood, 0.018);
      g.r('side stretcher', x, 0.157, 0, 0.033, 0.034, 0.315, wood, 0.009);
    }
    for (const x of [-0.117, 0.117]) {
      for (const z of [0.125, 0.345]) g.r('seat leg', x, 0.201, z, 0.034, 0.397, 0.034, wood, 0.009);
    }
    g.r('upholstered tuck-under stool', 0, 0.42, 0.235, 0.302, 0.072, 0.295, seatMat, 0.032);
    if (use === 'vanity') {
      // Counter-mounted mirror stays connected to the furniture in wall-cutaway mode.
      g.r('mirror pedestal foot', 0.04, 0.796, -0.138, 0.337, 0.029, 0.113, wood, 0.013);
      g.r('mirror stem', 0.04, 0.871, -0.15, 0.052, 0.145, 0.046, wood, 0.016);
      g.r('round-edged vanity mirror frame', 0.04, 1.082, -0.144, 0.378, 0.395, 0.039, wood, 0.018);
      g.r('vanity looking glass', 0.04, 1.082, -0.122, 0.339, 0.355, 0.014, mirror, 0.006);
      g.c('ceramic trinket dish', -0.316, 0.800, 0.065, 0.071, 0.055, 0.035, m.stone);
    } else {
      lamp(g, -w / 2 + 0.17, -0.045, 0.781, m.ink);
      books(g, w / 2 - 0.21, 0.782, 0.048, use === 'study' ? m.olive : rust);
    }
  }

  function vase(g, x, z, y, ceramic) {
    g.e('hand-thrown vase body', x, y + 0.085, z, 0.153, 0.17, 0.153, ceramic);
    g.c('ceramic vase neck', x, y + 0.164, z, 0.04, 0.052, 0.084, ceramic);
    g.c('shadow inside vase mouth', x, y + 0.207, z, 0.029, 0.029, 0.003, m.soil);
    for (const [dx, dz, height, lean] of [[0.05, 0.027, 0.29, -0.32], [-0.051, 0.02, 0.36, 0.27], [0.012, -0.016, 0.31, -0.08]]) {
      const stem = g.c('dried stem', x + dx, y + 0.19 + height / 2, z + dz, 0.003, 0.004, height, m.darkOak, 8);
      stem.rotation.z = lean;
      g.e('dried seed head', x + dx * 1.84, y + 0.191 + height, z + dz, 0.04, 0.105, 0.036, oatmeal);
    }
  }

  // NW / quiet olive: north-facing headboard, east arrival and desk on the west side.
  rug(group('NW bedroom / natural rug', 1.39, 3.236), 2.27, 2.42, m.jute, oatmeal);
  bed(group('NW bedroom / oak double', 1.324, 2.753), 1.69, m.oak, m.linen, moss, oatmeal, 'slatted');
  nightstand(group('NW bedroom / lamp table', 2.464, 1.995), m.oak, m.paleOak, true);
  desk(group('NW bedroom / writing table', 0.39, 4.39, Math.PI / 2), 1.01, m.paleOak, m.sage, 'study');
  wardrobe(group('NW bedroom / flush wardrobe', 1.48, 5.14, Math.PI), 1.18, m.oak, m.greige, 'flutes');

  // W / clay guest room: a west-wall single creates a generous clear east aisle.
  rug(group('W bedroom / wool rug', 1.38, 7.32, Math.PI / 2), 1.92, 2.30, oatmeal, warmWhite);
  bed(group('W bedroom / timber single', 1.24, 7.31, Math.PI / 2), 1.19, m.paleOak, warmWhite, rust, oatmeal, 'open');
  wardrobe(group('W bedroom / compact cabinet', 0.784, 5.895), 1.18, m.paleOak, m.cream, 'sliding');
  nightstand(group('W bedroom / book table', 0.405, 8.18, Math.PI / 2), m.paleOak, m.clay, false, 0.37);
  desk(group('W bedroom / guest desk', 2.725, 8.485, Math.PI), 1.045, m.paleOak, m.clay, 'guest');

  // SE / warm mineral suite: the headboard is east, clear of the south window.
  rug(group('SE bedroom / soft wool rug', 5.23, 13.15, -Math.PI / 2), 2.43, 2.38, mushroom, oatmeal);
  bed(group('SE bedroom / upholstered double', 5.572, 13.145, -Math.PI / 2), 1.78, m.darkOak, m.cream, oatmeal, m.olive, 'upholstered');
  nightstand(group('SE bedroom / north lamp table', 6.426, 11.927, -Math.PI / 2), m.darkOak, m.oak, true, 0.43);
  const southTable = group('SE bedroom / south ceramic table', 6.42, 14.33, -Math.PI / 2);
  nightstand(southTable, m.darkOak, m.oak, false, 0.43);
  vase(southTable, -0.105, -0.074, 0.48, m.stone);
  wardrobe(group('SE bedroom / entry built-in', 6.114, 11.06), 1.06, m.darkOak, m.oak, 'flutes');
  desk(group('SE bedroom / west vanity', 3.745, 12.208, Math.PI / 2), 1.04, m.oak, m.boucle, 'vanity');
}
