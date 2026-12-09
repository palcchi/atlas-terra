import { THREE } from './vendor/three-runtime.js';
import { carrier } from './pcb.js';

export const mechanicalParts = [
  { id:'glass', name:'Display cover lens', size:[66.7,50.7,.8], spread:90, detail:'The cover drops into a recessed seat in the front shell. Modelled as a hard-coated polycarbonate concept with perimeter adhesive to be specified.' },
  { id:'keys', name:'D-pad and keycaps', spread:82, detail:'Three separate keycaps follow the Figma control positions. Retention shoulders sit behind the matching panel openings. Key travel stops and the silicone layer need physical validation.' },
  { id:'front', name:'Front shell with glass seat', spread:61, detail:'Pearl shell with a display rabbet, through-cut key openings, parting groove and four bored insert towers. Nominal walls are 1.5 mm before draft or tooling analysis.' },
  { id:'inserts', name:'Four brass closure inserts', spread:45, detail:'Simplified M2-class insert bodies slide into the front towers from the inside. Select a supplier insert and its recommended bore size before prototyping.' },
  { id:'gasket', name:'Perimeter seam gasket', spread:20, detail:'Recessed gasket sections run in the split-line groove. The wheel, power key and USB-C interrupt the gasket. Local sealing and compression must be specified before any ingress claim.' },
  { id:'board_screws', name:'Four carrier fasteners', spread:18, detail:'Screw axes match the carrier’s four 2.2 mm holes. The CAD shows the head, drive recess and nominal shank without thread geometry.' },
  { id:'lcd_bridge', name:'Display backing bridge', spread:30, detail:'0.5 mm bridge below the LCD keeps bending loads off the panel. A right-side relief keeps the flex accessible.' },
  { id:'camera_pod', name:'Rounded camera blade', spread:-57, detail:'The original rounded silhouette contains a compact custom CSI head. A separate window, side clevises and flex exit preserve the camera service path.' },
  { id:'rear', name:'Rear tray with standoffs', spread:-49, detail:'Hollow shell with four PCB standoffs, battery guide ribs, recessed screw seats, a real speaker grille and separate openings for the USB-C, wheel and camera flex.' },
  { id:'closure', name:'Four closure screws', spread:-68, detail:'Recessed heads enter through the rear tray and engage the brass inserts in the front. Length and engagement are illustrative until the insert and tolerance stack are selected.' },
];

const typed = (encoded, signed) => {
  const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const numbers = signed ? new Int16Array(bytes.length / 2) : new Uint16Array(bytes.length / 2);
  for (let i = 0; i < numbers.length; i++) numbers[i] = signed ? view.getInt16(i * 2, true) : view.getUint16(i * 2, true);
  return numbers;
};

async function loadPart(part) {
  const url = new URL(`./hardware/meshes/${part.id}.b64`, import.meta.url);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Mechanical part could not load: ${part.name}`);
  const compressed = Uint8Array.from(atob((await response.text()).trim()), char => char.charCodeAt(0));
  const unpacked = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const data = await new Response(unpacked).json();
  const group = new THREE.Group();
  group.name = part.name;
  for (const [name, color, points, faces] of data) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(typed(points, true), v => v / 100), 3));
    geometry.setIndex(new THREE.BufferAttribute(typed(faces, false), 1));
    geometry.computeVertexNormals();
    const metal = ['closure','board_screws','inserts'].includes(part.id);
    const material = new THREE.MeshStandardMaterial({
      color, roughness: metal ? 0.34 : 0.49, metalness: metal ? 0.58 : 0.03,
      transparent: part.id === 'glass', opacity: part.id === 'glass' ? 0.54 : 1,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    group.add(mesh);
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 32),
      new THREE.LineBasicMaterial({color:0x323333, transparent:true, opacity:.33, depthWrite:false}));
    outline.raycast = () => {};
    group.add(outline);
  }
  return group;
}

export function loadMechanicalGroups() {
  return Promise.all(mechanicalParts.map(loadPart));
}

export function fastenerGuides() {
  const group = new THREE.Group();
  const axes = [
    ...[-33,33].flatMap(x => [-43,43].map(y => ({x,y,from:'closure',to:'inserts',z0:-5.8,z1:1.1}))),
    ...carrier.holes.map(([x,y])=>({x:x+carrier.at[0],y:y+carrier.at[1],from:'rear',to:'board_screws',z0:-2,z1:0.1})),
  ];
  const material = new THREE.LineDashedMaterial({color:0x846342, transparent:true, opacity:0.58,dashSize:2,gapSize:1.8, depthWrite:false});
  for (const axis of axes) {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(axis.x,axis.y,axis.z0),new THREE.Vector3(axis.x,axis.y,axis.z1),
    ]),material);
    line.userData = axis;
    group.add(line);
  }
  return { group, update: (positions, visible) => {
    group.visible = visible;
    if (!visible) return;
    for (const line of group.children) {
      const {from,to,z0,z1} = line.userData;
      const attr = line.geometry.getAttribute('position');
      attr.setZ(0, z0 + positions[from]);
      attr.setZ(1, z1 + positions[to]);
      attr.needsUpdate = true;
      line.geometry.computeBoundingSphere();
      line.computeLineDistances();
    }
  }};
}
