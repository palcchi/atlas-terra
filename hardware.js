import { THREE } from './vendor/three-runtime.js';

export const body = [62, 104, 14];
export const worldPerMm = 3.38 / body[1];

// Coordinates in mm from the body centre. +Z faces the display.
export const components = [
  { id: 'cover', name: 'Cover lens', size: [57, 55, 0.8], at: [0, 22, 6.4], color: 0x171d21, spread: 35, detail: 'Hard-coated clear polycarbonate for the first mock-up. Evaluate glass after drop testing.' },
  { id: 'lcd', name: 'LCD assembly', size: [54, 43, 2.5], at: [0, 22, 4.5], color: 0x789ba6, spread: 24, detail: 'Target a 2.5-inch 4:3 active panel, with a candidate 480 × 360 frame. Allow space for the flex and connector.' },
  { id: 'controls', name: 'Front button board', size: [52, 32, 1], at: [0, -26, 3.8], color: 0xaf7547, spread: 24, detail: 'Raised PC/ABS buttons over tactile switches with a silicone return layer. Shutter and Terra use distinct actions.' },
  { id: 'wheel', name: 'Wheel and encoder', size: [7.5, 16, 6], at: [-26, 16, 0], color: 0xf46a39, spread: 10, detail: 'Textured orange rotor, detented encoder and separate press switch. Shaft shape and ingress sealing need a mock-up.' },
  { id: 'compute', name: 'Compute module envelope', size: [40, 55, 2], at: [1, 11.5, 1.7], color: 0x3f815d, spread: 9, detail: 'The 55 × 40 mm CM4 outline is rotated. The 2 mm height is a visual allocation. Model the actual components and mating connectors before choosing this stack.' },
  { id: 'pcb', name: 'Custom carrier PCB', size: [43, 56, 1.2], at: [0, 11.5, -0.8], color: 0x285745, spread: -4, detail: 'FR-4 outline for power, media, display, camera and inputs. The green board and routing marks represent packaging volumes.' },
  { id: 'battery', name: 'Battery envelope', size: [34, 26, 4.5], at: [-5, -30, -1.4], color: 0xd1ad6d, spread: -16, detail: 'Allocate room for a protected pouch cell, connector, retention and expansion. Capacity and runtime depend on the selected cell and measured draw.' },
  { id: 'speaker', name: 'Speaker chamber', size: [13, 18, 3.5], at: [20, -27, -2], color: 0x424b52, spread: -16, detail: 'A gasketed cavity beside the cell. The acoustic duct to the rear grille still needs routing and tuning.' },
  { id: 'usb', name: 'USB-C daughterboard', size: [20, 8, 4], at: [0, -47.5, 0], color: 0x729280, spread: -6, detail: 'A replaceable connector board for charging and data. USB audio is a separate validation item.' },
  { id: 'camera', name: 'Camera hinge keep-out', size: [29, 9, 6.5], at: [-12, 46, -1.5], color: 0x59565e, spread: -15, detail: 'Internal space for the fixed hinge and flex exit. Orbit the exterior model to compare the two positions of the external camera.' },
  { id: 'antenna', name: 'Wi-Fi antenna reserve', size: [15, 8, 3], at: [19, 46, -2], color: 0x9694b5, spread: -15, detail: 'Reserve a polymer RF window plus antenna clearance. LTE would need its own modem, antenna and power design.' },
];

export function createAssembly(subject) {
  const assembly = new THREE.Group();
  assembly.name = 'Atlas packaging volumes';
  assembly.scale.setScalar(worldPerMm);
  subject.parent.add(assembly);
  assembly.visible = false;

  const outlines = new THREE.EdgesGeometry(new THREE.BoxGeometry(...body));
  assembly.add(new THREE.LineSegments(outlines, new THREE.LineBasicMaterial({ color: 0x98968e, transparent: true, opacity: 0.6 })));

  const meshes = components.map(part => {
    const group = new THREE.Group();
    group.name = part.name;
    const geometry = new THREE.BoxGeometry(...part.size);
    const surface = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color: part.color, roughness: 0.53, metalness: part.id === 'usb' ? 0.48 : 0.15,
    }));
    group.add(surface, new THREE.LineSegments(new THREE.EdgesGeometry(geometry),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.29 })));
    if (part.id === 'pcb' || part.id === 'compute') {
      const chip = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x202a27, roughness: 0.75 }));
      chip.position.set(-3, 5, part.size[2] / 2 + 0.02);
      group.add(chip);
    }
    assembly.add(group);
    return group;
  });

  return function showAssembly(active, amount, selection) {
    subject.visible = !active;
    assembly.visible = active;
    for (const [index, part] of components.entries()) {
      meshes[index].visible = !selection || selection === part.id;
      meshes[index].position.set(...part.at);
      meshes[index].position.z += part.spread * amount;
    }
  };
}

export function exportPackaging(selection) {
  const lines = ['# Atlas packaging volumes', '# Millimetres, Y up, Z towards the display'];
  const faces = [[1, 4, 3, 2], [5, 6, 7, 8], [1, 5, 8, 4], [2, 3, 7, 6], [1, 2, 6, 5], [4, 8, 7, 3]];
  const corners = [[-1,-1,-1], [1,-1,-1], [1,1,-1], [-1,1,-1], [-1,-1,1], [1,-1,1], [1,1,1], [-1,1,1]];
  let offset = 0;
  for (const part of components) {
    if (selection && part.id !== selection) continue;
    lines.push('o Atlas_' + part.id);
    for (const corner of corners) {
      const point = corner.map((side, axis) => part.at[axis] + side * part.size[axis] / 2);
      lines.push('v ' + point.map(coordinate => coordinate.toFixed(3)).join(' '));
    }
    for (const face of faces) {
      lines.push('f ' + face.map(index => index + offset).join(' '));
    }
    offset += corners.length;
  }
  return lines.join('\n') + '\n';
}
