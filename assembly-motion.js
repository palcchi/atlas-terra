// Exploded illustration in millimetres. These are presentation offsets, not
// validated service trajectories. CAD parts retain their authored home pose.
export const caseMotion = {
  Frame: {delta:[0,0,0], window:[0,1]},
  'Front cover': {delta:[0,0,140], window:[.16,.44]},
  'Rear cover': {delta:[0,0,-110], window:[.16,.44]},
  Fasteners: {delta:[0,0,-145], window:[0,.16]},
  'Wheel front bushing': {delta:[0,0,28], window:[.78,.88]},
  'Wheel rear bushing': {delta:[0,0,-28], window:[.78,.88]},
  'Wheel spindle': {delta:[0,0,44], window:[.68,.78]},
  'Wheel carrier': {delta:[-19,0,0], window:[.88,1]},
  'Button guides': {delta:[0,0,160], window:[.16,.44]},
  'Button plungers': {delta:[0,0,185], window:[.16,.44]},
  'Hinge mounts': {delta:[0,20,-10], window:[.88,1]},
  'Hinge clip': {delta:[17,0,0], window:[.68,.76]},
  'Hinge pin': {delta:[-22,0,0], window:[.76,.84]},
  'Hinge barrel': {delta:[0,37,-15], window:[.84,1]},
  'Speaker seal': {delta:[0,0,-90], window:[.44,.68]},
  'Power slider': {delta:[13,0,0], window:[.68,1]},
};
export const partMotion = {
  display:{delta:[0,0,90],window:[.44,.68]},
  'front-controls':{delta:[0,0,210],window:[.16,.44]},
  wheel:{delta:[-33,0,0],window:[.88,1]},
  camera:caseMotion['Hinge barrel'],
  keyring:{delta:[18,18,0],window:[.68,1]},
  'power-side-controls':{delta:[18,0,0],window:[.68,1]},
  shutter:{delta:[0,0,210],window:[.16,.44]},
  terra:{delta:[0,0,210],window:[.16,.44]},
  'main-pcb':{delta:[0,0,-32],window:[.44,.68]},
  battery:{delta:[0,0,-65],window:[.44,.68]},
  'battery-reserve':{delta:[0,0,-65],window:[.44,.68]},
  'display-envelope':{delta:[0,0,70],window:[.44,.68]},
  'battery-lead':{delta:[27,0,-52],window:[.44,.68]},
};
export function caseMotionKey(name, group) {
  if(group!=='Wheel bearings')return group;
  if(name.includes('spindle'))return 'Wheel spindle';
  return name.includes('-2')?'Wheel rear bushing':'Wheel front bushing';
}
export function motionProgress(progress, window=[0,1]) {
  const t=Math.max(0,Math.min(1,(progress-window[0])/(window[1]-window[0])));
  return t*t*(3-2*t);
}
export function assemblyPhase(progress) {
  if(progress<=0)return 'Assembled';
  if(progress<.16)return '1 / 4 · Release rear screws';
  if(progress<.44)return '2 / 4 · Separate covers and front controls';
  if(progress<.68)return '3 / 4 · Expose display, board and battery';
  if(progress<1)return '4 / 4 · Separate hinge and wheel hardware';
  return 'Fully exploded · select a group to inspect';
}
