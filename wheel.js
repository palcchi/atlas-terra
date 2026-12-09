import { THREE } from './vendor/three-runtime.js';
import { atlasParts } from './r5-parts.js';

const dimensions = atlasParts.wheel;

export function wheelCenter(bodyWidth) {
  return -bodyWidth / 2 + dimensions.radius - dimensions.protrusion;
}

export function wheelRotor() {
  const group = new THREE.Group();
  group.name = 'Scroll_wheel_rotor';
  const tread = new THREE.MeshStandardMaterial({color:0xf54618, roughness:.64});
  const ribs = new THREE.MeshStandardMaterial({color:0xff6836, roughness:.57});
  const polymer = new THREE.MeshStandardMaterial({color:0x36383b, roughness:.46});
  const metal = new THREE.MeshStandardMaterial({color:0xbfc6cc, roughness:.31, metalness:.59});
  const { radius, treadWidth } = dimensions;

  function disc(name, r, width, z, material) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r,r,width,48), material);
    mesh.name = name;
    mesh.rotation.x = Math.PI / 2;
    mesh.position.z = z;
    group.add(mesh);
  }

  disc('Orange rubber tread', radius - .14, treadWidth, 0, tread);
  for (let i=0; i<36; i++) {
    const angle = i * Math.PI / 18;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(.16,.39,treadWidth - .35), ribs);
    grip.name = 'Moulded tread rib';
    grip.position.set((radius-.08)*Math.cos(angle),(radius-.08)*Math.sin(angle),0);
    grip.rotation.z = angle;
    group.add(grip);
  }
  for (const side of [-1,1]) {
    disc('Moulded hub cheek',3.65,.24,side*(treadWidth/2+.1),polymer);
    for (let i=0; i<6; i++) {
      const angle = i * Math.PI / 3;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(1.5,.52,.1), metal);
      spoke.name = 'Hub reinforcement rib';
      spoke.position.set(2.38*Math.cos(angle),2.38*Math.sin(angle),side*1.76);
      spoke.rotation.z = angle;
      group.add(spoke);
    }
  }
  disc('Stainless encoder axle',.74,5.8,0,metal);
  return group;
}
