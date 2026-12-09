import { THREE } from './vendor/three-runtime.js';
import { atlasParts } from './r5-parts.js';
import { carrier } from './pcb.js';
import { wheelRotor } from './wheel.js';

const materials = {
  gold:[0xc7a05c,.65,.38], steel:[0xaab4be,.65,.28], nickel:[0x797e83,.42,.36],
  black:[0x22272b,.06,.49], polymer:[0x343c40,.04,.55], white:[0xdad5bf,.01,.51],
  green:[0x215545,.03,.53], core:[0xbda582,.12,.57],
  flex:[0xc18131,.12,.49], glass:[0x344d70,.35,.18],
  cell:[0xb1b3b7,.44,.36], rubber:[0x1c2124,.01,.83],
};
const palette = Object.fromEntries(Object.entries(materials).map(([key,[color,metalness,roughness]]) =>
  [key, new THREE.MeshStandardMaterial({color,metalness,roughness})]));

function mount(group, name, geo, at, finish) {
  const mesh = new THREE.Mesh(geo, palette[finish] ?? finish);
  mesh.name = name;
  mesh.position.set(...at);
  group.add(mesh);
  return mesh;
}

export function block(group, name, size, at, finish) {
  return mount(group,name,new THREE.BoxGeometry(...size),at,finish);
}

function round(w,h,r) {
  const shape = new THREE.Shape();
  const x=w/2, y=h/2;
  shape.moveTo(x-r,y);
  shape.lineTo(-x+r,y); shape.quadraticCurveTo(-x,y,-x,y-r);
  shape.lineTo(-x,-y+r); shape.quadraticCurveTo(-x,-y,-x+r,-y);
  shape.lineTo(x-r,-y); shape.quadraticCurveTo(x,-y,x,-y+r);
  shape.lineTo(x,y-r); shape.quadraticCurveTo(x,y,x-r,y);
  return shape;
}

function plate(group, name, size, at, finish, corner, holes=[], bevel=0) {
  const [w,h,d] = size;
  const shape = round(w-2*bevel,h-2*bevel,corner);
  for (const opening of holes) {
    if (opening.length === 3) {
      const [x,y,r] = opening;
      const path = new THREE.Path();
      path.absarc(x,y,r,0,2*Math.PI,true);
      shape.holes.push(path);
    } else {
      shape.holes.push(round(...opening));
    }
  }
  const geo = new THREE.ExtrudeGeometry(shape,{depth:d-2*bevel,bevelEnabled:bevel>0,
    bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1,curveSegments:7});
  geo.translate(0,0,-(d-2*bevel)/2);
  return mount(group,name,geo,at,finish);
}

function disc(group,name,r,d,at,finish) {
  const mesh = mount(group,name,new THREE.CylinderGeometry(r,r,d,40),at,finish);
  mesh.rotation.x = Math.PI/2;
  return mesh;
}

function collar(group,name,inner,outer,depth,at,finish) {
  const shape = new THREE.Shape();
  const hole = new THREE.Path();
  shape.absarc(0,0,outer,0,2*Math.PI);
  hole.absarc(0,0,inner,0,2*Math.PI,true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:false,curveSegments:30});
  geo.translate(0,0,-depth/2);
  return mount(group,name,geo,at,finish);
}

function marking(group, text, at, width, color='#dddaca') {
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=128;
  const context=canvas.getContext('2d');
  context.font='600 70px monospace';
  context.textAlign='center';
  context.textBaseline='middle';
  context.fillStyle=color;
  context.fillText(text,256,64,485);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return mount(group,text,new THREE.PlaneGeometry(width,width/4),at,
    new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:THREE.FrontSide}));
}

function lead(group,name,points,radius,finish) {
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return mount(group,name,new THREE.TubeGeometry(path,18,radius,8,false),[0,0,0],finish);
}

