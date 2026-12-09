import { THREE } from './vendor/three-runtime.js';
import { worldPerMm } from './hardware.js';

export function meshObj(subject, label) {
  subject.updateWorldMatrix(true, true);
  const toMillimetres = new THREE.Matrix4().makeScale(1 / worldPerMm, 1 / worldPerMm, 1 / worldPerMm);
  const point = new THREE.Vector3();
  const lines = [`# ${label}. Millimetres, Y up.`];
  let offset = 1;
  let group = 0;
  subject.traverseVisible(mesh => {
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
