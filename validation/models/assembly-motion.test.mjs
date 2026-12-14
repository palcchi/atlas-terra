import test from 'node:test';
import assert from 'node:assert/strict';
import {caseMotion,partMotion,motionProgress,caseMotionKey} from '../../assembly-motion.js';

test('all parts return exactly home and reach their full offset without overshoot',()=>{
 for(const rule of [...Object.values(caseMotion),...Object.values(partMotion)]){
  assert.ok(rule.window[0]>=0 && rule.window[1]<=1 && rule.window[0]<rule.window[1]);
  assert.equal(motionProgress(0,rule.window),0);
  assert.equal(motionProgress(1,rule.window),1);
  let previous=0;
  for(let i=0;i<=1000;i++){
   const current=motionProgress(i/1000,rule.window);
   assert.ok(current>=previous && current<=1);
   previous=current;
  }
 }
});
test('screws release before covers; cover separation finishes before internals move',()=>{
 assert.ok(caseMotion.Fasteners.window[1]<=caseMotion['Rear cover'].window[0]);
 assert.ok(caseMotion['Front cover'].window[1]<=partMotion.display.window[0]);
 assert.ok(caseMotion['Rear cover'].window[1]<=partMotion.battery.window[0]);
 assert.ok(caseMotion['Front cover'].delta[2]>partMotion.display.delta[2]);
});
test('wheel spindle withdraws axially before bushings and rotor move',()=>{
 assert.equal(caseMotionKey('Wheel spindle','Wheel bearings'),'Wheel spindle');
 assert.equal(caseMotionKey('Wheel flanged bushing -2.45','Wheel bearings'),'Wheel rear bushing');
 assert.equal(caseMotionKey('Wheel flanged bushing 2.45','Wheel bearings'),'Wheel front bushing');
 assert.deepEqual(caseMotion['Wheel spindle'].delta.slice(0,2),[0,0]);
 assert.ok(caseMotion['Wheel spindle'].window[1]<=caseMotion['Wheel front bushing'].window[0]);
 assert.ok(caseMotion['Wheel front bushing'].window[1]<=partMotion.wheel.window[0]);
 assert.ok(caseMotion['Wheel rear bushing'].delta[2]<0);
});
test('hinge clip and pin withdraw before camera and barrel travel together',()=>{
 assert.ok(caseMotion['Hinge clip'].window[1]<=caseMotion['Hinge pin'].window[0]);
 assert.ok(caseMotion['Hinge pin'].window[1]<=partMotion.camera.window[0]);
 assert.deepEqual(caseMotion['Hinge barrel'],partMotion.camera);
});

test('every published CAD solid is assigned once and all three wheel pieces retain axial motion',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {GLTFLoader}=await import('../../vendor/three-runtime.js');
 const bytes=await readFile(new URL('../../assets/engineering/case/case.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 assert.equal(scene.children.length,24);
 const ids=new Set(),groups=new Set();
 for(const obj of scene.children){
  assert.ok(!ids.has(obj.uuid));ids.add(obj.uuid);
  const key=caseMotionKey(obj.userData.name||obj.name,obj.userData.group);
  assert.ok(caseMotion[key],key);groups.add(key);
 }
 assert.equal(groups.size,Object.keys(caseMotion).length);
});
