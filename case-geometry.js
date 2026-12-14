import { GLTFLoader } from './vendor/three-runtime.js';

export const caseAsset = new URL('./assets/engineering/case/case.glb', import.meta.url);
const replacedNames = new Set([
  'Mid-frame', 'Front_shell', 'Rear_shell', 'Case_seam', 'Case_seam001',
  ...Array.from({length:8}, (_, i) => 'Rear_speaker_slot_' + (i + 1)),
  ...[-1,1].flatMap(side => Array.from({length:9}, (_, i) => 'Bottom_grille_' + side + '_' + i)),
]);

export function replaceAppearanceCase(root) {
  root.traverse(object => {
    if (replacedNames.has(object.name)) {
      object.visible = false;
      object.userData.replacedByCad = true;
    }
  });
}

export async function loadCaseGeometry(unitsPerMetre) {
  const {scene} = await new GLTFLoader().loadAsync(caseAsset.href);
  for (const part of scene.children) {
    part.scale.multiplyScalar(unitsPerMetre);
    part.traverse(mesh => {
      if (mesh.isMesh && !mesh.geometry.hasAttribute('normal')) {
        mesh.geometry.computeVertexNormals();
        mesh.material.flatShading = false;
      }
    });
  }
  return scene;
}
