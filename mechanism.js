import { THREE } from './vendor/three-runtime.js';
import { atlasParts } from './r5-parts.js';
import { carrier } from './pcb.js';

const {camera,hinge:spec} = atlasParts;
const metal = new THREE.MeshStandardMaterial({color:0x9ea7af,metalness:.7,roughness:.28});
const bronze = new THREE.MeshStandardMaterial({color:0xb6874c,metalness:.63,roughness:.4});
const polymer = new THREE.MeshStandardMaterial({color:0x35393e,roughness:.5});
const flexMaterial = new THREE.MeshStandardMaterial({color:0xd38a37,side:THREE.DoubleSide,roughness:.55});
const joint = new THREE.MeshStandardMaterial({color:0x5e686f,metalness:.4,roughness:.35});

function fit(group,name,geometry,material,at) {
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name=name;
  mesh.position.set(...at);
  group.add(mesh);
  return mesh;
}

function tube(group,name,inner,outer,length,x,material) {
  const shape=new THREE.Shape();
  shape.absarc(0,0,outer,0,2*Math.PI,false);
  if(inner>0){
    const hole=new THREE.Path();
    hole.absarc(0,0,inner,0,2*Math.PI,true);
    shape.holes.push(hole);
  }
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:length,bevelEnabled:false,curveSegments:20});
  geometry.translate(0,0,-length/2);
  return fit(group,name,geometry,material,[x,0,0]).rotateY(Math.PI/2);
}

export function hingeMechanism(parent,movingGroup,pivot=camera.pivot) {
  const fixed=new THREE.Group();
  fixed.name='Fixed hinge clevis and flex path';
  fixed.position.set(...pivot);
  parent.add(fixed);
  const moving = new THREE.Group();
  moving.name='Rotating hinge barrel and stops';
  movingGroup.add(moving);

  tube(fixed,'Stainless hinge pin',0,spec.shaftDiameter/2,spec.shaftLength,0,metal);
  for (const side of [-1,1]) {
    const x=side*spec.clevisOffset;
    tube(fixed,'Bronze sleeve',spec.bore/2,spec.bushingOD/2,spec.clevisWidth,x,bronze);
    tube(fixed,'Shaft retaining washer',1.48,2.2,.25,side*18.42,metal);
    fit(fixed,'Clevis foot',new THREE.BoxGeometry(spec.clevisWidth,4.5,2.35),polymer,[x,-2.25,1.95]);
    fit(fixed,'Stationary end stop',new THREE.BoxGeometry(1.7,1.55,1.2),metal,[side*15.8,-2.15,-1-side*1.225]);
    tube(moving,'Rotating hub',spec.bore/2,2.4,2.9,side*13.95,joint);
    fit(moving,'Pod wall mounting lug',new THREE.BoxGeometry(2.9,3.65,2.2),polymer,[side*13.95,-2.15,-.9]);
    const stop=fit(moving,'Rotating limit lug',new THREE.BoxGeometry(.95,1.22,1.25),bronze,[side*15.35,-2.15,-1]);
    if(side>0) stop.rotateX(Math.PI).position.set(side*15.35,2.15,1);
  }
  const slot = fit(fixed,'Fixed-side flex restraint',new THREE.BoxGeometry(7.3,1.65,1.05),polymer,spec.flexExit);
  const socket=carrier.places.find(part=>part.ref==='J2');
  const landing=carrier.at.map((coord,i)=>coord+[socket.x,socket.y,carrier.size[2]/2][i]-camera.pivot[i]);
  const connector=fit(fixed,'Mainboard J2 CSI socket',new THREE.BoxGeometry(socket.w,socket.h,socket.depth),bronze,landing);
  const geometry=new THREE.BufferGeometry();
  const count=37, positions=new Float32Array(count*6), indices=[];
  for(let i=0;i<count-1;i++) indices.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(indices);
  const cable=fit(fixed,'Dynamic CSI-2 flex loop',geometry,flexMaterial,[0,0,0]);
  cable.frustumCulled=false;

  function update(angle) {
    const rotate=point=>new THREE.Vector3(...point).applyAxisAngle(new THREE.Vector3(1,0,0),angle);
    const swing=rotate([0,-4,-2.7]);
    const neck=rotate([0,-1,-3.4]);
    const arc=new THREE.CatmullRomCurve3([swing,neck,new THREE.Vector3(0,.7,3.45),
      new THREE.Vector3(...spec.flexExit),new THREE.Vector3(1,-11.7,6.1),new THREE.Vector3(...landing)]);
    for(let i=0;i<count;i++){
      const p=arc.getPoint(i/(count-1));
      for(let side=0;side<2;side++) geometry.attributes.position.setXYZ(i*2+side,p.x+(side-.5)*spec.flexWidth,p.y,p.z);
    }
    geometry.attributes.position.needsUpdate=true;
    geometry.computeVertexNormals();
  }
  update(0);
  slot.visible=connector.visible=cable.visible=false;
  return {
    fixed, update,
    inspect(active) {
      slot.visible=connector.visible=cable.visible=active;
    },
  };
}

