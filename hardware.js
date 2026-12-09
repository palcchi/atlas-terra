import { THREE } from './vendor/three-runtime.js';

import { carrier } from './pcb.js';
import { atlasParts } from './r5-parts.js';
import { directionalMechanism, hingeMechanism, keyMechanism } from './mechanism.js';
import { wheelCenter } from './wheel.js';
import { acousticParts, batteryPack, cameraHead, displayStack, keySocket, logicBoard,
  substrate, usbBoard, wheelAssembly } from './part-detail.js';
import { keysLayout } from './keys-layout.js';
import { fastenerGuides, loadMechanicalGroups, mechanicalParts } from './mechanical.js';

export const body = [242 * 104 / 338, 104, 14];
export const worldPerMm = 3.38 / body[1];

// Coordinates in mm from the body centre. +Z faces the display.
export const components = [
  { id: 'lcd', ...atlasParts.lcd, color: 0x355461, spread: 42, detail: 'A 59 × 43 mm active window over a polariser frame, light diffuser and stamped backplate. The folded DSI/backlight flex has exposed end contacts and a stiffener.' },
  { id: 'key-section', name: 'Shutter button section', at:[20,-16.7,atlasParts.keys.at[2]], spread:0,
    inspectionOnly:true, detail:'Cap → guided stem → actuator post → tactile switch → routed key PCB. The shoulder meets the housing ledge to limit press. Terra uses the same stack.' },
  { id: 'dpad-section', name: 'D-pad rocker section', at:[-13.2,-26,atlasParts.keys.at[2]], spread:0,
    inspectionOnly:true, detail:'The orange cap pivots on a centre fulcrum. Each arm drives its own tactile switch. Set a direction and slide through the nominal travel.' },
  { id: 'controls', ...atlasParts.keys, name: 'Atlas R4 routed key PCB', color: 0x316753, spread: 33, detail: 'Six Omron B3U-1000P switches on a routed two-layer PCB. A rear-mounted 7-pin JST SH carries six active-low inputs and ground.' },
  { id: 'wheel', name: 'Scroll wheel and encoder', at: [wheelCenter(body[0]), atlasParts.wheel.y, 0], spread: 8,
    detail: 'The mouse-style tread is 3.0 mm wide and the edge protrudes 1.2 mm. The assembly shows the axle, bushings, yoke, quadrature encoder, press switch and output flex. Press travel and dirt protection need a prototype.' },
  { id: 'pcb', name: 'Atlas custom logic board', size: carrier.size, at: carrier.at, color: 0x245c45, spread: 5, detail: 'Four mounting holes, labelled IC packages, connector housings and contacts, and representative passives and test points. Actual footprints, nets and routing remain to be defined.' },
  { id: 'battery', ...atlasParts.battery, color: 0xb8b5aa, spread: -28, detail: 'Custom 1S pouch with heat-sealed edges, tab protection, three-wire harness and adhesive pull tab. 1050 mAh is a target. The cell supplier specifies swelling and electrical limits.' },
  { id: 'speaker', name: 'Speaker and gasket', size: [15, 19, 3.5], at: [25.5, -30, -2], color: 0x424b52, spread: -28, detail: 'One enclosed mono speaker and compressible seal. Route an acoustic chamber to the rear outlet and keep the bottom mic port separated.' },
  { id: 'mic', name: 'Bottom-port MEMS microphone', size: [7, 5, 2], at: [26, -47, -0.2], color: 0x4d5968, spread: -14, detail: 'Budget a gasketed bottom port next to the perforation array. An I²S or PDM microphone supports one-shot Terra commands. Keep it mechanically isolated from the speaker.' },
  { id: 'usb', name: 'USB-C daughterboard', size: [22, 6, 3.4], at: [0, -48.6, 0], color: 0x438265, spread: -7, detail: 'Recessed receptacle with an open metal barrel, tongue, contacts, retention feet and two mounting holes. USB 2.0 and charging are the electrical targets.' },
  { id: 'hinge', name: 'Hinge and flex exit', at: atlasParts.camera.pivot, color: 0x59565e, spread: -15, detail: 'Keyed shaft, hard stops at 0° and 180°, strain relief at both ends. Reserve a dynamic-rated flex service loop and validate minimum bend radius with the cable supplier.' },
  { id: 'camera', ...atlasParts.camera, at: atlasParts.camera.pivot.map((value,i)=>value+atlasParts.camera.local[i]), color: 0x30684e, spread: -33, detail: 'Custom fixed-focus CSI-2 head. Small optical carrier, lens barrel and separate dynamic flex. Optics and sensor availability remain engineering checks.' },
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

const detailModels = {
  'key-section': keyMechanism, 'dpad-section': directionalMechanism, pcb: logicBoard, lcd: displayStack, wheel: wheelAssembly, battery: batteryPack,
  speaker: group => acousticParts(group,'speaker'), mic: group => acousticParts(group,'mic'),
  camera: cameraHead, hinge: group => {
    const moving = new THREE.Group();
    group.add(moving);
    const hardware = hingeMechanism(group,moving,[0,0,0]);
    hardware.inspect(true);
  }, usb: usbBoard,
};

function detailMesh(group, part) {
  if (detailModels[part.id]) {
    detailModels[part.id](group, part.size);
    return;
  }
  if (part.id === 'controls') {
    substrate(group,part.size,atlasParts.keys.mounts);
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
    keySocket(group,...atlasParts.keys.connector);
  } else if (part.id === 'antenna') {
    substrate(group,[15,8,.55],[]);
    for (let i=0;i<5;i++) {
      box(group,[.58,4.5,.065],0xd0a45b,[-5+i*2.3,0,.31],.55).name='Illustrative antenna element';
      if (i<4) box(group,[2.87,.58,.065],0xd0a45b,[-3.85+i*2.3,i%2===0?1.96:-1.96,.31],.55).name='Return segment';
    }
    cylinder(group,.94,.72,0xbca268,[5.6,-2.39,.62]);
  }
}

export const assemblyParts = [
  ...mechanicalParts.slice(0, 4),
  ...components,
  ...mechanicalParts.slice(4),
];

// These exterior surfaces are the same objects in both poses.
function exteriorLayer(name) {
  if (/^(Figma_display|Display_surround|hotspot_screen)$/.test(name)) return 'glass';
  if (/^(Directional_|Camera_shutter|Terra_microphone|hotspot_navigation|hotspot_shutter|hotspot_terra)/.test(name)) return 'keys';
  if (/^(Camera_hinge)$/.test(name)) return 'camera_pod';
  if (/^Fixed hinge/.test(name)) return 'hinge';
  if (/^Scroll_wheel_rotor$/.test(name)) return 'wheel';
  if (/^(Power_key|Service_tray|Tray_pin|Strap_loop|Loop_seat|Rear_speaker|hotspot_speaker|hotspot_keyring)/.test(name)) return 'rear';
  if (/^(USB_C|Bottom_grille|hotspot_usb)/.test(name)) return 'usb';
  return null;
}

export async function createAssembly(subject) {
  const detailGroups = await loadMechanicalGroups();
  const detailed = Object.fromEntries(mechanicalParts.map((part,index)=>[part.id,detailGroups[index]]));
  const assembly = new THREE.Group();
  assembly.name = 'Atlas assembly layers';
  const exterior = [];
  for (const object of [...subject.children]) {
    if (/^(Mid-frame|Front_shell|Rear_shell)/.test(object.name)) {
      object.removeFromParent();
      continue;
    }
    exterior.push({object, at:object.position.clone(), id:exteriorLayer(object.name)});
  }
  subject.add(assembly);
  const guides = fastenerGuides();
  assembly.add(guides.group);
  const meshes = Object.fromEntries(assemblyParts.map(part => {
    const group = detailed[part.id] ?? new THREE.Group();
    group.name = part.name;
    if (!detailed[part.id]) detailMesh(group, part);
    assembly.add(group);
    return [part.id,group];
  }));
  const normal = new Set(['front','rear','gasket','closure']);
  const shared = new Set(['glass','keys','camera_pod','hinge']);
  const outer = ['front','rear'];
  const shells = outer.flatMap(id=>meshes[id].children.filter(node=>node.isMesh));

  function position(amount, selection, showAxes, exportAll = false) {
    const spread = selection ? 0 : amount;
    const open = amount > .0005;
    const positions = {};
    for (const part of assemblyParts) {
      const at = part.at ?? [0,0,0];
      const group = meshes[part.id];
      group.visible = selection ? selection === part.id
        : !shared.has(part.id) && !part.inspectionOnly && (open || normal.has(part.id) || exportAll);
      group.position.set(at[0], at[1] + (part.id==='camera'?19*spread:0), at[2] + part.spread * spread);
      positions[part.id] = part.spread * spread;
      for (const object of group.children) {
        if (object.isLineSegments) object.visible=open || Boolean(selection);
      }
    }
    for (const {object,at,id} of exterior) {
      object.visible = !selection;
      object.position.set(at.x,at.y+(id==='camera_pod'?29*spread:0),at.z+(positions[id]??0));
    }
    // Use the exterior rotor at rest and the full encoder assembly during separation.
    meshes.wheel.children[0].visible = selection==='wheel';
    guides.update(positions, !selection && showAxes && amount > .1);
  }
  position(0,'',false);
  return {
    root: subject, meshes, position,
    setKeyTravel(distance,direction) {
      meshes['key-section'].setTravel(distance);
      meshes['dpad-section'].setTravel(distance,direction);
    },
    hingeCutaway(active) {
      for (const mesh of shells) {
        mesh.material.transparent=active;
        mesh.material.opacity=active?.22:1;
        mesh.material.depthWrite=!active;
      }
    },
  };
}
