import { THREE, OrbitControls, GLTFLoader, RoomEnvironment } from './vendor/three-runtime.js';

import { body, worldPerMm, components, createAssembly, exportPackaging } from './hardware.js';
import { createSimulator } from './simulator.js';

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
  angle: [-2.9, .9, 6.6], assembly: [6, 2.7, 4.6], front: [0, .08, 7], rear: [0, .12, -7],
  left: [-7, .16, 0], wheel: [-5.1, .55, 5.5], right: [7, .16, 0], top: [.05, 7, .08], bottom: [.05,-7,.45],
};
const parts = [
  { id:'screen', name:'Display', text:'The radial launcher and app states appear on the LCD.', normal:front, view:'front', side:'left' },
  { id:'navigation', name:'Directional pad', text:'Moves through the interface.', normal:front, view:'front', side:'left' },
  { id:'shutter', name:'Shutter', text:'Takes a photo. Press twice for Home.', normal:front, view:'front', side:'right' },
  { id:'terra', name:'Terra button', text:'Opens the Terra concept screen.', normal:front, view:'front', side:'right' },
  { id:'wheel', name:'Scroll wheel', text:'Press to open. Roll to browse.', normal:left, view:'wheel', side:'left' },
  { id:'keyring', name:'Strap loop', text:'A fixed loop for a strap or keychain.', normal:front, view:'front', side:'right' },
  { id:'power', name:'Power', text:'Turns Atlas on and off.', normal:right, view:'right', side:'right' },
  { id:'camera', name:'180° camera', text:'Pivots from the back to the front.', normal:back, view:'rear', side:'left' },
  { id:'speaker', name:'Speaker', text:'The rear grille lets sound out.', normal:back, view:'rear', side:'right' },
  { id:'usb', name:'USB-C', text:'Bottom port for power and audio.', normal:bottom, view:'bottom', side:'left' },
];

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

  const gltf = await new GLTFLoader().loadAsync(new URL('./assets/models/atlas.glb', import.meta.url).href);
  const subject=gltf.scene;
  scene.add(subject);
  const enclosure = new THREE.Box3();
  for (const name of ['Mid-frame', 'Front shell', 'Rear shell']) {
    enclosure.union(new THREE.Box3().setFromObject(subject.getObjectByName(name.replaceAll(' ', '_'))));
  }
  const size = enclosure.getSize(new THREE.Vector3());
  if (![size.x, size.y, size.z].every(value => Number.isFinite(value) && value > 0)) {
    throw Error('Housing meshes missing');
  }
  subject.scale.set(...body.map((value, axis) => value * worldPerMm / size.getComponent(axis)));
  const showAssembly = createAssembly(subject);
  const brand = new Image();
  brand.src = './assets/reference/atlas-logo.svg';

  const rotor=subject.getObjectByName('Scroll_wheel_rotor');
  const display=subject.getObjectByName('Figma_display');
  if(!rotor||!display?.material?.map)throw Error('Scroll wheel or LCD missing');
  const figmaScreen=display.material.map.image;
  const lcd=document.createElement('canvas');
  lcd.width=651;
  lcd.height=495;
  const paint=lcd.getContext('2d');
  paint.scale(3,3);
  const lcdTexture=new THREE.CanvasTexture(lcd);
  lcdTexture.colorSpace=THREE.SRGBColorSpace;
  lcdTexture.flipY=false;
  lcdTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  display.material=display.material.clone();
  display.material.map=lcdTexture;
  display.material.toneMapped=false;
  display.material.needsUpdate=true;
  const menuItems=['Terra','Camera','Music','Album','Videos','Games','Network'];
  const detent=Math.PI/7;
  const reelLength=menuItems.length;
  let menuTarget=1, menuPosition=1, wheelAngle=0, drag=null;
  let menuOpen=false, menuReveal=0, menuDirty=true;
  brand.addEventListener('load', () => { menuDirty = true; });
  onScreenChange = () => {
    if (device.menu !== null) menuTarget = device.menu;
    menuOpen = device.menu !== null;
    menuDirty = true;
    elements.menuLabel.textContent = menuOpen ? menuAt(Math.round(menuTarget)) : device.screen;
  };

  const wrapIndex=index=>((index%reelLength)+reelLength)%reelLength;
  const menuAt=index=>menuItems[wrapIndex(index)];

  function paintMenu() {
    paint.fillStyle='#000';
    paint.fillRect(0,0,217,165);
    paint.save();
    paint.beginPath();
    paint.roundRect(5,5,207,155,8);
    paint.clip();
    paint.fillStyle = device.screen === 'Off' ? '#101112' : device.screen === 'Home' ? '#1e2224' : '#f1eee7';
    paint.fillRect(5,5,207,155);
    paint.textAlign = 'left';
    paint.textBaseline = 'alphabetic';
    if (device.screen === 'Home' && brand.complete && brand.naturalWidth) {
      paint.drawImage(brand, 30, 42, 157, 65);
    } else if (device.screen !== 'Off') {
      paint.fillStyle = '#202426';
      paint.font = '700 23px system-ui';
      paint.fillText(device.screen, 20, 75);
      paint.font = '500 12px system-ui';
      paint.fillText(device.detail, 21, 98);
    }

    if(menuReveal>0){
      paint.globalAlpha=menuReveal;
      paint.fillStyle='#ccc';
      paint.fillRect(5,5,207,155);

      if(menuReveal>.999 && Math.abs(menuPosition-Math.round(menuPosition))<.001 && wrapIndex(Math.round(menuPosition))===1){
        // The Camera detent has the original Figma LCD texture baked into the model.
        paint.drawImage(figmaScreen,0,0,217,165);
      } else {
        paint.translate((menuReveal-1)*36,0);
        paint.strokeStyle='#000';
        paint.lineWidth=14;
        paint.lineCap='round';
        paint.beginPath();
        paint.moveTo(1,54);
        paint.lineTo(14,34);
        paint.moveTo(12,67);
        paint.lineTo(34,48);
        paint.moveTo(2,147);
        paint.lineTo(13,160);
        paint.stroke();

        paint.fillStyle='#ff6b38';
        paint.beginPath();
        paint.arc(10,102,2.5,0,2*Math.PI);
        paint.fill();

        paint.textBaseline='middle';
        paint.textAlign='center';
        for(let i=0;i<reelLength;i++){
          const offset=wrapIndex(i-menuPosition+reelLength/2)-reelLength/2;
          const angle=offset*.43;
          const focus=1-Math.min(1,Math.abs(offset));
          const edgeOpacity=1-THREE.MathUtils.smoothstep(Math.abs(offset),1.75,2.02);
          paint.save();
          paint.translate(-4+Math.cos(angle)*27,102+Math.sin(angle)*47);
          paint.rotate(angle*.8);
          paint.globalAlpha=menuReveal*edgeOpacity;
          paint.font=focus>.5?'600 11px system-ui':'400 9px system-ui';
          const width=paint.measureText(menuItems[i]).width+9;
          paint.fillStyle=focus>.5?'#ff6b38':'#000';
          paint.beginPath();
          paint.roundRect(-7,-7,width,14,7);
          paint.fill();
          paint.fillStyle='#fff';
          paint.fillText(menuItems[i],width/2-7,.35);
          paint.restore();
        }
      }
    }
    if (menuReveal > 0.98) {
      paint.globalAlpha = 1;
      paint.fillStyle = '#24282a';
      paint.font = '600 11px ui-monospace, monospace';
      paint.textAlign = 'right';
      paint.fillText(`${wrapIndex(Math.round(menuPosition)) + 1} / ${reelLength}`, 194, 141);
    }
    paint.restore();
    lcdTexture.needsUpdate=true;
  }

  onScreenChange();
  paintMenu();

  const hinge = subject.getObjectByName('Camera_hinge');
  const flipClip = gltf.animations.find(clip => clip.name === 'Camera flip');
  if (!flipClip || !hinge) throw Error('Camera animation missing');
  const mixer = new THREE.AnimationMixer(subject);
  const action = mixer.clipAction(flipClip);
  action.play();
  action.paused=true;
  let flipProgress=0;
  let flipState=false;
  let assemblyActive = false;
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
  const pointer=new THREE.Vector2();
  const detentPixels=15;
  function hitAt(event) {
    if (assemblyActive) return undefined;
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)*2/rect.width-1,1-(event.clientY-rect.top)*2/rect.height);
    wheelRay.setFromCamera(pointer,camera);
    return wheelRay.intersectObject(subject,true)[0];
  }
  const wheelHit = event => hitAt(event)?.object.parent === rotor;
  const hardwareActions = {
    Camera_shutter_and_Home: 'shutter',
    Terra_microphone_button: 'terra',
    Power_key: 'power',
  };
  let clickStart;
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0||drag)return;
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
    if(drag.moved)simulator.turn(drag.base+distance/detentPixels);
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
    if(!event.deltaY||!wheelHit(event))return;
    event.preventDefault();
    event.stopImmediatePropagation();
    simulator.turn(Math.round(menuTarget) + Math.sign(event.deltaY));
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

  elements.flip.addEventListener('click', () => simulator.activate('flip'));
  onCameraChange = () => {
    flipState = device.cameraFront;
    elements.flip.setAttribute('aria-pressed', String(flipState));
    if (!assemblyActive) pose(flipState ? 'front' : 'rear');
  };
  if (device.cameraFront) onCameraChange();

  const mode = document.querySelector('#assembly-mode');
  const slider = document.querySelector('#assembly-spread');
  const isolation = document.querySelector('#assembly-part');
  const detail = document.querySelector('#assembly-detail');
  document.querySelector('#assembly-export').addEventListener('click', () => {
    const geometry = new Blob([exportPackaging(isolation.value)], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(geometry);
    link.download = `atlas-${isolation.value || 'packaging'}.obj`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  for (const part of components) isolation.add(new Option(part.name, part.id));

  function updateAssembly() {
    showAssembly(assemblyActive, Number(slider.value) / 100, isolation.value);
    const part = components.find(item => item.id === isolation.value);
    detail.textContent = part
      ? `${part.name} · ${part.size.join(' × ')} mm (W × H × D). ${part.detail}`
      : 'The outline is the 62 × 104 × 14 mm body. Drag to orbit or choose a component to inspect its dimensions.';
  }
  mode.addEventListener('click', () => {
    assemblyActive = !assemblyActive;
    mode.setAttribute('aria-pressed', String(assemblyActive));
    document.querySelector('#assembly-settings').hidden = !assemblyActive;
    elements.pins.hidden = assemblyActive;
    elements.flip.disabled = assemblyActive;
    document.querySelectorAll('#wheel-prev,#wheel-next,#wheel-press').forEach(button => { button.disabled = assemblyActive; });
    slider.value = assemblyActive ? 72 : 0;
    isolation.value = '';
    updateAssembly();
    pose(assemblyActive ? 'assembly' : (flipState ? 'front' : 'angle'));
  });
  slider.addEventListener('input', updateAssembly);
  isolation.addEventListener('change', updateAssembly);

  const sphere=new THREE.Spherical();
  const center=new THREE.Vector3();
  const projected=new THREE.Vector3();
  const normal=new THREE.Vector3();
  const direction=new THREE.Vector3();
  const hingeWorld=new THREE.Quaternion();
  const ray=new THREE.Raycaster();
  function placeCallouts() {
    if (assemblyActive) return;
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
          const hit=ray.intersectObject(subject,true)[0];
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
    const scale=Math.max(1,.84/camera.aspect);
    const offset=camera.position.clone().sub(controls.target).multiplyScalar(scale/resizeScale);
    camera.position.copy(controls.target).add(offset);
    resizeScale=scale;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    controls.update();
  }).observe(elements.stage);

  document.querySelectorAll('#spin,#flip,#wheel-prev,#wheel-next,#wheel-press,#assembly-mode').forEach(b=>{b.disabled=false;});
  elements.status.hidden=true;
  setSpin(!motion.matches);
  let lastCalloutFrame=0;
  let last=performance.now();
  renderer.setAnimationLoop(now=>{
    const delta=Math.min(.05,(now-last)/1000);
    last=now;
    if(tween){
      const t=THREE.MathUtils.clamp((now-tween.started)/440,0,1);
      const eased=t*t*(3-2*t);
      sphere.set(THREE.MathUtils.lerp(tween.from.radius,tween.to.radius,eased),THREE.MathUtils.lerp(tween.from.phi,tween.to.phi,eased),THREE.MathUtils.lerp(tween.from.theta,tween.to.theta,eased));
      camera.position.setFromSpherical(sphere).add(controls.target);
      if(t===1)tween=null;
    }
    const destination=Number(flipState);
    if(flipProgress!==destination){
      const step=motion.matches?1:delta/flipClip.duration;
      flipProgress=flipState?Math.min(1,flipProgress+step):Math.max(0,flipProgress-step);
      action.time=flipProgress*flipClip.duration;
      mixer.update(0);
    }
    const oldPosition=menuPosition;
    const oldReveal=menuReveal;
    const revealTarget=Number(menuOpen);
    const immediate=motion.matches;
    menuPosition=immediate||Math.abs(menuTarget-menuPosition)<.001?menuTarget:THREE.MathUtils.damp(menuPosition,menuTarget,12,delta);
    menuReveal=immediate||Math.abs(revealTarget-menuReveal)<.002?revealTarget:THREE.MathUtils.damp(menuReveal,revealTarget,menuOpen?7.5:11,delta);
    const spinAngle=-(menuPosition-1)*detent;
    if(spinAngle!==wheelAngle){
      wheelAngle=spinAngle;
      rotor.rotation.z=wheelAngle;
    }
    if(menuDirty||oldPosition!==menuPosition||oldReveal!==menuReveal){
      menuDirty=false;
      paintMenu();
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
