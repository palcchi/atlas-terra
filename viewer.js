import { THREE, OrbitControls, RoomEnvironment } from './vendor/three-runtime.js';

import { atlasParts } from './r5-parts.js';
import { assemblyParts, createAssembly } from './hardware.js';
import { createSimulator } from './simulator.js';
import { createExterior } from './exterior.js';
import { meshObj } from './mesh-obj.js';
import { drawReel, dotUrl, positionReel } from './lcd-reel.js';
import { apps, appIndex, wheelRotation } from './launcher.js';

const device = { screen: 'Home', detail: '', menu: null, cameraFront: false };
let onScreenChange = () => {};
let onCameraChange = () => {};
const simulator = createSimulator({
  showMenuOnModel(index) {
    device.menu = index;
    onScreenChange();
  },
  showScreenOnModel(screen, detail) {
    Object.assign(device, { screen, detail, menu: null });
    onScreenChange();
  },
  flipCamera() {
    device.cameraFront = !device.cameraFront;
    onCameraChange();
  },
  getCameraSide: () => device.cameraFront,
});

const elements = {
  stage: document.querySelector('#stage'),
  surface: document.querySelector('#surface'),
  pins: document.querySelector('#pins'),
  status: document.querySelector('#status'),
  flip: document.querySelector('#flip'),
  spin: document.querySelector('#spin'),
  menuLabel: document.querySelector('#menu-label'),
};
const front = [0, 0, 1], back = [0, 0, -1], right = [1,0,0], left = [-1,0,0], bottom = [0,-1,0];
const presets = {
  angle: [-2.9, .9, 6.6], assembly: [6.8, 2.3, 4.3], hinge: [-6.2, 2.1, -3.1], front: [0, .08, 7], rear: [0, .12, -7],
  left: [-7, .16, 0], wheel: [-5.1, .55, 5.5], right: [7, .16, 0], top: [.05, 7, .08], bottom: [.05,-7,.45],
};
const parts = [
  { id:'screen', name:'Display', text:'The radial launcher and app states appear on the LCD.', normal:front, view:'front', side:'left' },
  { id:'navigation', name:'Directional pad', text:'Moves through the interface.', normal:front, view:'front', side:'left' },
  { id:'shutter', name:'Shutter', text:'Takes a photo. Press twice for Home.', normal:front, view:'front', side:'right' },
  { id:'terra', name:'Terra button', text:'Opens Terra for short music commands.', normal:front, view:'front', side:'right' },
  { id:'wheel', name:'Scroll wheel', text:'Press to open. Roll to browse.', normal:left, view:'wheel', side:'left' },
  { id:'keyring', name:'Strap loop', text:'A fixed loop for a strap or keychain.', normal:front, view:'front', side:'right' },
  { id:'power', name:'Power', text:'Turns Atlas on and off.', normal:right, view:'right', side:'right' },
  { id:'camera', name:'180° camera', text:'Pivots from the back to the front.', normal:back, view:'rear', side:'left' },
  { id:'speaker', name:'Speaker', text:'The rear grille lets sound out.', normal:back, view:'rear', side:'right' },
  { id:'usb', name:'USB-C', text:'Bottom port for power and audio.', normal:bottom, view:'bottom', side:'left' },
];

