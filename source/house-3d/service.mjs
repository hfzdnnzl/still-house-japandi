export function furnishService(p) {
  const { THREE, scene, m, box, round, cyl } = p;
  const matte = (color) => new THREE.MeshStandardMaterial({ color, roughness: .84 });
  const tile = [matte(0xc9bead), matte(0xc3b7a7), matte(0xcfc3b4), matte(0xc6baaa)];
  const grout = matte(0xafa494);
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: .25 });
  const mirror = new THREE.MeshStandardMaterial({ color: 0xb8c6c4, roughness: .18, metalness: .48 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xbcd9d1, roughness: .12, transparent: true, opacity: .17, depthWrite: false });
  const applianceGlass = new THREE.MeshStandardMaterial({ color: 0x353f40, roughness: .19, metalness: .24 });
  const basinWater = new THREE.MeshStandardMaterial({ color: 0xbfcac2, roughness: .26 });

  function mesh(name, geometry, material, x = 0, y = 0, z = 0) {
    const obj = new THREE.Mesh(geometry, material);
    obj.name = name;
    obj.position.set(x, y, z);
    obj.castShadow = !material.transparent;
    obj.receiveShadow = true;
    scene.add(obj);
    return obj;
  }

  // Wall-backed furniture frames have +Z facing into the room.
  function frame(x0, z0, yaw = 0) {
    const point = (x, y, z) => new THREE.Vector3(x0 + Math.cos(yaw) * x + Math.sin(yaw) * z, y, z0 - Math.sin(yaw) * x + Math.cos(yaw) * z);
    const put = (obj, x, y, z) => {
      obj.position.copy(point(x, y, z));
      obj.rotation.y = yaw;
      return obj;
    };
    return {
      point,
      block: (n, x, y, z, w, h, d, mat, r = .02) => put(round(n, 0, 0, 0, w, h, d, mat, r), x, y, z),
      disk: (n, x, y, z, r, h, mat, vertical = false) => {
        const obj = put(cyl(n, 0, 0, 0, r, r, h, mat, 28), x, y, z);
        if (vertical) obj.rotateX(Math.PI / 2);
        return obj;
      },
      surface: (n, geo, mat, x, y, z) => put(mesh(n, geo, mat), x, y, z),
    };
  }

  function line(name, pts, radius, mat) {
    const path = new THREE.CatmullRomCurve3(pts);
    return mesh(name, new THREE.TubeGeometry(path, 24, radius, 8, false), mat);
  }

  function lathe(profile) {
    return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 32);
  }

  function basin(f, n, y, z, width, depth, mat) {
    const shape = lathe([[0, 0], [.46, 0], [.73, .018], [.95, .065], [1, .089], [.97, .098], [.87, .098], [.78, .064], [.54, .026], [0, .021]]);
    f.surface(`${n} · bowl`, shape, mat, 0, y, z).scale.set(width / 2, 1, depth / 2);
    f.disk(`${n} · waste`, 0, y + .023, z, .019, .003, m.steel);
  }

  function tap(f, n, y, z) {
    f.disk(`${n} · tap base`, 0, y + .006, z, .024, .012, m.brass);
    line(`${n} · brushed tap`, [[0, y, z], [0, y + .125, z], [0, y + .176, z + .033], [0, y + .165, z + .103], [0, y + .144, z + .119]].map((a) => f.point(...a)), .010, m.brass);
    f.block(`${n} · single lever`, .024, y + .054, z, .036, .010, .012, m.brass, .004);
  }

  function vanity(n, x, z, yaw, oak) {
    const f = frame(x, z, yaw);
    f.block(`${n} · floating oak vanity`, 0, .64, .222, .70, .35, .421, oak);
    f.block(`${n} · warm stone top`, 0, .835, .221, .725, .043, .442, m.stone, .012);
    for (const h of [.56, .713]) {
      f.block(`${n} · inset drawer`, 0, h, .437, .668, .146, .019, oak, .008);
      f.block(`${n} · dark linear pull`, 0, h + .043, .45, .146, .011, .015, m.ink, .004);
    }
    basin(f, `${n} · vessel`, .858, .266, .47, .325, porcelain);
    tap(f, n, .858, .074);
    f.block(`${n} · rounded mirror frame`, 0, 1.47, .026, .539, .746, .041, m.brass, .086);
    f.block(`${n} · mirror face`, 0, 1.47, .049, .519, .726, .015, mirror, .079);
    f.block(`${n} · soap tray`, .285, .87, .263, .08, .018, .103, m.clay, .009);
    f.disk(`${n} · ceramic dispenser`, .285, .916, .264, .026, .074, m.cream);
    f.disk(`${n} · dispenser pump`, .285, .956, .264, .014, .011, m.brass);
  }

  function toilet(n, x, z, yaw = 0) {
    const f = frame(x, z, yaw);
    f.block(`${n} · concealed-cistern flush plate`, 0, .985, .018, .207, .132, .025, m.steel, .014);
    f.disk(`${n} · full flush`, .031, .985, .034, .024, .008, m.cream, true);
    f.disk(`${n} · half flush`, -.032, .985, .034, .016, .008, m.cream, true);
    f.block(`${n} · wall-hung pan mount`, 0, .317, .097, .34, .205, .197, porcelain, .039);
    const geo = lathe([[0, .217], [.52, .221], [.7, .245], [.85, .289], [.98, .382], [1, .418], [.99, .431], [.80, .431], [.74, .405], [.57, .361], [.34, .312], [0, .300]]);
    f.surface(`${n} · ceramic pan`, geo, porcelain, 0, 0, .288).scale.set(.187, 1, .251);
    f.surface(`${n} · soft-close seat`, lathe([[.98, .424], [1.006, .433], [1.006, .45], [.964, .456], [.817, .456], [.771, .446], [.789, .431], [.82, .424], [.98, .424]]), porcelain, 0, 0, .288).scale.set(.187, 1, .251);
    f.disk(`${n} · bowl water`, 0, .318, .288, .066, .003, basinWater).scale.z = 1.37;
  }

  function shower(n, z0, z1, screenEnd) {
    const x0 = 5.86;
    const x1 = 6.70;
    const fw = x1 - x0;
    const fd = z1 - z0;
    box(`${n} · low threshold wet-floor base`, (x0 + x1) / 2, .013, (z0 + z1) / 2, fw, .026, fd, grout);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) {
      box(`${n} · honed floor tile`, x0 + (i + .5) * fw / 3, .028, z0 + (j + .5) * fd / 6, fw / 3 - .004, .005, fd / 6 - .004, tile[(j + 3 * i) % tile.length]);
    }
    // Blind east wall; the narrow grout lines make the 600-ish mm field tile legible.
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      box(`${n} · limestone-look wall tile`, 6.689, .04 + (i + .5) * .55, z0 + (j + .5) * fd / 3, .019, .547, fd / 3 - .003, tile[(i + 3 * j) % tile.length]);
    }
    const screenZ = (z0 + screenEnd) / 2;
    const screenD = screenEnd - z0;
    const pane = box(`${n} · fixed shower glass; south end open`, x0, 1.052, screenZ, .010, 2.02, screenD, glass);
    pane.castShadow = false;
    box(`${n} · brass glass wall channel`, x0, 1.048, z0 + .013, .027, 2.03, .024, m.brass);
    box(`${n} · brass glass foot channel`, x0, .044, screenZ, .025, .022, screenD, m.brass);
    box(`${n} · stabilizer`, (x0 + x1) / 2, 2.059, screenEnd - .068, fw, .016, .016, m.brass);
    box(`${n} · linear drain`, 6.577, .032, z0 + .431, .061, .007, .480, m.steel);
    for (let i = 0; i < 9; i++) box(`${n} · drain slots`, 6.577, .036, z0 + .242 + .047 * i, .047, .0015, .013, m.ink);
    const zh = z0 + .442;
    box(`${n} · mixer wall plate`, 6.668, 1.102, zh, .035, .121, .207, m.brass);
    for (const dz of [-.045, .045]) cyl(`${n} · mixer control`, 6.636, 1.102, zh + dz, .023, .023, .042, m.brass, 20).rotateZ(Math.PI / 2);
    line(`${n} · shower riser and arm`, [[6.645, 1.15, zh], [6.645, 1.91, zh], [6.630, 2.091, zh], [6.543, 2.126, zh], [6.389, 2.126, zh], [6.351, 2.102, zh]].map((a) => new THREE.Vector3(...a)), .011, m.brass);
    cyl(`${n} · rainfall shower`, 6.351, 2.094, zh, .115, .112, .022, m.brass, 32);
    cyl(`${n} · shower diffuser`, 6.351, 2.080, zh, .100, .1, .005, m.ink, 32);
    round(`${n} · soap ledge`, 6.606, 1.263, z0 + .72, .152, .035, .261, m.stone, .009);
    cyl(`${n} · amber wash bottle`, 6.616, 1.33, z0 + .72, .025, .029, .105, m.clay, 20);
    cyl(`${n} · wash bottle cap`, 6.616, 1.391, z0 + .72, .017, .017, .017, m.ink, 20);
  }

  function southShower() {
    const name='Bath S';
    const west=5.38, east=6.70, north=8.98, south=9.88, entryRight=6.13;
    const w=east-west, d=south-north;
    box(`${name} · recessed-look wet floor`,(west+east)/2,.007,(north+south)/2,w,.014,d,grout);
    for(let i=0;i<3;i++) for(let j=0;j<2;j++) {
      box(`${name} · honed floor tile`,west+(i+.5)*w/3,.016,north+(j+.5)*d/2,w/3-.004,.005,d/2-.004,tile[(i+2*j)%tile.length]);
    }
    for(let i=0;i<4;i++) for(let j=0;j<3;j++) {
      const y=.025+(i+.5)*.55;
      box(`${name} · north limestone wall tile`,west+(j+.5)*w/3,y,north+.009,w/3-.003,.547,.018,tile[(i+j)%tile.length]);
      box(`${name} · east limestone return tile`,east-.009,y,north+(j+.5)*d/3,.018,.547,d/3-.003,tile[(i+2*j)%tile.length]);
    }
    // Fixed glass at the vanity side and a short return; leave a walk-in gap
    // at the southwest corner of the shower, opposite the clear approach.
    for(const [x,z,width,depth] of [[west,(north+south)/2,.012,d],[(entryRight+east)/2,south,east-entryRight,.012]]) {
      box(`${name} · fixed shower glass`,x,1.05,z,width,2.02,depth,glass);
      box(`${name} · brushed brass floor channel`,x,.034,z,width<depth?.020:width,.026,depth<width?.020:depth,m.brass);
    }
    for(const [x,z] of [[west,north+.016],[west,south-.012],[entryRight+.012,south],[east-.012,south]]) {
      box(`${name} · brass glass edge`,x,1.05,z,.021,2.05,.022,m.brass);
    }
    const f=frame(6.235,north+.018);
    f.block(`${name} · mixer wall plate`,0,1.103,.016,.21,.125,.031,m.brass);
    for(const x of [-.047,.047]) f.disk(`${name} · mixer control`,x,1.103,.046,.024,.040,m.brass,true);
    line(`${name} · shower riser`,[[0,1.15,.051],[0,1.91,.051],[0,2.076,.056],[0,2.130,.137],[0,2.130,.361],[0,2.106,.379]].map(v=>f.point(...v)),.011,m.brass);
    f.disk(`${name} · rainfall shower`,0,2.098,.379,.115,.022,m.brass);
    f.disk(`${name} · shower diffuser`,0,2.084,.379,.10,.005,m.ink);
    f.block(`${name} · soap ledge`,-.48,1.235,.081,.23,.031,.139,m.stone,.009);
    f.disk(`${name} · amber wash bottle`,-.48,1.303,.09,.026,.104,m.clay);
    f.disk(`${name} · wash bottle cap`,-.48,1.360,.09,.018,.011,m.ink);
    f.block(`${name} · linear drain`,0,.021,.18,.43,.006,.053,m.steel,.002);
    for(let i=0;i<9;i++) f.block(`${name} · drain slots`,(i-4)*.042,.025,.18,.012,.0015,.039,m.ink,.0005);
  }

  // Bath N: the west leaf opens into the clear NW corner; the shower is entered
  // from the south end, after walking past the compact vanity.
  shower('Bath N', 7.03, 8.83, 7.985);
  toilet('Bath N', 5.465, 7.037);
  vanity('Bath N', 4.977, 8.825, Math.PI, m.oak);

  // Bath S: north-wall vanity, northeast shower, east-wall WC facing west.
  // Keep the existing southwest hinge and the full 810 mm swing.
  southShower();
  toilet('Bath S', 6.693, 10.25, -Math.PI / 2);
  vanity('Bath S', 4.968, 8.986, 0, m.paleOak);

  // Utility: all millwork stays on the south side and ends before the 810 mm entry.
  const u = frame(.502, 1.485, Math.PI);
  u.block('Utility · front-load washer', 0, .437, .286, .598, .855, .572, m.white);
  u.block('Utility · washer control fascia', 0, .748, .575, .55, .117, .014, m.cream, .006);
  u.disk('Utility · drum door trim', 0, .434, .590, .217, .035, m.steel, true);
  u.disk('Utility · drum gasket', 0, .434, .611, .192, .019, m.ink, true);
  u.disk('Utility · tinted drum window', 0, .434, .624, .172, .016, applianceGlass, true);
  u.block('Utility · detergent drawer', -.172, .744, .584, .142, .049, .013, m.white, .004);
  u.disk('Utility · selector knob', .033, .743, .591, .033, .023, m.steel, true);
  u.block('Utility · cycle display', .172, .747, .585, .112, .048, .009, m.ink, .003);
  u.block('Utility · cycle display detail', .166, .747, .590, .055, .005, .003, m.sage, .001);
  u.block('Utility · oak bridge worktop', -.525, .897, .301, 1.746, .05, .607, m.oak, .014);
  u.block('Utility · closed cleaning cupboard', -.701, .436, .293, .775, .823, .564, m.paleOak);
  for (const x of [-.894, -.51]) {
    u.block('Utility · slab cupboard door', x, .459, .585, .373, .742, .024, m.paleOak, .008);
    u.block('Utility · slim cupboard pull', x, .758, .606, .155, .012, .017, m.ink, .004);
  }
  u.block('Utility · pull-out laundry sorter', -1.236, .401, .267, .284, .738, .527, m.oak);
  u.block('Utility · cane sorter front', -1.236, .454, .535, .236, .560, .034, m.jute, .012);
  u.block('Utility · sorter pull', -1.236, .700, .559, .118, .017, .017, m.ink, .005);
  u.block('Utility · folded towel', -.755, .952, .322, .255, .060, .226, m.linen, .020);
  u.block('Utility · lidded laundry tub', -1.265, 1.033, .304, .34, .217, .266, m.jute, .036);
  u.block('Utility · laundry tub lid', -1.265, 1.154, .304, .354, .024, .278, m.oak, .009);

  const b = frame(2.244, 1.486, Math.PI);
  b.block('Utility · kick-off seat', 0, .460, .221, .678, .054, .426, m.paleOak, .019);
  for (const x of [-.306, .306]) b.block('Utility · bench end', x, .227, .221, .045, .454, .396, m.paleOak, .008);
  b.block('Utility · low shoe and bag shelf', 0, .135, .217, .600, .024, .355, m.oak, .008);
  b.block('Utility · linen seat pad', -.082, .501, .221, .374, .028, .339, m.linen, .016);
  for (const x of [.086, .193]) {
    b.block('Utility · house-slipper sole', x, .160, .234, .088, .020, .242, m.clay, .015);
    b.block('Utility · house-slipper upper', x, .185, .283, .090, .054, .136, m.linen, .025);
  }
  b.block('Utility · oak peg rail', 0, 1.448, .025, .655, .086, .044, m.oak, .012);
  for (const x of [-.227, 0, .227]) b.disk('Utility · entry peg', x, 1.453, .063, .019, .055, m.brass, true);
  b.block('Utility · canvas tote', .224, 1.132, .113, .221, .272, .070, m.sage, .025);
  line('Utility · tote handle', [[.153, 1.255, .121], [.172, 1.355, .103], [.227, 1.454, .08], [.264, 1.366, .103], [.296, 1.255, .121]].map((a) => b.point(...a)), .008, m.sage);
  b.block('Utility · slim entry runner', 0, .009, .703, .633, .017, .352, m.jute, .008);
}
