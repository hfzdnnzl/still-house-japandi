/** Furnish the day rooms in metres (X east, Z south). */
export function furnishDay(p) {
  const {THREE, scene, m, box, round, cyl, sphere} = p;
  const mat = (color, roughness = .75, metalness = 0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
  const seam = mat(0x473a2d);
  const quartz = mat(0xd8d2c2, .53);
  const tile = mat(0xe9e3d4, .45);
  const satin = mat(0xadaba4, .35, .62);
  const enamel = mat(0x292b29, .27, .38);
  const screen = mat(0x222626, .31, .24);
  const paper = mat(0xf1e5cb);
  const lampshade = new THREE.MeshStandardMaterial({color: 0xf2e1c4, roughness: .92, emissive: 0xb37e41, emissiveIntensity: .19});
  const rugEdge = mat(0xc3b49e);
  const rugFleck = mat(0xd5c7ae);
  const cushionPiping = mat(0xc7bcaa);
  let parent = scene;

  function mesh(name, geo, material, x, y, z) {
    const object = new THREE.Mesh(geo, material);
    object.name = name;
    object.position.set(x, y, z);
    object.castShadow = object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  function turn(name, x, y, z, profile, material) {
    return mesh(name, new THREE.LatheGeometry(profile.map(([r,h]) => new THREE.Vector2(r,h)), 32), material,x,y,z);
  }
  function rod(name, from, to, radius, material) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const axis = b.clone().sub(a), c = a.clone().add(b).multiplyScalar(.5);
    const object = mesh(name, new THREE.CylinderGeometry(radius, radius, axis.length(), 10), material, c.x, c.y, c.z);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), axis.normalize());
    return object;
  }
  function arc(name, coords, radius, material) {
    const curve = new THREE.CatmullRomCurve3(coords.map(v => new THREE.Vector3(...v)));
    return mesh(name, new THREE.TubeGeometry(curve, 20, radius, 7, false), material,0,0,0);
  }
  function bowl(name,x,y,z,r,material) {
    return turn(name,x,y,z,[[0,0],[r*.42,0],[r*.56,r*.05],[r*.81,r*.19],[r,r*.40],[r*.97,r*.43],[r*.78,r*.22],[r*.51,r*.087],[0,r*.087]],material);
  }
  function vase(name,x,y,z,r,h,material) {
    return turn(name,x,y,z,[[0,0],[r*.58,0],[r*.96,h*.12],[r,h*.39],[r*.86,h*.65],[r*.46,h*.84],[r*.40,h],[r*.29,h],[r*.29,h*.75],[r*.31,h*.12],[0,h*.1]],material);
  }
  function foliage(name,x,y,z,scale,pot) {
    const s=scale;
    turn(`${name} | tapered pot`,x,y,z,[[0,0],[.13*s,0],[.155*s,.035*s],[.18*s,.25*s],[.179*s,.26*s],[.16*s,.26*s],[.145*s,.04*s],[0,.04*s]],pot);
    cyl(`${name} | soil`,x,y+.233*s,z,.155*s,.152*s,.015*s,m.soil,20);
    const branches = [[-.19,.54,.11],[.09,.73,-.14],[.21,.60,.15],[-.20,.81,-.09],[.015,.95,.036],[.22,.80,-.13],[-.06,.68,.21]];
    for (let i=0;i<branches.length;i++) {
      const [dx,h,dz]=branches[i];
      const stem=[x,y+.22*s,z], tip=[x+dx*s,y+h*s,z+dz*s];
      rod(`${name} | branch`,stem,tip,.006*s,m.olive);
      for(let k=0;k<3;k++){
        const f=.57+k*.17, sig=k%2 ? -1 : 1;
        const leaf = sphere(`${name} | elliptical leaf`,x+(dx*f+sig*.036)*s,y+(.22+(h-.22)*f)*s,z+(dz*f+.022*sig)*s,.16*s,.024*s,.066*s,(k+i)%3===0 ? m.sage : m.plant);
        leaf.rotation.set(.33*sig,i*.9+.55*k,.58*sig);
      }
    }
  }

  // Kitchen. Keep X=3.50–4.55 free all the way down the west side.
  const run = box('Kitchen | north oak carcass',5.635,.441,.454,2.13,.673,.60,m.oak);
  parent = run.parent ?? scene;
  box('Kitchen | north recessed plinth',5.64,.055,.426,2.11,.11,.53,seam);
  box('Kitchen | shadow reveal below worktop',5.635,.855,.466,2.13,.027,.61,seam);
  for(const [start,end] of [[4.57,4.995],[5.003,5.319],[5.327,5.646],[5.654,6.062]]) {
    const x=(start+end)/2;
    round('Kitchen | sink run oak fronts',x,.468,.767,end-start,.735,.042,m.oak,.008);
    round('Kitchen | sink run bronze pull',x,.779,.797,Math.min(end-start-.06,.16),.018,.020,m.brass,.008);
  }
  // Four countertop pieces leave a physical opening for the sink rather than a painted insert.
  for(const [x1,x2,z1,z2] of [[4.55,5.058,.17,.798],[5.592,6.697,.17,.798],[5.058,5.592,.17,.27],[5.058,5.592,.682,.798]]) {
    round('Kitchen | north quartz worktop', (x1+x2)/2,.904,(z1+z2)/2,x2-x1,.044,z2-z1,quartz,.006);
  }
  box('Kitchen | sink basin floor',5.325,.787,.476,.527,.017,.405,satin);
  for(const side of [-1,1]){
    box('Kitchen | sink basin end',5.325+side*.2645,.849,.476,.016,.12,.416,satin);
    box('Kitchen | sink basin side',5.325,.849,.476+side*.203,.537,.12,.014,satin);
  }
  cyl('Kitchen | sink waste',5.36,.798,.457,.037,.037,.007,enamel,20);
  cyl('Kitchen | tap escutcheon',5.325,.930,.234,.028,.028,.013,m.brass,20);
  arc('Kitchen | brass gooseneck',[[5.325,.93,.234],[5.325,1.085,.234],[5.325,1.156,.279],[5.325,1.154,.350],[5.325,1.098,.386]],.011,m.brass);
  rod('Kitchen | tap lever',[5.34,.954,.236],[5.38,.974,.236],.009,m.brass);
  box('Kitchen | low north splash upstand',5.624,.974,.173,2.140,.096,.035,tile);

  const d0 = .798, d1 = 3.60;
  box('Kitchen | east oak carcass',6.401,.468,(d0+d1)/2,.575,.736,d1-d0,m.oak);
  box('Kitchen | east plinth',6.438,.055,(d0+d1)/2,.49,.11,d1-d0,seam);
  box('Kitchen | east shadow reveal',6.40,.854,(d0+d1)/2,.583,.035,d1-d0,seam);
  round('Kitchen | continuous east quartz worktop',6.376,.904,(d0+d1)/2,.642,.044,d1-d0+.009,quartz,.009);
  for(const [a,b,heights] of [[.80,1.40,[.735]], [1.407,2.17,[.145,.27,.301]], [2.824,3.592,[.145,.27,.301]]]){
    let top=.834;
    for(const h of heights){
      round('Kitchen | bookmatched oak east front',6.092,top-h/2,(a+b)/2,.040,h,b-a,m.oak,.008);
      round('Kitchen | flush bronze finger pull',6.066,top-.049,(a+b)/2,.020,.018,.142,m.brass,.007);
      top-=h+.008;
    }
  }
  round('Kitchen | integrated oven fascia',6.085,.52,2.497,.048,.603,.61,enamel,.014);
  round('Kitchen | oven glazed door',6.055,.485,2.497,.018,.355,.515,screen,.013);
  round('Kitchen | slim oven handle',6.032,.700,2.497,.034,.024,.49,satin,.009);
  for(const z of [2.309,2.685]) cyl('Kitchen | oven setting dial',6.047,.778,z,.019,.019,.020,satin,18).rotation.z=Math.PI/2;
  box('Kitchen | oven warm status display',6.029,.773,2.497,.009,.012,.062,paper);
  round('Kitchen | flush induction glass',6.365,.935,2.496,.512,.018,.585,enamel,.012);
  const hobEtch=mat(0x858580,.5);
  for(const [x,z,r] of [[6.244,2.368,.081],[6.463,2.369,.077],[6.244,2.619,.059],[6.463,2.619,.082]]){
    mesh('Kitchen | induction zone',new THREE.TorusGeometry(r,.0012,5,28),hobEtch,x,.945,z).rotation.x=-Math.PI/2;
  }
  const kTile = (d1-d0)/18;
  for(let i=0;i<18;i++) for(let j=0;j<3;j++){
    box('Kitchen | soft-glazed finger tiles',6.680,1.005+.177*j,d0+kTile*(i+.5),.028,.174,kTile-.003,tile);
  }
  for(const [a,b] of [[1.32,1.708],[1.715,2.103],[2.874,3.226],[3.233,3.592]]){
    box('Kitchen | light oak wall cabinet',6.521,1.859,(a+b)/2,.316,.776,b-a,m.paleOak);
    round('Kitchen | framed upper cupboard front',6.347,1.859,(a+b)/2,.034,.773,b-a,m.paleOak,.008);
    round('Kitchen | upper cabinet brass pull',6.326,1.525,(a+b)/2,.018,.014,.095,m.brass,.007);
    box('Kitchen | under-cabinet diffuse strip',6.39,1.464,(a+b)/2,.032,.014,b-a-.02,lampshade);
  }
  round('Kitchen | plaster-toned ventilator canopy',6.489,1.566,2.496,.412,.184,.650,m.cream,.019);
  box('Kitchen | concealed extract grille',6.478,1.471,2.496,.23,.008,.50,enamel);
  box('Kitchen | hood flue',6.545,1.961,2.496,.246,.631,.251,m.cream);

  box('Kitchen | tall oak refrigerator enclosure',6.414,1.128,3.947,.558,2.256,.691,m.oak);
  for(const [y,h] of [[.438,.618],[1.365,1.217]]){
    round('Kitchen | matte graphite refrigerator front',6.091,y,3.947,.099,h,.590,enamel,.015);
    round('Kitchen | fridge edge handle',6.031,y,3.708,.038,Math.min(h-.17,.74),.026,satin,.009);
  }
  box('Kitchen | refrigerator transom',6.095,2.118,3.947,.05,.224,.65,m.paleOak);
  for(const [z,h,d] of [[1.62,.31,.205],[1.84,.242,.161]]){
    round('Kitchen | upright chopping board',6.608,.932+h/2,z,.036,h,d,m.darkOak,.015).rotation.z=-.11;
  }
  vase('Kitchen | utensil crock',6.368,.926,1.969,.067,.155,m.clay);
  for(const i of [-1,0,1]){
    rod('Kitchen | wooden spoon',[6.369,.990,1.969],[6.369+i*.026,1.177+Math.abs(i)*.023,1.969+i*.028],.005,m.oak);
    sphere('Kitchen | spoon bowl',6.369+i*.027,1.183+Math.abs(i)*.023,1.969+i*.03,.026,.046,.011,m.oak).rotation.z=-i*.2;
  }
  bowl('Kitchen | counter stoneware dish',4.795,.927,.463,.145,m.cream);
  for(const [dx,dz,material] of [[.050,.032,m.sage],[-.039,.026,m.olive],[.017,-.049,m.clay]]) sphere('Kitchen | seasonal fruit',4.795+dx,.980,.463+dz,.063,.069,.062,material);
  foliage('Kitchen | window herbs',5.775,.926,.33,.30,m.clay);

  // Four-seat dining booth: two upholstered wall-side seats and two movable chairs.
  box('Dining | recessed bench plinth',6.474,.042,5.627,.381,.084,1.932,seam);
  round('Dining | oak storage banquette',6.438,.251,5.627,.464,.368,1.948,m.oak,.028);
  for(const z of [5.155,6.101]) {
    round('Dining | bench storage panel',6.198,.243,z,.035,.300,.927,m.paleOak,.009);
    round('Dining | olive bench seat',6.408,.460,z,.475,.106,.928,m.olive,.050);
    const back = round('Dining | olive upholstered back',6.597,.718,z,.140,.433,.928,m.olive,.061);
    back.rotation.z=-.078;
  }
  const race = new THREE.Shape();
  race.moveTo(.352,-.239);
  race.lineTo(.352,.239);
  race.absarc(0,.239,.352,0,Math.PI,false);
  race.lineTo(-.352,-.239);
  race.absarc(0,-.239,.352,Math.PI,Math.PI*2,false);
  const diningTop = new THREE.ExtrudeGeometry(race,{depth:.026,bevelEnabled:true,bevelSize:.006,bevelThickness:.009,bevelSegments:3,curveSegments:24});
  diningTop.rotateX(Math.PI/2);
  mesh('Dining | oak racetrack table',diningTop,m.paleOak,5.808,.753,5.628);
  round('Dining | central table stretcher',5.808,.379,5.628,.13,.075,.65,m.oak,.016);
  for(const z of [5.294,5.962]){
    round('Dining | blade trestle',5.808,.365,z,.329,.703,.099,m.oak,.02);
    round('Dining | low oak table foot',5.808,.032,z,.486,.058,.12,m.oak,.018);
  }
  function chair(z) {
    const x=5.149;
    round('Dining | chair oak seat frame',x,.413,z,.414,.063,.429,m.oak,.028);
    round('Dining | chair linen pad',x,.456,z,.381,.061,.403,m.linen,.028);
    for(const i of [-1,1]){
      rod('Dining | chair front tapered leg',[x+.206,.015,z+i*.212],[x+.154,.427,z+i*.169],.021,m.oak);
      rod('Dining | chair continuous back upright',[x-.203,.016,z+i*.207],[x-.212,.796,z+i*.172],.021,m.oak);
    }
    round('Dining | carved oak crest rail',x-.211,.783,z,.053,.120,.383,m.paleOak,.024);
    round('Dining | cane lower back panel',x-.202,.701,z,.028,.101,.319,m.jute,.014);
  }
  chair(5.302); chair(5.954);
  vase('Dining | ash-glazed tea vase',5.875,.764,5.72,.075,.186,m.clay);
  for(let i=0;i<5;i++){
    const a=i*2.4, tx=5.875+Math.cos(a)*.097, tz=5.72+Math.sin(a)*.097, ty=1.07+.033*(i%3);
    rod('Dining | dry arrangement stem',[5.875,.916,5.72],[tx,ty,tz],.003,m.darkOak);
    sphere('Dining | dried seed head',tx,ty,tz,.021,.035,.019,m.jute);
  }
  bowl('Dining | small serving bowl',5.754,.764,5.40,.125,m.cream);
  for(const z of [5.32,5.95]){
    round('Dining | woven placemat',5.644,.766,z,.236,.007,.255,m.jute,.003);
    bowl('Dining | cream side plate',5.644,.771,z,.086,m.cream);
  }
  cyl('Dining | ceiling canopy',5.808,2.669,5.628,.056,.056,.051,m.ink,22);
  cyl('Dining | pendant cord',5.808,2.431,5.628,.004,.004,.426,m.ink,10);
  const pendantProfile = [[.17,0],[.20,.008],[.215,.046],[.200,.101],[.161,.160],[.102,.204],[.029,.226],[.020,.226],[.092,.196],[.151,.151],[.190,.096],[.204,.046],[.192,.008],[.17,0]];
  turn('Dining | spun paper pendant',5.808,1.985,5.628,pendantProfile,lampshade);
  for(const [r,h] of [[.202,.021],[.216,.048],[.208,.076],[.197,.106],[.179,.133],[.158,.160],[.128,.185],[.096,.205]]){
    mesh('Dining | paper shade ribs',new THREE.TorusGeometry(r,.0024,5,28),paper,5.808,1.985+h,5.628).rotation.x=Math.PI/2;
  }
  sphere('Dining | frosted pendant globe',5.808,2.043,5.628,.114,.102,.114,lampshade);

  // Living. Wall pieces sit beyond Z=10.62 to preserve the eastern hall opening.
  const living = round('Living | soft loom rug bound edge',1.638,.010,12.034,2.348,.019,3.183,rugEdge,.009);
  parent = living.parent ?? scene;
  round('Living | natural wool rug field',1.638,.019,12.034,2.293,.012,3.132,m.jute,.006);
  // Fine broken pile stripes plus a border establish the grain of the textile in close views.
  const stripeCount=132, stripeGeometry=new THREE.PlaneGeometry(1,1);
  stripeGeometry.rotateX(-Math.PI/2);
  const stripes = new THREE.InstancedMesh(stripeGeometry,rugFleck,stripeCount);
  const stripe = new THREE.Object3D();
  stripes.name='Living | interwoven rug pile';
  stripes.receiveShadow=true;
  for(let i=0;i<stripeCount;i++){
    const col=i%3,row=Math.floor(i/3), fraction=((i*37)%29)/29;
    stripe.position.set(.875+col*.761+(fraction-.5)*.14,.02515,10.51+row*.0709);
    stripe.scale.set(.48+fraction*.10,1,.003+(i%3)*.001);
    stripe.updateMatrix();
    stripes.setMatrixAt(i,stripe.matrix);
  }
  parent.add(stripes);

  // Low deep-set sofa, discrete seat cushions and slender exposed oak footrail.
  for(const z of [10.911,12.928])for(const x of [.380,1.018]){
    cyl('Living | oak sofa foot',x,.067,z,.037,.024,.132,m.darkOak,12);
  }
  round('Living | exposed oak sofa rail',.709,.133,11.922,.874,.106,2.265,m.oak,.036);
  round('Living | upholstered sofa body',.711,.272,11.922,.901,.245,2.291,m.linen,.084);
  const back=round('Living | leaning upholstered sofa back',.338,.585,11.922,.234,.543,2.242,m.linen,.079);
  back.rotation.z=.108;
  for(const z of [11.433,12.412]){
    round('Living | unstructured sofa seat cushion',.761,.431,z,.717,.167,.957,m.boucle,.076);
    round('Living | cushion piping edge',1.079,.430,z,.062,.074,.890,cushionPiping,.034);
    const bc=round('Living | loose natural linen back cushion',.493,.626,z,.232,.394,.936,m.linen,.091);
    bc.rotation.z=.15;
  }
  for(const z of [10.841,13.004]) round('Living | upholstered sofa bolster end',.711,.537,z,.842,.298,.172,m.linen,.075);
  const oliveCushion = round('Living | soft olive scatter pillow',.620,.672,11.182,.185,.331,.379,m.olive,.082);
  oliveCushion.rotation.set(.21,.10,.31);
  const clayCushion = round('Living | warm clay lumbar cushion',.633,.586,12.659,.172,.23,.422,m.clay,.068);
  clayCushion.rotation.set(-.16,-.08,.29);
  round('Living | folded linen throw over sofa arm',.829,.692,12.986,.411,.037,.249,m.greige,.017);
  round('Living | casually draped throw',.897,.554,12.879,.319,.259,.023,m.greige,.010).rotation.x=.11;

  // Pebble coffee table with two recessed oak feet, leaving a 0.95 m east-side path.
  const pebble = new THREE.Shape();
  pebble.moveTo(-.22,-.29);
  pebble.bezierCurveTo(-.18,-.48,.04,-.54,.182,-.393);
  pebble.bezierCurveTo(.282,-.30,.273,.262,.162,.423);
  pebble.bezierCurveTo(.049,.582,-.21,.484,-.256,.269);
  pebble.bezierCurveTo(-.29,.103,-.277,-.13,-.22,-.29);
  const tableGeo=new THREE.ExtrudeGeometry(pebble,{depth:.027,bevelEnabled:true,bevelSize:.018,bevelThickness:.012,bevelSegments:3,curveSegments:24,steps:1});
  tableGeo.rotateX(Math.PI/2);
  mesh('Living | organic coffee table solid oak top',tableGeo,m.paleOak,1.811,.348,12.039);
  for(const [x,z] of [[1.753,11.791],[1.868,12.291]]) {
    cyl('Living | turned coffee table pedestal',x,.163,z,.108,.093,.325,m.oak,22);
  }
  round('Living | art book clothbound cover',1.811,.376,12.244,.176,.026,.238,m.olive,.005).rotation.y=.19;
  round('Living | art book paper edges',1.811,.380,12.244,.162,.013,.224,paper,.003).rotation.y=.19;
  round('Living | art book top cover',1.811,.389,12.244,.176,.005,.238,m.olive,.002).rotation.y=.19;
  bowl('Living | handmade shallow clay bowl',1.821,.361,11.861,.107,m.clay);

  // Living room media ledge: floating oak with thin reeded front and flush TV.
  box('Living | media credenza recessed base',3.190,.114,12.050,.236,.143,2.104,seam);
  round('Living | floating media credenza',3.167,.260,12.050,.333,.274,2.191,m.oak,.018);
  for(const z of [11.337,12.05,12.763]){
    round('Living | inset media door',2.988,.254,z,.035,.229,.702,m.darkOak,.009);
    for(let i=0;i<17;i++){
      box('Living | oak reed media door',2.964,.254,z+(i-8)*.039,.019,.207,.024,m.oak);
    }
  }
  round('Living | shadow-frame 50-inch display',3.294,1.022,12.042,.054,.675,1.153,m.ink,.014);
  round('Living | display glass',3.263,1.031,12.042,.011,.621,1.105,screen,.006);
  round('Living | soundbar',3.123,.426,12.035,.115,.064,.744,m.ink,.026);
  vase('Living | large Japanese ceramic',3.155,.398,12.883,.117,.291,m.cream);
  for(let i=0;i<4;i++){
    const tip=[3.147-(i%2)*.10,.823+(i%3)*.061,12.884+(i-1.5)*.104];
    rod('Living | dry reed',[3.151,.606,12.883],tip,.0035,m.darkOak);
    sphere('Living | reed seedpod',...tip,.019,.045,.017,m.jute);
  }
  foliage('Living | potted olive',.533,0,10.276,1.37,m.cream);
  cyl('Living | oak tea table top',.682,.492,13.461,.199,.199,.048,m.darkOak,32);
  cyl('Living | oak tea table plinth',.682,.235,13.461,.075,.137,.47,m.oak,26);
  bowl('Living | tea table ceramic',.657,.516,13.470,.089,m.cream);

  // Low lounge chair keeps the southern sill visible; angled subtly toward the sofa.
  const angle=.245, cx=1.591, cz=14.092;
  const seatPoint=(dx,y,dz)=>[cx+Math.cos(angle)*dx+Math.sin(angle)*dz,y,cz-Math.sin(angle)*dx+Math.cos(angle)*dz];
  function chairPart(name,dx,y,dz,w,h,d,material,r){
    const pos=seatPoint(dx,y,dz);
    const part=round(name,...pos,w,h,d,material,r);
    part.rotation.y=angle;
    return part;
  }
  chairPart('Living | lounge chair oak frame',0,.278,0,.614,.117,.626,m.oak,.049);
  chairPart('Living | chaise bouclé seat',0,.365,-.023,.572,.133,.546,m.boucle,.066);
  chairPart('Living | lounge chair oak back panel',0,.494,.257,.589,.295,.089,m.oak,.034);
  const pad=chairPart('Living | chaise bouclé back cushion',0,.525,.204,.553,.288,.141,m.boucle,.070);
  pad.rotation.x=.23;
  for(const s of [-1,1])for(const e of [-1,1]){
    rod('Living | angled lounge chair leg',seatPoint(s*.257,.289,e*.219),seatPoint(s*.302,.015,e*.282),.024,m.darkOak);
  }
}
