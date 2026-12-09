import { THREE } from './vendor/three-runtime.js';
import { body, worldPerMm } from './hardware.js';

const [width, height, depth] = body;
const front = depth / 2;
const rear = -front;
const mm = height / 338;
const fromFront = (x, y, z) => [(x - 121) * mm, (169 - y) * mm, z];

function roundRect(w, h, r) {
  const x = -w / 2, y = -h / 2;
  const path = new THREE.Shape();
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

function extrude(parent, name, shape, thickness, material, at, bevel = 0) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: 3, curveSegments: 12, steps: 1,
  });
  geometry.translate(0, 0, -thickness / 2);
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  result.position.set(...at);
  parent.add(result);
  return result;
}

function drum(parent, name, radius, thickness, material, at) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 56), material);
  mesh.name = name;
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(...at);
  parent.add(mesh);
  return mesh;
}

function marker(parent, id, at) {
  const point = new THREE.Object3D();
  point.name = 'hotspot_' + id;
  point.position.set(...at);
  parent.add(point);
}

function displaySurface(parent, material) {
  const w = 205 * mm, h = 153 * mm;
  const geometry = new THREE.ShapeGeometry(roundRect(w, h, 2));
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5);
  const screen = new THREE.Mesh(geometry, material);
  screen.name = 'Figma_display';
  screen.position.set(...fromFront(120.5, 97.5, front + 0.76));
  parent.add(screen);
  return screen;
}

function roundedCross() {
  const contour = [[-10,-58],[10,-58],[10,-10],[58,-10],[58,10],[10,10],[10,58],[-10,58],[-10,10],[-58,10],[-58,-10],[-10,-10]];
  const shape = new THREE.Shape();
  for (let i = 0; i < contour.length; i++) {
    const point = new THREE.Vector2(...contour[i]);
    const previous = new THREE.Vector2(...contour.at(i - 1)).sub(point).setLength(8).add(point);
    const next = new THREE.Vector2(...contour[(i + 1) % contour.length]).sub(point).setLength(8).add(point);
    if (i === 0) shape.moveTo(previous.x * mm, previous.y * mm);
    else shape.lineTo(previous.x * mm, previous.y * mm);
    shape.quadraticCurveTo(point.x * mm, point.y * mm, next.x * mm, next.y * mm);
  }
  shape.closePath();
  return shape;
}

