import { THREE } from './vendor/three-runtime.js';

import { carrier } from './pcb.js';
import { atlasParts } from './r4-parts.js';
import { keysLayout } from './keys-layout.js';
import { fastenerGuides, loadMechanicalGroups, mechanicalParts } from './mechanical.js';

export const body = [242 * 104 / 338, 104, 14];
export const worldPerMm = 3.38 / body[1];

// Coordinates in mm from the body centre. +Z faces the display.
export const components = [
  { id: 'lcd', ...atlasParts.lcd, color: 0x355461, spread: 42, detail: '2.4-inch IPS ST7789V in landscape, with 48.96 × 36.72 mm active area. The panel sits behind the smoked cover. The indicated side flex needs a connector and bend-radius check.' },
  { id: 'controls', ...atlasParts.keys, name: 'Atlas R4 routed key PCB', color: 0x316753, spread: 33, detail: 'Six Omron B3U-1000P switches on a routed two-layer PCB. A rear-mounted 7-pin JST SH carries six active-low inputs and ground.' },
  { id: 'wheel', name: 'Wheel and encoder', size: [8, 14, 6], at: [-32.8, 15.7, -0.35], color: 0xf57342, spread: 8, detail: 'Flush side pocket with orange rim, detents and axial press. The concept uses quadrature A/B and a tactile select switch. Verify rotor capture, press travel and thumb clearance.' },
  { id: 'pcb', name: 'Atlas R4 CM4 carrier study', size: carrier.size, at: carrier.at, color: 0x245c45, spread: 5, detail: 'Carrier reference placement, with the CM4 on the rear face. Mainboard circuitry and controlled-impedance routing are still open.' },
  { id: 'battery', ...atlasParts.battery, color: 0xb8b5aa, spread: -28, detail: '3.7 V, 500 mAh protected pouch. The displayed body excludes leads and the JST plug. Bench testing uses a regulated supply until battery and transient-load qualification.' },
  { id: 'speaker', name: 'Speaker and gasket', size: [15, 19, 3.5], at: [25.5, -30, -2], color: 0x424b52, spread: -28, detail: 'One enclosed mono speaker and compressible seal. Route an acoustic chamber to the rear outlet and keep the bottom mic port separated.' },
  { id: 'mic', name: 'Bottom-port MEMS microphone', size: [7, 5, 2], at: [26, -47, -0.2], color: 0x4d5968, spread: -14, detail: 'Budget a gasketed bottom port next to the perforation array. An I²S or PDM microphone supports one-shot Terra commands. Keep it mechanically isolated from the speaker.' },
  { id: 'usb', name: 'USB-C daughterboard', size: [22, 6, 3.4], at: [0, -48.6, 0], color: 0x438265, spread: -7, detail: 'Bottom USB-C for charge and USB 2.0 data, with CC, ESD and mechanical strain relief. USB audio and accessory interoperability require further testing.' },
  { id: 'hinge', name: 'Hinge and flex exit', size: [29, 7, 5.2], at: [-17, 47.5, -2], color: 0x59565e, spread: -15, detail: 'Keyed shaft, hard stops at 0° and 180°, strain relief at both ends. Reserve a dynamic-rated flex service loop and validate minimum bend radius with the cable supplier.' },
  { id: 'camera', ...atlasParts.camera, at: atlasParts.camera.pivot.map((value,i)=>value+atlasParts.camera.local[i]), color: 0x30684e, spread: -33, detail: '8 MP fixed-focus CSI-2 board and lens envelope inside the rotating pod. Camera cable, socket stack and dynamic flex are engineering checks.' },
  { id: 'compute', ...atlasParts.compute, color: 0x275747, spread: -12, detail: 'The shorter board-to-board stack is mounted behind the carrier. The 5.078 mm allocation includes the vendor mating stack, so it is not the CM4 board thickness alone.' },
  { id: 'antenna', name: 'Wi-Fi antenna reserve', size: [15, 8, 2.4], at: [22, 47, -2.3], color: 0x9694b5, spread: -14, detail: 'Leave a polymer RF window by the top-right corner and review antenna clearance with the selected host and enclosure. The metal strap ring must be accounted for.' },
];