export function keyMechanism(group) {
  const {keyTravel,keys}=atlasParts;
  const face = new THREE.MeshStandardMaterial({color:0xe8e8e4,roughness:.32,metalness:.13});
  const capMaterial=new THREE.MeshStandardMaterial({color:0x1b1e21,roughness:.37});
  const board=new THREE.MeshStandardMaterial({color:0x265a42,roughness:.53});
  const switchTop=keys.size[2]/2+keyTravel.actuatorHeight;
  // A shortened cutaway of the shutter stack, expressed from the key PCB datum.
  fit(group,'PCB cut plane',new THREE.BoxGeometry(18,10,keys.size[2]),board,[0,0,0]);
  fit(group,'SMT switch body',new THREE.BoxGeometry(3,2.5,1.2),polymer,[0,0,1.1]);
  const actuator=fit(group,'Switch actuator',new THREE.CylinderGeometry(.75,.75,.4,24),
    metal,[0,0,switchTop-.2]).rotateX(Math.PI/2);
  const moving = new THREE.Group();
  moving.name='Moving cap and drive post';
  group.add(moving);
  fit(moving,'Shutter keycap',new THREE.CylinderGeometry(7.25,7.25,1.65,48),
    capMaterial,[0,0,4.17]).rotateX(Math.PI/2);
  fit(moving,'Shutter guide stem',new THREE.CylinderGeometry(2.15,2.15,1.23,32),
    capMaterial,[0,0,3.25]).rotateX(Math.PI/2);
  fit(moving,'Actuator post',new THREE.CylinderGeometry(.96,.96,.5,24),
    bronze,[0,0,switchTop+keyTravel.freeGap+.25]).rotateX(Math.PI/2);
  // The front half is sectioned away to expose the spring pads and stop lands.
  for(const side of [-1,1]){
    fit(group,'Fixed guide and stop ledge',new THREE.BoxGeometry(2,2.1,1.15),
      face,[side*3.05,-.6,2.7]);
    fit(moving,'Cap stop shoulder',new THREE.BoxGeometry(1.85,1.24,.55),
      polymer,[side*3.05,-.6,3.9]);
    fit(group,'Silicone return pad',new THREE.BoxGeometry(1.4,1.2,.65),bronze,[side*3.13,1.65,3.03]);
  }
  const pressedZ=actuator.position.z;
  group.setTravel=(distance)=>{
    moving.position.z=-distance;
    actuator.position.z=pressedZ-Math.max(0,distance-keyTravel.freeGap);
  };
}

export function directionalMechanism(group) {
  const {keyTravel,keys}=atlasParts;
  const pivotZ=2.85;
  const board=new THREE.MeshStandardMaterial({color:0x265a42,roughness:.53});
  const orange=new THREE.MeshStandardMaterial({color:0xf54618,roughness:.42});
  fit(group,'Directional switch PCB',new THREE.BoxGeometry(33,33,1),board,[0,0,0]);
  fit(group,'Centre fulcrum seat',new THREE.CylinderGeometry(1.55,2.4,2.3,32),
    polymer,[0,0,1.65]).rotateX(Math.PI/2);
  const rocker=new THREE.Group();
  rocker.name='D-pad rocking cap and plungers';
  rocker.position.z=pivotZ;
  group.add(rocker);
  const actuatorTop=keys.size[2]/2+keyTravel.actuatorHeight;
  const arms=[[12.5,0],[-12.5,0],[0,12.5],[0,-12.5]];
  const plungers=arms.map(([x,y])=>{
    fit(group,'Tactile contact housing',new THREE.BoxGeometry(3,2.5,1.2),polymer,[x,y,1.1]);
    fit(rocker,'Raised drive post',new THREE.CylinderGeometry(.9,.9,1.22,24),bronze,
      [x,y,actuatorTop+keyTravel.freeGap+.61-pivotZ]).rotateX(Math.PI/2);
    return fit(group,'Tactile switch plunger',new THREE.CylinderGeometry(.75,.75,.4,24),
      metal,[x,y,actuatorTop-.2]).rotateX(Math.PI/2);
  });
  const outline=new THREE.Shape();
  const half=17.8,arm=3.62;
  const corners=[[-arm,-half],[arm,-half],[arm,-arm],[half,-arm],[half,arm],[arm,arm],
    [arm,half],[-arm,half],[-arm,arm],[-half,arm],[-half,-arm],[-arm,-arm]];
  for(const [index,[x,y]] of corners.entries()) index?outline.lineTo(x,y):outline.moveTo(x,y);
  outline.closePath();
  const cap=new THREE.ExtrudeGeometry(outline,{depth:1.08,bevelEnabled:true,bevelSize:.34,bevelThickness:.2,bevelSegments:2});
  fit(rocker,'Orange directional cap',cap,orange,[0,0,.57]);
  group.setTravel=(distance,index=0)=>{
    const [x,y]=arms[index];
    const angle=Math.asin(distance/12.5);
    rocker.rotation.set(0,0,0);
    rocker.rotateOnAxis(new THREE.Vector3(-y/12.5,x/12.5,0),angle);
    for (const [i,plunger] of plungers.entries())
      plunger.position.z=actuatorTop-.2-(i===index?Math.max(0,distance-keyTravel.freeGap):0);
  };
}