export function createExterior(texture) {
  const subject = new THREE.Group();
  subject.name = 'Atlas Figma revision';
  subject.scale.setScalar(worldPerMm);
  const finish = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const pearl = finish(0xf4f5f5, 0.23, 0.14);
  const rim = finish(0xdfe2e4, 0.32, 0.22);
  const dark = finish(0x131416, 0.25, 0.1);
  const black = finish(0x050506, 0.42);
  black.envMapIntensity = 0.4;
  const orange = finish(0xf54618, 0.32);
  orange.envMapIntensity = 0.66;
  const ringMetal = finish(0x393a3c, 0.3, 0.65);
  const lens = finish(0x161b26, 0.14, 0.48);
  const port = finish(0x48494c, 0.28, 0.7);

  extrude(subject, 'Mid-frame', roundRect(width - 1, height - 1, 4.4), depth - 3, rim, [0,0,0], 0.5);
  for (const side of [-1, 1]) {
    extrude(subject, side === 1 ? 'Front_shell' : 'Rear_shell',
      roundRect(width - 1.6, height - 1.6, 4.5), 1.05, pearl, [0,0,side * (front - 1.3)], 0.75);
  }

  extrude(subject, 'Display_surround', roundRect(217 * mm - 0.4, 165 * mm - 0.4, 3.7),
    0.74, black, fromFront(120.5, 97.5, front + 0.12), 0.2);
  const screen = displaySurface(subject, new THREE.MeshBasicMaterial({map: texture, toneMapped: false}));
  extrude(subject, 'Directional_navigation_pad', roundedCross(), 1.1, orange, fromFront(78, 256, front + 0.96), 0.55);
  for (const [name, id, y] of [['Camera_shutter_and_Home','shutter',223], ['Terra_microphone_button','terra',291]]) {
    drum(subject, name + '_collar', 7.8, 0.65, ringMetal, fromFront(186, y, front + 0.3));
    drum(subject, name, 7.15, 1.15, black, fromFront(186, y, front + 0.95));
    marker(subject, id, fromFront(186, y, front + 1.6));
  }
  marker(subject, 'screen', fromFront(121, 75, front + 0.78));
  marker(subject, 'navigation', fromFront(78, 255, front + 2.1));

  const wheelY = fromFront(0, 118, 0)[1];
  const rotor = new THREE.Group();
  rotor.name = 'Scroll_wheel_rotor';
  rotor.position.set(-width / 2 + 2.8, wheelY, 0);
  subject.add(rotor);
  drum(rotor, 'Orange_scroll_wheel_tread', 5.1, 5.6, orange, [0,0,0]);
  for (let i = 0; i < 30; i++) {
    const theta = i * Math.PI / 15;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.28,0.45,4.4), orange);
    grip.position.set(5.06 * Math.cos(theta), 5.06 * Math.sin(theta), 0);
    grip.rotation.z = theta;
    rotor.add(grip);
  }
  marker(subject, 'wheel', [rotor.position.x - 5.18, wheelY, 0]);
  const power = extrude(subject, 'Power_key', roundRect(3, 10.7, 1.5), 1.7, orange, [width / 2, wheelY, 0], 0.28);
  power.rotation.y = Math.PI / 2;
  marker(subject, 'power', [width / 2 + 1.1, wheelY, 0]);

  const tray = extrude(subject, 'Service_tray', roundRect(3, 13, 1.45), 0.55, orange, [-width / 2, -34, 0], 0.15);
  tray.rotation.y = -Math.PI / 2;
  const trayHole = drum(subject, 'Tray_pin_recess', 0.45, 0.11, black, [-width / 2 - 0.45, -29.4, 0]);
  trayHole.rotation.z = Math.PI / 2;
  trayHole.rotation.x = 0;

  const loop = new THREE.Mesh(new THREE.TorusGeometry(7.25, 1.75, 20, 72), ringMetal);
  loop.position.set(width / 2 + 0.2, height / 2 + 0.2, 0);
  subject.add(loop);
  extrude(subject, 'Loop_seat', roundRect(6, 9, 2), 3, dark, [width / 2 - 3, height / 2 - 3, 0], 0.3);
  marker(subject, 'keyring', [loop.position.x + 0.8, loop.position.y + 8.5, 1.8]);

  const cameraX = -17;
  const hinge = new THREE.Group();
  hinge.name = 'Camera_hinge';
  hinge.position.set(cameraX, height / 2 - 2.6, rear - 0.85);
  subject.add(hinge);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 33, 40), dark);
  axle.rotation.z = Math.PI / 2;
  axle.position.copy(hinge.position);
  subject.add(axle);
  const pod = new THREE.Shape();
  pod.moveTo(-15.7, 0); pod.lineTo(15.7, 0); pod.lineTo(15.7, -21);
  pod.absarc(0, -21, 15.7, 0, -Math.PI, true);
  pod.lineTo(-15.7, 0);
  extrude(hinge, 'Rotating_camera_pod', pod, 3.1, black, [0,0,-1.3], 0.52);
  drum(hinge, 'Lens_barrel', 10.85, 2.1, dark, [0,-24.5,-3.1]);
  drum(hinge, 'Lens_bezel', 9.75, 0.75, ringMetal, [0,-24.5,-4.47]);
  const convex = new THREE.Mesh(new THREE.SphereGeometry(8.8, 40, 22), lens);
  convex.name = 'Optical_glass';
  convex.scale.z = 0.22;
  convex.position.set(0,-24.5,-4.55);
  hinge.add(convex);
  drum(hinge, 'Flash_diffuser', 1.51, 0.32, new THREE.MeshBasicMaterial({color:0xffedc5}), [0,-9,-3.45]);
  marker(hinge,'camera',[0,-24.5,-6.7]);

  const grilleY = -23.5;
  for (let i = 0; i < 8; i++) {
    const theta = Math.PI * i / 4;
    const slot = extrude(subject, 'Rear_speaker_slot_' + i, roundRect(1.45,11.4,0.7), 0.16, black,
      [Math.sin(theta) * 12.1, grilleY + Math.cos(theta) * 12.1, rear - 0.09]);
    slot.rotation.z = -theta;
  }
  marker(subject,'speaker',[0,grilleY,rear - 0.21]);
  for (const [name, w, h, y, material] of [
    ['USB_C_rim',12,4.1,-height / 2 - 0.13,port],
    ['USB_C_recess',10.4,2.7,-height / 2 - 0.27,black],
    ['USB_C_tongue',6.9,0.52,-height / 2 - 0.39,port],
  ]) {
    const mesh = extrude(subject,name,roundRect(w,h,h/2),0.17,material,[0,y,0]);
    mesh.rotation.x = Math.PI / 2;
  }
  for (const side of [-1,1]) for (let i = 0; i < 9; i++) {
    const hole = drum(subject,'Bottom_grille',0.44,0.15,black,[side * (14 + 1.9 * i),-height / 2 - 0.06,0]);
    hole.rotation.x = 0;
  }
  marker(subject,'usb',[0,-height / 2 - 0.42,0]);
  return { subject, rotor, hinge, screen };
}

export function exteriorObj(subject) {
  subject.updateWorldMatrix(true, true);
  const toMillimetres = new THREE.Matrix4().makeScale(1 / worldPerMm, 1 / worldPerMm, 1 / worldPerMm);
  const point = new THREE.Vector3();
  const lines = ['# Atlas R2 exterior. Millimetres, Y up.'];
  let offset = 1;
  let group = 0;
  subject.traverse(mesh => {
    if (!mesh.isMesh) return;
    const transform = toMillimetres.clone().multiply(mesh.matrixWorld);
    const positions = mesh.geometry.getAttribute('position');
    const index = mesh.geometry.index;
    lines.push('o ' + (mesh.name || 'Exterior') + '_' + (++group));
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(transform);
      lines.push('v ' + point.toArray().map(value => value.toFixed(4)).join(' '));
    }
    for (let i = 0; i < (index?.count ?? positions.count); i += 3) {
      const triangle = [i,i+1,i+2].map(vertex => offset + (index ? index.getX(vertex) : vertex));
      lines.push('f ' + triangle.join(' '));
    }
    offset += positions.count;
  });
  return lines.join('\n') + '\n';
}