function box(group, size, color, at, metalness = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({color, metalness, roughness: .47}));
  mesh.position.set(...at);
  group.add(mesh);
  return mesh;
}

function cylinder(group, radius, depth, color, position) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,depth,32), new THREE.MeshStandardMaterial({color,roughness:.33,metalness:.28}));
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(...position);
  group.add(mesh);
}

function boardMesh(group) {
  const [w,h,d] = carrier.size;
  const outline = new THREE.Shape();
  outline.moveTo(-w/2,-h/2);
  outline.lineTo(w/2,-h/2);
  outline.lineTo(w/2,h/2);
  outline.lineTo(-w/2,h/2);
  outline.closePath();
  for (const [x,y] of carrier.holes) {
    const hole = new THREE.Path();
    hole.absarc(x,y,1.1,0,2*Math.PI,true);
    outline.holes.push(hole);
  }
  const geometry = new THREE.ExtrudeGeometry(outline,{depth:d,bevelEnabled:false,curveSegments:14});
  geometry.translate(0,0,-d/2);
  group.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x245c45,roughness:.43})));
  for (const { ref, x, y, w, h, depth, color } of carrier.places) {
    const part = box(group,[w,h,depth],color,[x,y,d/2+depth/2],.15);
    part.name = ref;
    if (ref.startsWith('J')) {
      for (let i=1;i<8;i++) {
        const vertical = h > w;
        box(group, vertical ? [w*.75,.24,.08] : [.24,h*.75,.08], 0xe5bc6a,
          [x + (vertical ? 0 : w*(i/8-.5)),y + (vertical ? h*(i/8-.5) : 0),d/2+depth+.05], .6);
      }
    }
  }
}