function downloadObj(geometry, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([geometry], { type: 'text/plain' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function start() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden','true');
  elements.surface.append(renderer.domElement);
  const scene = new THREE.Scene();
  const environment = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(environment, .075).texture;
  scene.environmentIntensity = 1.1;
  environment.dispose();
  generator.dispose();

  const camera = new THREE.PerspectiveCamera(39,1,.15,75);
  camera.position.set(...presets.angle);
  const controls = new OrbitControls(camera,renderer.domElement);
  controls.target.set(0,.14,0);
  controls.enablePan=false;
  controls.minDistance=3.4;
  controls.maxDistance=13;
  controls.minPolarAngle=.02;
  controls.maxPolarAngle=Math.PI-.02;
  controls.autoRotateSpeed=1.75;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  controls.enableDamping=!motion.matches;
  controls.update();

  const brand = new Image();
  brand.src = './assets/reference/atlas-logo.svg';
  const dot = new Image();
  dot.src = dotUrl;
  const lcd = document.createElement('canvas');
  lcd.width = 651;
  lcd.height = 495;
  const paint = lcd.getContext('2d');
  paint.scale(3, 3);
  const lcdTexture = new THREE.CanvasTexture(lcd);
  lcdTexture.colorSpace = THREE.SRGBColorSpace;
  lcdTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const { subject, rotor, hinge } = createExterior(lcdTexture);
  scene.add(subject);
  const sweepReady = fetch('./hardware/hinge-clearance.json')
    .then(response => {
      if (!response.ok) throw new Error('Clearance report could not load');
      return response.json();
    })
    .catch(error => { console.warn(error); return null; });
  const assemblyReady = createAssembly(subject).catch(error => {
    console.warn(error);
    return null;
  });
  const exteriorExport = document.querySelector('#exterior-export');
  exteriorExport.disabled = false;
  exteriorExport.addEventListener('click', () => downloadObj(meshObj(subject, 'Atlas exterior'), 'atlas-exterior.obj'));

  let menuTarget=1, menuPosition=1, wheelAngle=0, drag=null;
  let menuOpen=false, menuReveal=0, menuDirty=true;
  for (const graphic of [brand,dot]) graphic.addEventListener('load', () => { menuDirty = true; });
  Promise.all([document.fonts.load('400 9px Poppins'),document.fonts.load('600 11px Poppins')])
    .then(()=>{menuDirty=true;}).catch(console.warn);
  onScreenChange = () => {
    if (device.menu !== null) menuTarget = device.menu;
    menuOpen = device.menu !== null;
    menuDirty = true;
    elements.menuLabel.textContent = menuOpen ? apps[appIndex(menuTarget)] : device.screen;
  };

  function paintMenu() {
    paint.save();
    const { screen, detail } = device;
    paint.fillStyle = screen === 'Off' ? '#141516' : screen === 'Home' ? '#212424' : '#f3f0eb';
    paint.fillRect(0, 0, 217, 165);
    paint.textAlign = 'left';
    paint.textBaseline = 'alphabetic';
    if (screen === 'Home' && brand.complete && brand.naturalWidth) {
      paint.drawImage(brand, 34, 49, 149, 62);
    } else if (screen !== 'Off') {
      paint.fillStyle = '#212424';
      paint.font = '700 23px system-ui';
      paint.fillText(screen, 18, 74);
      paint.font = '500 11px system-ui';
      paint.fillText(detail, 19, 96, 180);
    }

    if (menuReveal > 0) drawReel(paint,menuPosition,menuReveal,dot);
    paint.restore();
    lcdTexture.needsUpdate = true;
  }

  onScreenChange();
  paintMenu();
  let flipProgress = 0;
  let sweepAngle = null;
  let flipState=false;
  let assemblyActive = false;
  let assembly;
  let spread = 0;
  let spreadTarget = 0;
  let tween=null;
  let resizeScale=1;

  function setSpin(enabled) {
    controls.autoRotate=enabled;
    elements.spin.textContent=enabled?'Pause rotation':'Auto-rotate';
    elements.spin.setAttribute('aria-pressed',String(enabled));
  }
  const stopSpin=()=>setSpin(false);

  function pose(view) {
    stopSpin();
    tween=null;
    const roomForCamera = flipState && ['angle','front','rear','left','right'].includes(view) ? 1.22 : 1;
    const end = new THREE.Vector3(...presets[view]).sub(controls.target).multiplyScalar(resizeScale*roomForCamera).add(controls.target);
    if (motion.matches) {
      camera.position.copy(end);
      controls.update();
      return;
    }
    const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const to = new THREE.Spherical().setFromVector3(end.sub(controls.target));
    to.theta = from.theta + Math.atan2(Math.sin(to.theta-from.theta), Math.cos(to.theta-from.theta));
    tween={from,to,started:performance.now()};
  }

  for(const part of parts) {
    part.anchor=subject.getObjectByName('hotspot_'+part.id);
    if(!part.anchor)throw Error('Missing component marker: '+part.id);
    part.vector=new THREE.Vector3(...part.normal);
    part.callout=document.createElement('div');
    part.callout.className='atlas-callout';
    part.callout.hidden=true;
    part.line=document.createElement('span');
    part.line.className='annotation-line';
    part.line.setAttribute('aria-hidden','true');
    part.label=document.createElement('button');
    part.label.type='button';
    part.label.className='annotation-label';
    part.label.setAttribute('aria-label',part.name+'. '+part.text);
    const name=document.createElement('strong');
    name.textContent=part.name;
    const caption=document.createElement('small');
    caption.textContent=part.text;
    part.label.append(name,caption);
    part.label.addEventListener('focus',stopSpin);
    part.label.addEventListener('click',()=>pose(part.id==='camera'&&flipState?'front':part.view));
    part.callout.append(part.line,part.label);
    elements.pins.append(part.callout);
  }
  function zoom(factor) {
    stopSpin();
    tween=null;
    const offset=camera.position.clone().sub(controls.target);
    offset.setLength(THREE.MathUtils.clamp(offset.length()*factor,controls.minDistance,controls.maxDistance));
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }
  elements.spin.addEventListener('click',()=>{
    tween=null;
    setSpin(!controls.autoRotate);
  });
  motion.addEventListener('change', event => {
    controls.enableDamping=!event.matches;
    if(event.matches)stopSpin();
  });
  document.querySelector('#wheel-prev').addEventListener('click',()=>{pose('wheel');simulator.turn(Math.round(menuTarget) - 1);});
  document.querySelector('#wheel-next').addEventListener('click',()=>{pose('wheel');simulator.turn(Math.round(menuTarget) + 1);});
  document.querySelector('#wheel-press').addEventListener('click',()=>{pose('wheel');simulator.press();});
  const wheelRay=new THREE.Raycaster();
  function visibleHit(hit) {
    for (let object=hit.object;object;object=object.parent) {
      if (!object.visible) return false;
    }
    return true;
  }
  const pointer=new THREE.Vector2();
  const detentPixels=15;
  function hitAt(event) {
    if (assemblyActive) return undefined;
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)*2/rect.width-1,1-(event.clientY-rect.top)*2/rect.height);
    wheelRay.setFromCamera(pointer,camera);
    return wheelRay.intersectObject(subject,true).find(visibleHit);
  }
  const wheelMarker=subject.getObjectByName('hotspot_wheel');
  const wheelAnchor=new THREE.Vector3();
  function wheelHit(event) {
    if (hitAt(event)?.object.parent===rotor) return true;
    wheelMarker.getWorldPosition(wheelAnchor);
    // A slightly larger input target makes the 3 mm tread easier to grab.
    if (camera.position.x>=wheelAnchor.x+.13) return false;
    wheelAnchor.project(camera);
    const bounds=renderer.domElement.getBoundingClientRect();
    const x=bounds.left+(wheelAnchor.x*.5+.5)*bounds.width;
    const y=bounds.top+(.5-wheelAnchor.y*.5)*bounds.height;
    return wheelAnchor.z<1 && Math.hypot(event.clientX-x,event.clientY-y)<(event.pointerType==='touch'?17:9);
  }
  const hardwareActions = {
    Camera_shutter_and_Home: 'shutter',
    Terra_microphone_button: 'terra',
    Power_key: 'power',
  };
  let clickStart;
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0||drag||assemblyActive||spread>.002||sweepAngle!==null)return;
    if (!wheelHit(event)) {
      clickStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
      return;
    }
    clickStart = undefined;
    stopSpin();
    tween=null;
    controls.enabled=false;
    drag={id:event.pointerId,startY:event.clientY,base:Math.round(menuTarget),moved:false};
    canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
    event.stopImmediatePropagation();
  },true);
  canvas.addEventListener('pointermove',event=>{
    if(!drag){
      elements.surface.classList.toggle('wheel-over',wheelHit(event));
      return;
    }
    if(drag.id!==event.pointerId)return;
    const distance=event.clientY-drag.startY;
    drag.moved ||= Math.abs(distance)>4;
    if(drag.moved)simulator.turn(drag.base-distance/detentPixels);
  });
  function finishWheel(event) {
    if(!drag||drag.id!==event.pointerId)return;
    const variant=drag;
    drag=null;
    if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
    controls.enabled=true;
    if(event.type==='pointerup'&&!variant.moved)simulator.press();
    else if(variant.moved)simulator.turn(Math.round(menuTarget));
  }
  canvas.addEventListener('pointerup', event => {
    finishWheel(event);
    const start = clickStart;
    clickStart = undefined;
    if (!start || start.id !== event.pointerId || Math.hypot(start.x - event.clientX, start.y - event.clientY) > 5) return;
    const hit = hitAt(event);
    if (!hit) return;
    const command = hardwareActions[hit.object.name];
    if (command) simulator.activate(command);
    if (hit.object.name === 'Directional_navigation_pad') {
      const delta = hit.point.clone().sub(hit.object.getWorldPosition(new THREE.Vector3()));
      simulator.activate(Math.max(Math.abs(delta.x), Math.abs(delta.y)) < 0.1
        ? 'select' : ((Math.abs(delta.x) >= Math.abs(delta.y) ? delta.x : -delta.y) > 0 ? 'next' : 'previous'));
    }
  });
  canvas.addEventListener('pointercancel', () => { clickStart = undefined; });
  canvas.addEventListener('pointercancel',finishWheel);
  canvas.addEventListener('lostpointercapture',finishWheel);
  canvas.addEventListener('wheel',event=>{
    if(assemblyActive||spread>.002||sweepAngle!==null||!event.deltaY||!wheelHit(event))return;
    event.preventDefault();
    event.stopImmediatePropagation();
    simulator.turn(Math.round(menuTarget) - Math.sign(event.deltaY));
  },{capture:true,passive:false});

  controls.addEventListener('start',()=>{tween=null;stopSpin();});
  elements.stage.addEventListener('keydown',event=>{
    if(event.target!==elements.stage)return;
    const angles={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.13],ArrowDown:[0,.13]};
    if(Object.hasOwn(angles,event.key)){
      event.preventDefault();
      tween=null;
      stopSpin();
      const sphere=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      sphere.theta+=angles[event.key][0];
      sphere.phi=THREE.MathUtils.clamp(sphere.phi+angles[event.key][1],.02,Math.PI-.02);
      camera.position.setFromSpherical(sphere).add(controls.target);
      controls.update();
    } else if(event.key==='+'||event.key==='-'){
      event.preventDefault();
      zoom(event.key==='+'?.82:1.21);
    }
  });

  const sweepButton = document.querySelector('#hinge-check');
  const sweepOptions = document.querySelector('#hinge-settings');
  const degree = document.querySelector('#hinge-angle');
  const clearance = document.querySelector('#hinge-output');
  let sweep;
  function closeSweep() {
    if (sweepAngle===null) return;
    flipProgress = sweepAngle / Math.PI;
    controls.target.set(0,.14,0);
    controls.minDistance=3.4;
    assembly?.hingeCutaway(false);
    elements.pins.hidden=assemblyActive;
    pose(flipState?'front':'angle');
    sweepAngle = null;
    sweepOptions.hidden = true;
    hinge.setInspection(false);
    sweepButton.setAttribute('aria-pressed','false');
  }
  function updateSweep() {
    const angle = Number(degree.value);
    sweepAngle = angle * Math.PI / 180;
    hinge.setAngle(sweepAngle,true);
    clearance.textContent = `${angle}° · ${sweep.samples[angle].toFixed(2)} mm nominal separation`;
  }
  sweepReady.then(report => {
    if (!report) return;
    sweep = report;
    document.querySelector('#hinge-summary').textContent =
      `Min. ${report.minMm.toFixed(2)} mm at ${report.atDeg}° across 181 rigid samples. Flex and tolerances remain open.`;
    sweepButton.disabled = assemblyActive;
  });
  degree.addEventListener('input', updateSweep);
  document.querySelector('#hinge-detents').addEventListener('click',event=>{
    const value=event.target.closest('button')?.dataset.angle;
    if (value===undefined) return;
    degree.value=value;
    updateSweep();
  });
  const {hinge:hingeSpec,keyTravel} = atlasParts;
  document.querySelector('#hinge-datum').textContent =
    `X ${atlasParts.camera.pivot[0]}, Y +${atlasParts.camera.pivot[1]}, Z ${atlasParts.camera.pivot[2]} mm from body centre, along X.`;
  document.querySelector('#hinge-pin').textContent =
    `Ø${hingeSpec.shaftDiameter.toFixed(2)} × ${hingeSpec.shaftLength} mm pin, Ø${hingeSpec.bore.toFixed(2)} mm sleeve bore. ${((hingeSpec.bore-hingeSpec.shaftDiameter)/2).toFixed(2)} mm nominal radial clearance.`;
  document.querySelector('#hinge-flex').textContent =
    `${hingeSpec.flexWidth} mm ribbon from sensor to J2, fixed-side strain relief and R${hingeSpec.bendReserve} mm space target for the loop.`;
  sweepButton.addEventListener('click', () => {
    if (sweepAngle !== null) { closeSweep(); return; }
    degree.value = '0';
    sweepOptions.hidden = false;
    hinge.setInspection(true);
    sweepButton.setAttribute('aria-pressed','true');
    updateSweep();
    assembly?.hingeCutaway(true);
    elements.pins.hidden=true;
    stopSpin();
    tween=null;
    hinge.getWorldPosition(controls.target);
    controls.target.y-=.23;
    controls.minDistance=1.3;
    camera.position.copy(controls.target).add(new THREE.Vector3(-1.65,1.12,-2.3).multiplyScalar(resizeScale));
    controls.update();
  });
  elements.flip.addEventListener('click', () => simulator.activate('flip'));
  onCameraChange = () => {
    closeSweep();
    flipState = device.cameraFront;
    elements.flip.setAttribute('aria-pressed', String(flipState));
    if (!assemblyActive) pose(flipState ? 'front' : 'rear');
  };
  if (device.cameraFront) onCameraChange();

  const mode = document.querySelector('#assembly-mode');
  const slider = document.querySelector('#assembly-spread');
  const isolation = document.querySelector('#assembly-part');
  const detail = document.querySelector('#assembly-detail');
  const axes = document.querySelector('#assembly-axes');
  const lab = document.querySelector('#lab');
  assembly = await assemblyReady;
  const keyTest=document.querySelector('#key-test');
  const keyRange=document.querySelector('#key-travel');
  const keyReadout=document.querySelector('#key-readout');
  const keyDirection=document.querySelector('#key-direction');
  keyRange.max=keyTravel.capStop;
  function updateKeyTravel() {
    const distance=Number(keyRange.value);
    assembly?.setKeyTravel(distance,Number(keyDirection.value));
    const relative=distance-keyTravel.freeGap;
    const phase=relative<0?'free play'
      : distance>=keyTravel.capStop?'hard stop'
      : relative<keyTravel.switchPretravel-.0001?'switch pretravel':'nominal click reached';
    keyReadout.textContent=`${distance.toFixed(2)} mm · ${phase}`;
  }
  keyRange.addEventListener('input',updateKeyTravel);
  keyDirection.addEventListener('change',updateKeyTravel);
  if(assembly) updateKeyTravel();
  mode.disabled = !assembly;
  if (!assembly) mode.title = 'Mechanical assembly could not be loaded.';
  document.querySelector('#assembly-export').addEventListener('click', () => {
    assembly.position(0, isolation.value, false, true);
    try {
      const label = 'Atlas design ' + (isolation.value || 'mechanical assembly');
      downloadObj(meshObj(assembly.root, label), `atlas-design-${isolation.value || 'assembly'}.obj`);
    } finally {
      assembly.position(spread, isolation.value, axes.checked);
    }
  });
  for (const part of assemblyParts) isolation.add(new Option(part.name, part.id));

  function updateAssembly() {
    if (!assembly) return;
    spreadTarget=assemblyActive?Number(slider.value)/100:0;
    if (motion.matches) spread=spreadTarget;
    assembly.position(spread,isolation.value,axes.checked);
    keyTest.hidden = !['key-section','dpad-section'].includes(isolation.value);
    document.querySelector('#key-direction-label').hidden = isolation.value!=='dpad-section';
    const part = assemblyParts.find(item => item.id === isolation.value);
    const dimensions = part?.size ? ` · ${part.size.join(' × ')} mm (W × H × D)` : '';
    detail.textContent = part
      ? `${part.name}${dimensions}. ${part.detail}`
      : 'Layers separate along the enclosure split. Dashed lines trace the closure screws and PCB mounting axes.';
  }
  function frameAssemblyPart() {
    const part = assemblyParts.find(item => item.id === isolation.value);
    if (!part) {
      controls.target.set(0,.14,0);
      controls.minDistance = 3.4;
      pose('assembly');
      return;
    }
    const object = assembly.meshes[part.id];
    const bounds = new THREE.Box3().setFromObject(object);
    const sphere = bounds.getBoundingSphere(new THREE.Sphere());
    const inspectionAngles = {
      pcb:[.24,.18,1], controls:[.22,.25,1], wheel:[-.52,.24,1], lcd:[.34,-.32,1],
      battery:[.28,.17,1], camera:[-.37,.26,-1], hinge:[.32,.48,1], usb:[.3,-1,.55],
      'dpad-section':[.22,-1,.22], 'key-section':[.10,-1,.07], speaker:[-.24,.18,-1], mic:[.31,.28,1], antenna:[.22,.18,1],
    };
    const angle = inspectionAngles[part.id];
    const viewDirection = angle
      ? new THREE.Vector3(...angle).normalize()
      : camera.position.clone().sub(controls.target).normalize();
    const vertical = THREE.MathUtils.degToRad(camera.fov / 2);
    const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
    const distance = Math.max(.28, 1.18 * sphere.radius / Math.sin(Math.min(vertical,horizontal)));
    stopSpin();
    tween = null;
    controls.minDistance = distance * .47;
    controls.target.copy(sphere.center);
    camera.position.copy(sphere.center).addScaledVector(viewDirection,distance);
    controls.update();
  }

  mode.addEventListener('click', () => {
    if (!assembly) return;
    assemblyActive = !assemblyActive;
    controls.target.set(0,.14,0);
    controls.minDistance = 3.4;
    closeSweep();
    sweepButton.disabled = assemblyActive || !sweep;
    lab.classList.toggle('is-assembly', assemblyActive);
    document.querySelector('#tip').textContent = assemblyActive
      ? 'Drag to orbit the assembly. Use the spacing slider to inspect how the layers join.'
      : 'Drag the body to orbit. Drag the orange wheel to browse. Press it to open or select.';
    mode.setAttribute('aria-pressed', String(assemblyActive));
    document.querySelector('#assembly-settings').hidden = !assemblyActive;
    elements.pins.hidden = assemblyActive;
    elements.flip.disabled = assemblyActive;
    exteriorExport.disabled = assemblyActive;
    document.querySelectorAll('#wheel-prev,#wheel-next,#wheel-press').forEach(button => { button.disabled = assemblyActive; });
    slider.value = assemblyActive ? 92 : 0;
    isolation.value = '';
    updateAssembly();
    pose(assemblyActive ? 'assembly' : (flipState ? 'front' : 'angle'));
  });
  axes.addEventListener('change', updateAssembly);
  document.querySelectorAll('[data-view]').forEach(button => {
    button.disabled = false;
    button.addEventListener('click', () => pose(button.dataset.view));
  });
  slider.addEventListener('input', updateAssembly);
  isolation.addEventListener('change', () => { updateAssembly(); frameAssemblyPart(); });
  document.querySelector('#signal-paths').addEventListener('click', event => {
    const button = event.target.closest('[data-inspect]');
    if (!button || !assembly) return;
    if (!assemblyActive) mode.click();
    isolation.value = button.dataset.inspect;
    updateAssembly();
    frameAssemblyPart();
    document.querySelector('#stage').focus({preventScroll:true});
    lab.scrollIntoView({block:'start', behavior:motion.matches ? 'instant' : 'smooth'});
  });


  const sphere=new THREE.Spherical();
  const center=new THREE.Vector3();
  const projected=new THREE.Vector3();
  const normal=new THREE.Vector3();
  const direction=new THREE.Vector3();
  const hingeWorld=new THREE.Quaternion();
  const ray=new THREE.Raycaster();
  function placeCallouts() {
    if (assemblyActive || spread > .002 || sweepAngle!==null) return;
    hinge.getWorldQuaternion(hingeWorld);
    const width=elements.stage.clientWidth,height=elements.stage.clientHeight;
    const rows={left:[],right:[]};
    for(const part of parts) {
      part.anchor.getWorldPosition(center);
      normal.copy(part.vector);
      if(part.id==='camera')normal.applyQuaternion(hingeWorld);
      direction.copy(camera.position).sub(center).normalize();
      const facing=normal.dot(direction)>.16;
      // A near-facing pin can still be concealed by a thicker part of the model.
      let visible=false;
      if(facing){
        projected.copy(center).project(camera);
        if(Math.abs(projected.x)<.95&&Math.abs(projected.y)<.95&&projected.z<1){
          ray.set(camera.position,direction.negate());
          const hit=ray.intersectObject(subject,true).find(visibleHit);
          visible=!hit || hit.distance>=camera.position.distanceTo(center)-.10;
        }
      }
      part.callout.hidden=!visible;
      if(visible) rows[part.side].push({part,x:(projected.x*.5+.5)*width,y:(.5-projected.y*.5)*height});
    }

    const inset=width>680?28:4;
    const labelWidth=THREE.MathUtils.clamp(width*.17,66,170);
    const rowHeight=width>680?64:30;
    for(const [side,entries] of Object.entries(rows)){
      const leftSide=side==='left';
      const labelX=leftSide?inset:width-inset-labelWidth;
      const edge=leftSide?labelX+labelWidth:labelX;
      entries.sort((a,b)=>a.y-b.y);
      let previous=14-rowHeight;
      entries.forEach(({part,x,y},i)=>{
        const labelY=THREE.MathUtils.clamp(y-9,previous+rowHeight,height-32-(entries.length-i-1)*rowHeight);
        previous=labelY;
        part.label.style.transform='translate('+labelX+'px,'+labelY+'px)';
        const dx=edge-x,dy=labelY+9-y;
        part.line.style.width=Math.hypot(dx,dy)+'px';
        part.line.style.transform='translate('+x+'px,'+y+'px) rotate('+Math.atan2(dy,dx)+'rad)';
      });
    }
  }

  new ResizeObserver(()=>{
    const w=elements.stage.clientWidth,h=elements.stage.clientHeight;
    camera.aspect=w/h;
    const scale=Math.max(1,(assemblyActive ? 1.2 : .84)/camera.aspect);
    const offset=camera.position.clone().sub(controls.target).multiplyScalar(scale/resizeScale);
    camera.position.copy(controls.target).add(offset);
    resizeScale=scale;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    controls.update();
  }).observe(elements.stage);

  document.querySelectorAll('#spin,#flip,#wheel-prev,#wheel-next,#wheel-press').forEach(b=>{b.disabled=false;});
  elements.status.hidden=true;
  setSpin(!motion.matches);
  if (assembly && new URLSearchParams(location.search).get('view') === 'assembly') mode.click();
  let lastCalloutFrame=0;
  let last=performance.now();
  renderer.setAnimationLoop(now=>{
    const elapsed=Math.max(0,(now-last)/1000);
    const delta=Math.min(.05,elapsed);
    last=now;
    if(tween){
      const t=THREE.MathUtils.clamp((now-tween.started)/440,0,1);
      const eased=t*t*(3-2*t);
      sphere.set(THREE.MathUtils.lerp(tween.from.radius,tween.to.radius,eased),THREE.MathUtils.lerp(tween.from.phi,tween.to.phi,eased),THREE.MathUtils.lerp(tween.from.theta,tween.to.theta,eased));
      camera.position.setFromSpherical(sphere).add(controls.target);
      if(t===1)tween=null;
    }
    const destination=Number(flipState);
    if (sweepAngle === null && flipProgress !== destination) {
      const step = motion.matches ? 1 : delta / 0.72;
      flipProgress=flipState?Math.min(1,flipProgress+step):Math.max(0,flipProgress-step);
      hinge.setAngle(Math.PI * flipProgress,false);
    }
    if(assembly && spread!==spreadTarget) {
      spread=Math.abs(spread-spreadTarget)<.001?spreadTarget:THREE.MathUtils.damp(spread,spreadTarget,6.3,elapsed);
      assembly.position(spread,isolation.value,axes.checked);
    }
    const oldPosition=menuPosition;
    const oldReveal=menuReveal;
    const revealTarget=Number(menuOpen);
    const immediate=motion.matches;
    menuPosition=immediate||Math.abs(menuTarget-menuPosition)<.001?menuTarget:THREE.MathUtils.damp(menuPosition,menuTarget,12,delta);
    menuReveal=immediate||Math.abs(revealTarget-menuReveal)<.002?revealTarget:THREE.MathUtils.damp(menuReveal,revealTarget,menuOpen?7.5:11,delta);
    const spinAngle = wheelRotation(menuPosition);
    if(spinAngle!==wheelAngle){
      wheelAngle=spinAngle;
      rotor.rotation.z=wheelAngle;
    }
    if(menuDirty||oldPosition!==menuPosition||oldReveal!==menuReveal){
      menuDirty=false;
      paintMenu();
      positionReel(document.querySelector('#device-screen'),menuPosition);
    }
    controls.update(delta);
    renderer.render(scene,camera);
    if(now-lastCalloutFrame>=32){
      placeCallouts();
      lastCalloutFrame=now;
    }
  });
}

start().catch(error=>{
  console.error(error);
  elements.stage.setAttribute('data-fallback', '');
  document.querySelector('#atlas-fallback').hidden = false;
  document.querySelector('#fallback-link').hidden = false;
  document.querySelector('#tip').hidden = true;
  document.querySelector('.controls').hidden = true;
  elements.surface.replaceChildren();
  elements.status.textContent = 'The interactive model is unavailable in this browser.';
});