function ribbon(group,name,points,width,finish='flex',widthAxis=[0,1,0]) {
  const path = new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const vertices=[], triangles=[];
  for (let i=0;i<=20;i++) {
    const p=path.getPoint(i/20);
    for (const side of [-1,1]) vertices.push(...p.toArray().map((v,j)=>v+side*widthAxis[j]*width/2));
    if (i<20) triangles.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  const material=palette[finish].clone();
  material.side=THREE.DoubleSide;
  return mount(group,name,geo,[0,0,0],material);
}

export function substrate(group, [w,h,d], holes, finish='green') {
  const openings=holes.map(([x,y])=>[x,y,1.1]);
  plate(group,'Glass-epoxy laminate',[w,h,d-.12],[0,0,0],'core',.85,openings);
  for (const side of [-1,1]) {
    const z=side*(d/2-.025);
    plate(group,'Solder mask',[w,h,.05],[0,0,z],finish,.85,openings);
    for (const [x,y] of holes) collar(group,'Mounting-hole land',1.1,1.75,.045,[x,y,side*(d/2+.028)],'gold');
  }
}

function socket(group, name, length, width, height, at, count, harness=false) {
  block(group,name+' housing',[length,width,height*.76],[0,0,height*.38],'white');
  block(group,'Contact cavity',[length-.65,width*.56,height*.22],[0,-.18,height*.77],'black');
  block(group,harness?'Polarising latch':'Hinged retention bar',[length-.7,width*.22,height*.29],
    [0,width*.3,height*.83],'polymer');
  for (let i=0;i<count;i++) {
    const x=(i-(count-1)/2)*(length-1)/count;
    block(group,'Stamped contact',[Math.min(.29,(length-1)/count*.69),width*.66,.11],
      [x,-width*.18,height*.85],'gold');
  }
  for (const side of [-1,1]) block(group,'Anchor tab',[.44,.76,.11],[side*(length/2-.1),width*.22,.06],'steel');
  group.position.set(...at);
}

function passive(group,x,y,z,style='capacitor') {
  block(group,'Soldered termination',[1.42,.69,.38],[x,y,z+.19],'nickel');
  block(group,style,[.85,.7,.46],[x,y,z+.23],style==='capacitor'?'core':'black');
}

export function logicBoard(group) {
  const z=carrier.size[2]/2;
  substrate(group,carrier.size,carrier.holes);
  marking(group,'ATLAS LOGIC / EVT',[.3,18.5,z+.04],13);
  for (const [x,y] of carrier.holes) {
    marking(group,'+', [x,y-2.6,z+.04],2.1);
  }
  const labels={U1:'MEDIA SoC',U2:'LPDDR',U3:'eMMC',U4:'PMIC',U5:'CHARGER',U6:'AUDIO',U7:'Wi-Fi'};
  for (const {ref,x,y,w,h,depth} of carrier.places) {
    if (ref.startsWith('J')) {
      const connector=new THREE.Group();
      const wide=w>=h;
      socket(connector,ref,Math.max(w,h),Math.min(w,h),depth,[x,y,z],
        {J1:30,J2:15,J3:12,J4:10,J5:3,J6:5}[ref],ref==='J5'||ref==='J6');
      if (!wide) connector.rotation.z=Math.PI/2;
      group.add(connector);
      marking(group,ref,[x,y-h/2-1.05,z+.042],2.8);
      continue;
    }
    const shield=ref==='U7';
    plate(group,ref+' substrate',[w,h,.19],[x,y,z+.095],shield?'green':'core',.25);
    plate(group,ref+' '+labels[ref],[w-.23,h-.23,depth-.19],[x,y,z+(depth+.19)/2],
      shield?'steel':'black',.28,[],.08);
    if (['U4','U5','U6'].includes(ref)) {
      for (const side of [-1,1]) for (let i=1;i<7;i++)
        block(group,'Exposed edge termination',[.5,.22,.09],[x+side*(w/2-.05),y+h*(i/7-.5),z+.08],'gold');
    }
    if (!shield) disc(group,'Pin 1 mark',.19,.022,[x-w/2+.55,y+h/2-.55,z+depth+.013],'nickel');
    marking(group,labels[ref],[x,y+.2,z+depth+.025],w*.8,shield?'#2a3032':'#c9c8bc');
    marking(group,ref,[x,y-h/2-.88,z+.042],2.5);
  }
  for (const [x,y,count] of [[-20,14,5],[-12,13.7,5],[-10,-7,7],[11,-3,4],[11,-15,5],[-3,-24,4],[4,15.7,5],[7,-24,4]]) {
    for (let i=0;i<count;i++) passive(group,x+i*1.65,y,z,i%3===2?'resistor':'capacitor');
  }
  for (const [x,y] of [[1,-12],[6,-10],[12,-7]]) {
    plate(group,'Shielded power inductor',[2.8,2.8,1.15],[x,y,z+.575],'polymer',.24,[],.08);
    marking(group,'L',[x,y,z+1.17],1.4);
  }
  for (const [x,y] of [[2,-19],[4,-19],[6,-19],[8,-19],[22,3],[22,5],[22,7]]) {
    disc(group,'Probe test point',.28,.06,[x,y,z+.04],'gold');
    collar(group,'Solder mask relief',.29,.39,.027,[x,y,z+.028],'core');
  }
}

export function displayStack(group, [w,h]) {
  const [aw,ah]=atlasParts.lcd.active;
  plate(group,'Stamped LCD housing',[w,h,.32],[0,0,-.94],'steel',1.25,[],.08);
  plate(group,'Backlight and diffuser',[w-.2,h-.18,.82],[0,0,-.37],'white',1.2);
  plate(group,'Polariser frame',[w,h,.65],[0,0,.365],'black',1.2,[[aw,ah,1]]);
  plate(group,'LCD active matrix',[aw,ah,.49],[0,0,.855],'glass',1.15,[],.06);
  for (const y of [-h/2+.27,h/2-.27]) {
    for (const x of [-25,0,25]) block(group,'Folded retention tab',[2.5,.31,.34],[x,y,-.66],'nickel');
  }
  const points=[[28,0,.02],[31.7,0,0],[33,0,-1.7],[31,0,-3.05],[23,0,-3.1]];
  ribbon(group,'Polyimide LCD tail',points,16);
  block(group,'Flex end stiffener',[3.6,16,.28],[24,0,-2.95],'polymer');
  for (let i=0;i<26;i++) {
    const y=(i-12.5)*.55;
    block(group,'Exposed DSI contact',[2.85,.26,.055],[23.8,y,-3.18],'gold');
  }
}

export function keySocket(group,x,y) {
  const connector=new THREE.Group();
  socket(connector,'JST SH J1',9,4.25,2.9,[x,y,-.51],7,true);
  connector.rotation.x=Math.PI;
  group.add(connector);
}

export function wheelAssembly(group) {
  group.add(wheelRotor());
  for (const side of [-1,1]) {
    const z=side*2.31;
    collar(group,'Plain axle bushing',.76,1.19,.46,[0,0,z],'steel');
    block(group,'Stamped yoke cheek',[4.45,2.2,.43],[2.5,-1.05,z],'nickel');
    block(group,'Axle cradle retainer',[2.1,2.15,.46],[.1,-.84,z],'polymer');
  }
  plate(group,'Encoder daughterboard',[6.8,5.1,.47],[4.55,-.65,-2.77],'green',.5);
  plate(group,'Quadrature encoder cap',[3.1,3.4,.58],[.75,-.1,-2.95],'polymer',.4);
  block(group,'Press switch',[2.2,2.4,.63],[4.77,-.62,-2.35],'white');
  disc(group,'Press plunger',.59,.24,[4.77,-.62,-1.93],'steel');
  ribbon(group,'A/B and press output tail',[[6.3,0,-2.47],[8,0,-2.47],[9.3,0,-1.85]],2.7);
}

export function batteryPack(group,[w,h,d]) {
  plate(group,'Laminated pouch with rounded shoulders',[w-1.1,h-1.45,d-.16],[0,-.22,0],'cell',2.4,[],.4);
  plate(group,'Heat-sealed pouch perimeter',[w,h,.18],[0,0,.04],'nickel',2.2,[[w-1.2,h-1.65,1.9]]);
  block(group,'Insulated protection strip',[w-7,2.65,.81],[0,h/2-1.8,.8],'flex');
  plate(group,'Protection IC and tab insulator',[10.8,2.55,.86],[2,h/2-1.8,1.05],'polymer',.38);
  marking(group,'ATLAS / 1S',[0,-1,d/2-.02],20,'#394045');
  marking(group,'PACK ENVELOPE',[0,-5,d/2-.02],12,'#394045');
  block(group,'Adhesive pull tab',[10.8,3.6,.15],[-12,-h/2+1.9,d/2-.03],'white');
  for (const [i,color] of [0x9c3324,0xe5c06d,0x24282d].entries()) {
    const x=4+i*.68;
    const mat=new THREE.MeshStandardMaterial({color,roughness:.66});
    lead(group,'Battery harness lead',[[x,h/2-1.5,.96],[x+.45,h/2+.25,.7],[x+1.8,h/2+1.5,.3],[x+4.2,h/2+1.7,.25]],.24,mat);
  }
  plate(group,'Keyed three-wire plug',[4.7,2.4,1.6],[10,h/2+1.7,.24],'white',.37);
}

export function acousticParts(group,id) {
  if (id==='mic') {
    substrate(group,[7,5,.48],[]);
    plate(group,'Shielded MEMS can',[3.8,3,.87],[0,0,.675],'steel',.28,[[.85,0,.4]],.08);
    disc(group,'Acoustic inlet',.35,.08,[.85,0,.41],'black');
    collar(group,'Compressed acoustic seal',.42,1.05,.65,[.85,0,1.31],'rubber');
    for (let i=0;i<4;i++) block(group,'Mic solder land',[.43,1.15,.09],[(i-1.5)*.7,-1.62,.27],'gold');
    return;
  }
  plate(group,'Closed speaker chamber',[15,19,2.7],[0,0,.35],'polymer',2.2,[[11.3,13.4,4.3]]);
  plate(group,'Speaker back plate',[14.45,18.45,.35],[0,0,1.53],'steel',2.05);
  plate(group,'Acoustic gasket',[14.8,18.8,.48],[0,0,-1.5],'rubber',2.2,[[11.6,13.8,4.5]]);
  disc(group,'Diaphragm',5.25,.24,[0,0,-1.27],'black');
  disc(group,'Diaphragm dome',2.82,.23,[0,0,-1.49],'polymer');
  for (const x of [-2,2]) block(group,'Spring audio terminal',[1.5,2.1,.5],[x,7.15,1.53],'gold');
}

export function cameraHead(group) {
  plate(group,'CSI sensor substrate',[15.3,17.3,.66],[0,0,1.53],'green',.85,
    [[-5.85,-6.4,.58],[5.85,-6.4,.58],[-5.85,6.4,.58],[5.85,6.4,.58]]);
  plate(group,'Optical housing',[8.9,8.9,1.56],[0,0,.53],'black',.8,[],.14);
  collar(group,'Lens barrel outer wall',2.57,3.81,1.72,[0,0,-.97],'polymer');
  collar(group,'Threaded lens retainer',2.47,3.12,.29,[0,0,-1.97],'nickel');
  const glass=mount(group,'Recessed objective lens',new THREE.SphereGeometry(2.51,32,14),[0,0,-1.69],'glass');
  glass.scale.z=.13;
  for (const [x,y] of [[-5,-3],[-5,-1],[5,1],[5,3]]) passive(group,x,y,-.03);
  const end=new THREE.Group();
  socket(end,'CSI flat-flex socket',9.1,2.55,.65,[0,-6,1.86],15);
  group.add(end);
}

export function hingeDetail(group,[w]) {
  const axle=disc(group,'Cross shaft',1.18,w,[0,0,0],'steel');
  axle.rotation.y=Math.PI/2;
  for (const side of [-1,1]) {
    const x=side*(w/2-2.7);
    const bearing=collar(group,'Sleeve bearing',1.19,2.07,2.7,[x,0,0],'gold');
    bearing.rotation.y=Math.PI/2;
    plate(group,'Stationary clevis foot',[4.3,6.7,1.1],[x,-.3,-1.8],'polymer',.78,[[0,-1.85,.60]]);
    block(group,'Positive stop face',[2.75,1.35,1.15],[x,1.8,.81],'nickel');
  }
  const points=[[-5,-3,1.05],[-5,0,1.65],[-5,2.55,2.2],[-5,3.5,.6],[-5,2.55,-1.9],[-5,-2,-2.2]];
  ribbon(group,'Curved dynamic flex service loop',points,6,'flex',[1,0,0]);
  block(group,'Fixed-side flex strain relief',[6,1.23,.54],[-5,-2,-2.17],'white');
}

export function usbBoard(group) {
  substrate(group,[22,6,.58],[[-9.1,.3],[9.1,.3]]);
  const receptacle = new THREE.Group();
  receptacle.position.set(0,-1.45,.51);
  receptacle.rotation.x=Math.PI/2;
  // The shell has a real open bore. Its tongue and contacts sit inside.
  plate(receptacle,'Formed USB-C barrel',[8.95,2.82,5.9],[0,0,-.95],'steel',1.28,[[7.93,2.04,.89]]);
  plate(receptacle,'Recessed USB-C tongue',[6.76,.67,3.92],[0,0,-.66],'polymer',.23);
  for (let i=0;i<12;i++) {
    const x=(i-5.5)*.49;
    block(receptacle,'USB-C contact',[.25,.068,1.35],[x,.356,.42],'gold');
    block(receptacle,'USB-C contact',[.25,.068,1.35],[x,-.356,.42],'gold');
  }
  group.add(receptacle);
  for (const x of [-4.75,4.75]) {
    block(group,'USB shell retention foot',[1.15,3.7,.35],[x,-1,.47],'steel');
    for (const y of [.8,2]) passive(group,x*1.39,y,.3);
  }
}