function detailMesh(group, part) {
  if (part.id === 'pcb') {
    boardMesh(group);
    return;
  }
  const [w,h,d] = part.size;
  const mesh = box(group,part.size,part.color,[0,0,0],part.id === 'usb' ? .4 : .11);
  if (part.id === 'cover') {
    mesh.material.transparent = true;
    mesh.material.opacity = .55;
    return;
  }
  if (part.id === 'lcd') {
    const [aw,ah] = atlasParts.lcd.active;
    box(group,[aw,ah,.08],0x121c26,[0,0,d/2+.05],.16);
    const route = [[28,0,0],[32,0,-.5],[33,0,-2],[31,0,-3.1],[23,0,-3.1]];
    const flex = new THREE.CatmullRomCurve3(route.map(p=>new THREE.Vector3(...p)));
    const positions = [];
    const indices = [];
    for (let i=0;i<=24;i++) {
      const q=flex.getPoint(i/24);
      positions.push(q.x,q.y-10,q.z,q.x,q.y+10,q.z);
      if (i<24) indices.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const ribbon = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0xbf7b37,side:THREE.DoubleSide}));
    ribbon.name='LCD_folded_flex_concept';
    group.add(ribbon);
  } else if (part.id === 'controls') {
    for (const [side,x0,y0,x1,y1] of keysLayout.tracks) {
      const dx=x1-x0, dy=y1-y0;
      const trace=box(group,[Math.hypot(dx,dy),.25,.025],0xbd9a4f,[(x0+x1)/2,(y0+y1)/2,side*.515],.4);
      trace.rotation.z=Math.atan2(dy,dx);
    }
    for (const [x,y] of keysLayout.vias) {
      cylinder(group,.325,.035,0xcbb375,[x,y,.535]);
      cylinder(group,.325,.035,0xcbb375,[x,y,-.535]);
    }
    for (const [ref,x,y] of atlasParts.keys.switches) {
      box(group,[3,2.5,1.2],0x414649,[x,y,1.1]).name=ref;
      cylinder(group,.75,.22,0xb3b5b4,[x,y,1.78]);
    }
    const [cx,cy]=atlasParts.keys.connector;
    box(group,[9,4.25,2.9],0xdeb982,[cx,cy,-1.95]).name='JST_SH_J1';
  } else if (part.id === 'wheel') {
    cylinder(group,5.8,1.1,0xff7341,[0,0,d/2+.25]);
    cylinder(group,2.3,1.2,0x303438,[0,0,d/2+1.05]);
  } else if (part.id === 'battery') {
    box(group,[9,4,.3],0xd19245,[0,h/2+1.3,0]);
    box(group,[w-3,h-3,.16],0xd5d4cb,[0,0,d/2+.1],.35);
  } else if (part.id === 'speaker') {
    cylinder(group,6.5,1.1,0x272b30,[0,0,d/2+.35]);
    cylinder(group,4.6,.4,0x555d65,[0,0,d/2+.95]);
  } else if (part.id === 'camera') {
    mesh.scale.z=1.2/d;
    mesh.position.z=d/2-.6;
    box(group,[8.5,8.5,7.55],0x242529,[0,0,-.575]).name='IMX219_optical_package';
    cylinder(group,3.8,.15,0x344c68,[0,0,-d/2+.09]);
  } else if (part.id === 'compute') {
    mesh.scale.z=1.2/d;
    mesh.position.z=-d/2+.6;
    box(group,[14,14,2.05],0x252a2a,[0,4,-.3]).name='CM4_SOC_reference';
    for (const x of [-15,15]) box(group,[3.6,29,2.3],0xb4a781,[x,0,1.32]);
  } else if (part.id === 'hinge') {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,31,32),
      new THREE.MeshStandardMaterial({color:0x9da1a9,metalness:.65,roughness:.28}));
    axle.rotation.z = Math.PI / 2;
    axle.position.z = -d/2-.05;
    group.add(axle);
    const flex = new THREE.CatmullRomCurve3([[-9,-3,2],[-9,1,4],[-2,6,3],[3,7,-1],[3,4,-3]].map(p=>new THREE.Vector3(...p)));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(flex,24,.48,8,false),new THREE.MeshStandardMaterial({color:0xcf8e35})));
  } else if (part.id === 'usb') {
    box(group,[10,6.8,2.7],0xa7aeb6,[0,-1.8,.5],.6);
    box(group,[7.6,.35,1.4],0x202426,[0,-5.24,.5]);
  } else if (part.id === 'mic') {
    cylinder(group,.57,.22,0x141c21,[1,0,d/2+.12]);
  }
}

export const assemblyParts = [
  ...mechanicalParts.slice(0, 4),
  ...components,
  ...mechanicalParts.slice(4),
];

export async function createAssembly(subject) {
  const assembly = new THREE.Group();
  assembly.name = 'Atlas R4 assembly';
  assembly.scale.setScalar(worldPerMm);
  subject.parent.add(assembly);
  assembly.visible = false;
  const detailGroups = await loadMechanicalGroups();
  const detailed = Object.fromEntries(mechanicalParts.map((part,index)=>[part.id,detailGroups[index]]));
  const guides = fastenerGuides();
  assembly.add(guides.group);
  const meshes = assemblyParts.map(part => {
    const group = detailed[part.id] ?? new THREE.Group();
    group.name = part.name;
    if (!detailed[part.id]) detailMesh(group, part);
    assembly.add(group);
    return group;
  });

  function position(amount, selection, showAxes) {
    const spread = selection ? 0 : amount;
    const positions = {};
    for (const [index, part] of assemblyParts.entries()) {
      const at = part.at ?? [0,0,0];
      const group = meshes[index];
      group.visible = !selection || selection === part.id;
      group.position.set(at[0], at[1], at[2] + part.spread * spread);
      positions[part.id] = part.spread * spread;
    }
    guides.update(positions, !selection && showAxes && amount > .1);
  }

  return { root: assembly, position, show(active) {
    subject.visible = !active;
    assembly.visible = active;
  }};
}
