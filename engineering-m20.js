import {THREE,OrbitControls,GLTFLoader,RoomEnvironment} from './vendor/three-runtime.js';

import { caseAsset, loadCaseGeometry, replaceAppearanceCase } from './case-geometry.js';

const $=s=>document.querySelector(s);
let raw=new URL('./assets/engineering/m20/',import.meta.url).href;
const stage=$('#stage'),surface=$('#surface'),status=$('#status');
const SOURCE_BODY=[74.46,104,13.54],PACKAGE_TARGET=[74.46,104,15.75],OLD_TARGET=[62,104,15.5];
const dimensions=o=>new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
const center=o=>new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
const fmt=v=>[v.x,v.y,v.z].map(x=>x.toFixed(2)).join(' × ')+' mm';
const v3=a=>new THREE.Vector3(...a);

function fallback(message){
  status.textContent=message;
  $('#pcb-fallback').hidden=false;
  document.querySelectorAll('.toolbar button').forEach(button=>{button.disabled=true;});
}

function start(){
  if(new URLSearchParams(location.search).get('pcb')==='bench'){
    $('#pcb-fallback').href=raw+'placement.svg';
    $('#pcb-fallback img').src=raw+'placement.svg';
    $('#pcb-fallback img').alt='Bench PCB footprint placement';
    $('#glb-download').href=raw+'atlas-m20.glb';
  }
  const scene=new THREE.Scene();let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}
  catch(e){fallback('WebGL unavailable. Open the static KiCad drawing or download the PCB GLB.');return}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  surface.append(renderer.domElement);
  const env=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(env,.08).texture;env.dispose();pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff,0x6e736f,1.2));
  const light=new THREE.DirectionalLight(0xffffff,2.1);light.position.set(60,110,140);scene.add(light);
  const camera=new THREE.PerspectiveCamera(40,1,1,1700);camera.position.set(155,96,250);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.minDistance=24;controls.maxDistance=700;

  const exterior=new THREE.Group(),board=new THREE.Group(),fitParts=new THREE.Group();
  scene.add(exterior,board,fitParts);
  const bodyFrame=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(...SOURCE_BODY)),new THREE.LineBasicMaterial({color:0x5c665f,transparent:true,opacity:.5}));
  const packageFrame=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(...PACKAGE_TARGET)),new THREE.LineBasicMaterial({color:0xd8793a,transparent:true,opacity:.38}));
  const legacyFrame=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(...OLD_TARGET)),new THREE.LineBasicMaterial({color:0xd8793a,transparent:true,opacity:.6}));
  scene.add(bodyFrame,packageFrame,legacyFrame);packageFrame.visible=false;legacyFrame.visible=false;

  const caseAssembly=new THREE.Group();
  caseAssembly.visible=false;
  scene.add(caseAssembly);
  const caseMotion={
    Frame:[0,0,0], 'Front cover':[0,0,46], 'Rear cover':[0,0,-98],
    Fasteners:[0,0,-122], 'Wheel bearings':[-30,0,8], 'Wheel carrier':[-19,0,0],
    'Button guides':[0,0,62], 'Button plungers':[0,0,85], 'Hinge mounts':[0,20,-10],
    'Hinge clip':[17,20,-10], 'Hinge pin':[-22,20,-10], 'Hinge barrel':[0,34,-15],
    'Speaker seal':[0,0,-79], 'Power slider':[13,0,0]
  };
  const inspections={
    'Camera hinge':['Hinge mounts','Hinge barrel','Hinge pin','Hinge clip'],
    'Scroll wheel':['Wheel bearings','Wheel carrier'],
    'Front buttons':['Button guides','Button plungers'],
    'Power slider':['Power slider'],
    'Rear cover':['Rear cover','Speaker seal','Fasteners']
  };
  const caseParts=[];
  const controlFaces=[];
  function registerControlFaces(root){
    const names=[
      ['Scroll_wheel_rotor','Scroll wheel',[-33,0,0]],
      ['Directional_navigation_pad','Front buttons',[0,0,113]],
      ['Camera_shutter_and_Home','Front buttons',[0,0,108]],
      ['Terra_microphone_button','Front buttons',[0,0,108]],
      ['Power_key','Power slider',[18,0,0]]
    ];
    root.updateMatrixWorld(true);
    for(const [name,group,delta] of names){
      const original=root.getObjectByName(name);
      if(!original)continue;
      const copy=original.clone(true);
      original.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);
      caseAssembly.add(copy);
      copy.visible=false;
      controlFaces.push({obj:copy,group,home:copy.position.clone(),delta:v3(delta)});
    }
  }
  function moveCase(progress){
    for(const part of caseParts){
      part.obj.rotation.set(0,0,0);
      part.obj.position.copy(part.home).addScaledVector(part.delta,progress);
    }
  }
  function inspectCase(refocus){
    const choice=$('#case-group').value;
    const groups=inspections[choice];
    const shown=caseParts.filter(part=>!groups||groups.includes(part.group));
    for(const part of caseParts)part.obj.visible=shown.includes(part);
    const progress=Number($('#case-open').value)/100;
    moveCase(progress);
    $('#case-hinge-motion').hidden=choice!=='Camera hinge';
    if(choice==='Camera hinge'){
      const part=shown.find(item=>item.group==='Hinge barrel');
      const angle=Number($('#case-hinge-angle').value);
      $('#case-degrees').textContent=angle+'°';
      const pivot=v3([-.56,1.6725,-.254]).multiplyScalar(104/3.38);
      part.obj.rotation.x=THREE.MathUtils.degToRad(angle);
      part.obj.position.add(pivot).sub(pivot.clone().applyQuaternion(part.obj.quaternion));
    }
    for(const face of controlFaces){
      face.obj.visible=choice===face.group;
      face.obj.position.copy(face.home).addScaledVector(face.delta,progress);
    }
    $('#case-percent').textContent=Math.round(progress*100)+'%';
    $('#case-parts').textContent=groups?shown.map(part=>part.label).join(' · '):shown.length+' CAD parts';
    if(refocus && shown.length){
      const bounds=new THREE.Box3();
      for(const part of shown)bounds.expandByObject(part.obj);
      for(const face of controlFaces)if(face.obj.visible)bounds.expandByObject(face.obj);
      const target=bounds.getCenter(new THREE.Vector3());
      const distance=Math.max(22,bounds.getSize(new THREE.Vector3()).length()*1.7/Math.min(1,camera.aspect));
      controls.target.copy(target);
      camera.position.copy(target).addScaledVector(new THREE.Vector3(.55,.36,1).normalize(),distance);
      controls.update();
    }
    requestRender();
  }
  $('#case-group').onchange=()=>{ $('#case-open').value=0;inspectCase(true); };
  $('#case-open').oninput=()=>inspectCase(true);
  $('#case-hinge-angle').oninput=()=>inspectCase(false);
  const pcbBase=new THREE.Vector3(0,-15,.9);
  let metadata=null,fit=null,extLoaded=false,boardLoaded=false,mode='assembly';
  let explosion=0,playing=false,direction=1,scaleFactor=1;
  const tag=document.createElement('output');tag.className='part-callout';tag.hidden=true;stage.append(tag);
  const explodeRecords=[],fitRecords=[],movementRows=[];
  let selected=null;
  const guideGeometry=new THREE.BufferGeometry();
  const ends=new THREE.BufferAttribute(new Float32Array(6),3);
  guideGeometry.setAttribute('position',ends);
  const guide=new THREE.Line(guideGeometry,new THREE.LineDashedMaterial({
    color:0x914319,dashSize:2,gapSize:1.3,depthTest:false
  }));
  guide.renderOrder=10;
  guide.frustumCulled=false;
  guide.visible=false;
  scene.add(guide);

  function updateGuide(){
    requestRender();
    guide.visible=Boolean(selected && mode==='explode' && explosion>0);
    tag.hidden=!guide.visible;
    if(!guide.visible)return;
    tag.textContent=selected.label;
    const tip=center(selected.part);
    const base=tip.clone().addScaledVector(selected.delta,-explosion);
    ends.setXYZ(0,base.x,base.y,base.z);
    ends.setXYZ(1,tip.x,tip.y,tip.z);
    ends.needsUpdate=true;
    guide.computeLineDistances();
  }

  function fitBox(name,size,at,color,opacity=.5){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),new THREE.MeshStandardMaterial({color,transparent:true,opacity,roughness:.52,depthWrite:false}));
    mesh.name=name;mesh.position.copy(v3(at));fitParts.add(mesh);return mesh;
  }
  const innerShell=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(72.06,101.6,13.35)),new THREE.LineBasicMaterial({color:0x959c97,transparent:true,opacity:.3}));
  fitParts.add(innerShell);

  function rebuildExplodeList(){
    const list=$('#explode-list');list.replaceChildren();
    for(const d of movementRows){
      const row=document.createElement('button');row.className='explode-row';
      const delta=d.delta.map((x,i)=>`${x>0?'+':''}${x}${['X','Y','Z'][i]}`).filter(x=>!x.startsWith('0'));
      row.textContent=`${d.label}  ·  ${d.count} part${d.count===1?'':'s'}  ·  ${delta.join(' / ')}`;
      row.onclick=()=>{
        const part=explodeRecords.find(x=>x.id===d.id)?.objects[0]?.obj||fitRecords.find(x=>x.id===d.id)?.obj||(d.id==='main-pcb'?board:null);
        if(part){
          if(fitRecords.some(r=>r.obj===part))part.visible=true;
          selected={part,delta:v3(d.delta),label:d.label};
          updateGuide();
          for(const button of list.children)button.setAttribute('aria-pressed',String(button===row));
        }
        $('#explode-focus').textContent=`${d.label}: assembled position → ${delta.join(' / ')} mm from assembly datum. ${d.count} source component${d.count===1?'':'s'} move together.`;
      };
      list.append(row);
    }
  }

  function registerExplode(model,definitions){
    for(const def of definitions){
      const objects=[];
      for(const name of def.names){
        const obj=model.getObjectByName(name);
        if(!obj)throw Error('Missing exterior node: '+name);
        if(obj.userData.replacedByCad)continue;
        objects.push({obj,home:obj.position.clone()});
      }
      if(objects.length){
        explodeRecords.push({id:def.id,label:def.label,delta:v3(def.delta).divideScalar(scaleFactor),objects});
        movementRows.push({id:def.id,label:def.label,delta:def.delta,count:objects.length});
      }
    }
    rebuildExplodeList();
  }

  let hinge, cameraSweep, displayStudy, panelStudy, stepFitReport, packagingReport;
  function updateDisplayFit(){
    requestRender();
    const show=mode==='fit' && displayStudy;
    const selection=$('#display-fit').value;
    if(displayStudy)displayStudy.visible=Boolean(show&&selection==='full');
    if(panelStudy)panelStudy.visible=Boolean(show&&selection==='newhaven');
    const provisional=fitRecords.find(item=>item.id==='display-envelope');
    if (show && provisional) provisional.obj.visible=selection==='legacy';
    if (!show) return;
    const study=packagingReport?.display_studies[selection==='full'?'thin':selection];
    const legacyResult=selection==='legacy'
      ? stepFitReport?.rigid_clearance_mm.populated_pcb_to_lcd_envelope
      : stepFitReport?.thin_display_envelope_study.populated_pcb_clearance_mm;
    const gap=study?.board_gap_mm??legacyResult;
    const findings=[];
    if(study&&study.board_overlap_mm3>packagingReport.threshold_mm3){
      findings.push(`Overlaps populated PCB solids by ${study.board_overlap_mm3.toFixed(2)} mm³.`);
    }else if(gap!==undefined){
      findings.push(gap===0?'Touches the populated PCB.':`${gap.toFixed(3)} mm nominal gap to the populated PCB.`);
    }
    if(study?.case_overlap_pairs.length) findings.push('Interference with the CAD case.');
    if(selection==='newhaven') findings.push('Panel body only. The FPC and mounting are open.');
    $('#display-fit-result').textContent=findings.join(' ')||'Waiting for the populated STEP clearance report.';
  }
  $('#display-fit').onchange=updateDisplayFit;
  function setCameraAngle(degrees){
    if (!hinge || !cameraSweep) return;
    requestRender();
    hinge.quaternion.setFromAxisAngle(v3([1,0,0]),THREE.MathUtils.degToRad(degrees));
    const leaf=caseParts.find(part=>part.group==='Hinge barrel');
    if(leaf){
      const pivot=v3([-.56,1.6725,-.254]).multiplyScalar(104/3.38);
      leaf.obj.rotation.x=THREE.MathUtils.degToRad(degrees);
      leaf.obj.position.copy(leaf.home).add(pivot).sub(pivot.clone().applyQuaternion(leaf.obj.quaternion));
    }
    $('#camera-angle').value=degrees;
    $('#camera-angle-value').textContent=`${degrees}°`;
    const hits=Object.entries(cameraSweep.triangle_intersections_by_pair)
      .filter(([, angles])=>angles.includes(degrees)).map(([pair])=>pair.split(' / ')[1]);
    $('#camera-contact').textContent=hits.length
      ? `Sampled contact with ${hits.join(', ')}. Cap fit and flex remain open.`
      : 'No sampled exterior contact at this angle. Housing relief allowance: 0.25 mm. Pin, bushing and flex remain unverified.';
  }
  $('#camera-angle').oninput=e=>setCameraAngle(Number(e.target.value));

  function setMode(next,resetCamera=true){
    playing=false;
    requestRender();
    $('#explode-play').textContent='Play';
    if(next!=='explode'){
      setExplodeProgress(0);
      $('#explode-slider').value='0';
      setExplodeProgressText();
    }
    mode=next;
    // The appearance model and the CAD case share the enclosure datum.
    // Showing both sets of covers causes their surfaces to fight for depth.
    caseAssembly.visible=['assembly','explode','exterior','camera','case'].includes(mode);
    stage.dataset.caseAsset=caseAsset.pathname;
    moveCase(explosion);
    for(const part of caseParts)part.obj.visible=true;
    for(const face of controlFaces)face.obj.visible=false;
    $('#case-panel').hidden=mode!=='case';
    updateGuide();
    if (next!=='camera')setCameraAngle(0);
    $('#camera-panel').hidden=next!=='camera';
    if (next==='camera')setCameraAngle(0);
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    const exteriorMode=['assembly','explode','exterior','camera'].includes(mode);
    exterior.visible=exteriorMode&&extLoaded;
    board.visible=!['case','exterior','camera'].includes(mode)&&boardLoaded;
    fitParts.visible=mode==='fit'||mode==='explode';
    bodyFrame.visible=mode!=='pcb'&&mode!=='exterior'&&$('#frame').getAttribute('aria-pressed')==='true';
    legacyFrame.visible=bodyFrame.visible&&$('#legacy').getAttribute('aria-pressed')==='true';
    packageFrame.visible=bodyFrame.visible&&$('#package').getAttribute('aria-pressed')==='true';
    $('#fit-summary').hidden=mode!=='fit';
    $('#fit-panel').hidden=mode!=='fit';
    $('#explode-panel').hidden=mode!=='explode';
    const showFit=mode==='fit';
    for(const item of fitRecords)item.obj.visible=showFit||item.id==='battery';
    innerShell.visible=showFit;
    updateDisplayFit();
    fitParts.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=showFit?.62:.48}});
    if(mode==='pcb'){board.position.set(0,0,0)}
    else if(fit){board.position.copy(v3(fit.pcb.at))}
    else board.position.copy(pcbBase);
    if(mode==='explode')setExplodeProgress(explosion);
    if(resetCamera){
      controls.target.set(0,0,0);
      camera.position.set(mode==='pcb'?70:155,mode==='pcb'?52:96,mode==='pcb'?120:250);
      if(mode==='camera'){
        controls.target.set(-14,39,0);
        camera.position.set(76,77,-132);
      }
      controls.maxDistance=mode==='explode'?1400:700;
      if(mode==='explode'){
        camera.position.set(275,108,145).multiplyScalar(Math.max(1,1.35/camera.aspect));
      }
      controls.update();
    }
    if(mode==='case')inspectCase(true);
  }

  function setExplodeProgress(f){
    moveCase(f);
    explosion=f;
    for(const group of explodeRecords)for(const item of group.objects)item.obj.position.copy(item.home).addScaledVector(group.delta,f);
    for(const item of fitRecords)item.obj.position.copy(item.home).addScaledVector(item.delta,f);
    board.position.copy(pcbBase).addScaledVector(v3(fit?.internal_explode_mm.board||[0,0,-34]),f);
    updateGuide();
  }

  async function fetchJSON(path){const r=await fetch(raw+path);if(!r.ok)throw Error('Generated board assets are not published');return r.json()}
  function inventory(filter=''){
    const q=filter.toLowerCase();$('#inventory').replaceChildren();
    for(const p of metadata?.footprints||[]){
      if(![p.ref,p.value,p.footprint].join(' ').toLowerCase().includes(q))continue;
      const row=document.createElement('div');row.className='item';
      const a=document.createElement('b'),b=document.createElement('span'),c=document.createElement('small'),d=document.createElement('span');
      a.textContent=p.ref;b.textContent=p.value;c.textContent=p.footprint;d.textContent=p.fixture_lands?'Probe pads':p.dnp?'DNP':p.library_model_available?'Library':'No model';row.append(a,b,c,d);$('#inventory').append(row);
    }
  }

  $('#search').addEventListener('input',e=>inventory(e.target.value));
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
    const r=mode==='pcb'?130:260;const d={angle:[.65,.4,1],front:[0,0,1],back:[0,0,-1],side:[1,0,.01]}[b.dataset.view];
    camera.position.copy(v3(d).normalize().multiplyScalar(r));controls.target.set(0,0,0);controls.update();
  });
  $('#frame').onclick=()=>{
    const on=$('#frame').getAttribute('aria-pressed')!=='true';$('#frame').setAttribute('aria-pressed',String(on));
    bodyFrame.visible=on&&mode!=='pcb'&&mode!=='exterior';legacyFrame.visible=on&&$('#legacy').getAttribute('aria-pressed')==='true';
    packageFrame.visible=on&&$('#package').getAttribute('aria-pressed')==='true';
    requestRender();
  };
  $('#legacy').onclick=()=>{
    const on=$('#legacy').getAttribute('aria-pressed')!=='true';$('#legacy').setAttribute('aria-pressed',String(on));legacyFrame.visible=on&&bodyFrame.visible;requestRender();
  };
  $('#package').onclick=()=>{
    const on=$('#package').getAttribute('aria-pressed')!=='true';$('#package').setAttribute('aria-pressed',String(on));packageFrame.visible=on&&bodyFrame.visible;requestRender();
  };
  $('#reserves').onclick=()=>{$('#reserves').setAttribute('aria-pressed',String(fitParts.visible=!fitParts.visible));requestRender()};
  $('#explode-slider').addEventListener('input',e=>{playing=false;setExplodeProgress(Number(e.target.value)/100);setExplodeProgressText()});
  function setExplodeProgressText(){const n=Math.round(explosion*100);$('#explode-value').textContent=`${n}%`;$('#explode-focus').textContent=n===0?'Assembly aligned · move the slider to separate the same parts.':`Exploded ${n}% · every part animates from its assembled position.`}
  function playExplode(nextDirection, active){
    playing=active;
    direction=nextDirection;
    prior=null;
    $('#explode-play').textContent=playing?'Pause':'Play';
    requestRender();
  }
  $('#explode-play').onclick=()=>playExplode(1,!playing);
  $('#explode-reverse').onclick=()=>playExplode(-1,explosion>0);
  $('#explode-reset').onclick=()=>{playExplode(1,false);setExplodeProgress(0);$('#explode-slider').value='0';setExplodeProgressText()};

  let frame=null, prior=null, contextLost=false;
  function requestRender(){
    if(frame===null&&!contextLost)frame=requestAnimationFrame(render);
  }
  controls.addEventListener('change',requestRender);
  const resize=()=>{
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
    requestRender();
  };
  new ResizeObserver(resize).observe(stage);resize();
  function render(now){
    frame=null;
    const dt=prior===null?0:Math.min((now-prior)/1000,.05);
    prior=now;
    if(playing&&mode==='explode'){
      explosion+=direction*dt*.28;
      if(direction>0 ? explosion>=1 : explosion<=0){explosion=Math.max(0,Math.min(1,explosion));playing=false;$('#explode-play').textContent='Play'}
      setExplodeProgress(explosion);$('#explode-slider').value=String(Math.round(explosion*100));setExplodeProgressText();
    }
    controls.update();
    if(guide.visible){
      const tip=new THREE.Vector3().fromBufferAttribute(ends,1).project(camera);
      tag.style.left=Math.max(5,Math.min(stage.clientWidth-tag.offsetWidth-5,(tip.x+1)*stage.clientWidth/2+8))+'px';
      tag.style.top=Math.max(5,Math.min(stage.clientHeight-28,(1-tip.y)*stage.clientHeight/2))+'px';
    }
    renderer.render(scene,camera);
    if(playing)requestRender();
  }

  const modelJob=new GLTFLoader().loadAsync('./assets/models/atlas.glb').then(g=>{
    const model=g.scene;exterior.add(model);
    const caseNode=model.getObjectByName('Mid-frame')||model.getObjectByName('Front shell');
    const caseDims=dimensions(caseNode);scaleFactor=104/caseDims.y;model.scale.setScalar(scaleFactor);model.updateMatrixWorld(true);
    const datum=center(caseNode);model.position.sub(datum);model.updateMatrixWorld(true);
    registerControlFaces(model);
    replaceAppearanceCase(model);
    extLoaded=true;
    hinge=model.getObjectByName('Camera_hinge');
    if(hinge && g.animations.some(clip=>clip.name==='Camera flip')){
      fetch(new URL('./assets/engineering/m22/camera-sweep.json',import.meta.url))
        .then(response=>{if(!response.ok)throw Error('Camera sweep report unavailable');return response.json();})
        .then(report=>{cameraSweep=report;$('[data-mode=camera]').disabled=false;})
        .catch(error=>console.warn(error));
    }
    if(fit?.explode)registerExplode(model,fit.explode);
    $('#ext-size').textContent=fmt(dimensions(model));
    $('#source-size').textContent=fmt(dimensions(caseNode));
  });

  const fitJob=Promise.all([fetchJSON('../m22/assembly.json'),fetchJSON('../m22/clearance.json')]).then(([definition,clearances])=>{
    fit=definition;
    const battery=fitBox('LP475085 max supplier envelope',fit.battery.size_max,fit.battery.at,0x7a8589,.70);
    const reserve=fitBox('Battery movement and tolerance reserve',fit.battery.reserve,fit.battery.at,0x7b8b96,.18);
    const lcd=fitBox('Provisional display envelope',fit.display.size,fit.display.at,0xc66b3e,.62);
    const study=fit.display.full_aperture_study;
    const thickness=study.target_thickness_mm;
    displayStudy=fitBox('Full aperture display envelope',
      [...study.surface_width_height_mm,thickness],
      [...study.centre_xy_mm,study.package_front_z_mm-thickness/2],0x3b7180,.62);
    displayStudy.visible=false;
    const cable=fitBox('Battery lead channel',fit.harness_reserve.size,fit.harness_reserve.at,0xc27b32,.35);
    const addFitMotion=(id,label,obj,delta)=>{
      fitRecords.push({id,obj,home:obj.position.clone(),delta:new THREE.Vector3(...delta)});
      movementRows.push({id,label,delta,count:1});rebuildExplodeList();
    };
    addFitMotion('battery','Battery pack + tolerance reserve',battery,fit.internal_explode_mm.battery);
    addFitMotion('battery-reserve','Battery keep-out',reserve,fit.internal_explode_mm.battery);
    addFitMotion('display-envelope','Display envelope',lcd,fit.internal_explode_mm.display);
    addFitMotion('battery-lead','Battery lead channel',cable,fit.internal_explode_mm.harness);
    reserve.visible=false; cable.visible=false; lcd.visible=false;
    const measured=clearances.rigid_clearance_mm;
    $('#fit-summary').textContent=`LP475085 protected pack candidate · max 50.5 × 85.5 × 4.9 mm · 2.5 A continuous. Substrate clearance ${measured.battery_reserve_to_pcb_substrate.toFixed(3)} mm; side cable channel ${measured.battery_reserve_to_cable_channel.toFixed(2)} mm. External cell NTC and pack connector still need qualification.`;
    $('[data-mode=fit]').disabled=false;
    if(extLoaded)registerExplode(exterior.children[0],fit.explode);
    board.position.copy(v3(fit.pcb.at));
    return fit;
  });

  const boardJob=(async()=>{
    const compact=new URL('./assets/engineering/m23/',import.meta.url).href;
    if(new URLSearchParams(location.search).get('pcb')!=='bench'){
      const release=await fetch('./assets/engineering/board-release.json').then(r=>r.json());
      if(release.compact){raw=compact;}
      if(release.populatedStep){
        $('#assembly-download').hidden=false;
        fetchJSON('../case/packaging-fit.json').then(report=>{
          const panel=report.display_studies?.newhaven;
          if(!panel)return;
          packagingReport=report;
          panelStudy=fitBox(panel.part,panel.size_mm,panel.center_mm,0x925b3d,.62);
          $('#display-fit option[value=newhaven]').disabled=false;
          updateDisplayFit();
        }).catch(error=>console.warn(error));
        fetchJSON('populated-clearance.json').then(report=>{
          stepFitReport=report;
          updateDisplayFit();
          const element=$('#populated-fit');
          const legacyGap=report.rigid_clearance_mm.populated_pcb_to_lcd_envelope;
          const study=report.thin_display_envelope_study;
          const legacyText=legacyGap>0?`${legacyGap.toFixed(3)} mm gap`:'contact with the PCB';
          element.textContent=`The 3 mm provisional display envelope has ${legacyText}. The full-aperture ${study.size_mm[2]} mm study measures ${study.populated_pcb_clearance_mm.toFixed(3)} mm to the populated STEP. Panel and FPC selection are open.`;
          element.hidden=false;
        }).catch(error=>console.warn(error));
      }
    }
    return fetchJSON('placement.json');
  })().then(async m=>{
    const routes=m.local_routes || [];
    $('#route-count').textContent=`${routes.length} local connections · ${m.routed_tracks || 0} copper segments`;
    $('#route-list').replaceChildren(...routes.map(route=>{
      const item=document.createElement('li');
      item.textContent=route;
      return item;
    }));
    metadata=m;
    const model=(await loadBoard(Boolean(m.fixture))).scene;const size=orientBoard(model);
    $('#pcb-size').textContent=fmt(size);$('#coverage').textContent=m.library_model_available_count+' model candidates / '+m.component_count+' footprints · '+m.dnp_count+' DNP';
    $('#missing').textContent='Missing footprints: '+(m.missing_footprints.join(', ')||'none')+'. Missing model candidates: '+(m.missing_populated_library_models.join(', ')||'none')+'.';
    inventory();boardLoaded=true;
    movementRows.push({id:'main-pcb',label:'Main PCB',delta:[0,0,-34],count:1});rebuildExplodeList();
  });

  async function loadBoard(compact){
    const loader=new GLTFLoader();
    if(compact && typeof DecompressionStream==='function'){
      try{
        const response=await fetch(raw+'atlas-web.glb.gz');
        if(!response.ok||!response.body)throw Error('Compressed PCB unavailable');
        const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
        const bytes=await new Response(stream).arrayBuffer();
        const result=await loader.parseAsync(bytes,raw);
        stage.dataset.boardAsset='optimized';
        return result;
      }catch(error){
        console.warn('Using the full KiCad board export',error);
      }
    }
    const result=await loader.loadAsync(raw+'atlas-m20.glb');
    stage.dataset.boardAsset='full';
    return result;
  }

  function orientBoard(obj){
    const sz=dimensions(obj);const a=[sz.x,sz.y,sz.z].map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v);
    const axes=[new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1)];
    const x=axes[a[1].i],y=axes[a[0].i],z=x.clone().cross(y);
    obj.applyMatrix4(new THREE.Matrix4().makeBasis(x,y,z).invert());obj.scale.multiplyScalar(1000);
    obj.rotateOnWorldAxis(new THREE.Vector3(1,0,0),Math.PI);obj.position.z-=.755;obj.updateMatrixWorld(true);board.add(obj);return dimensions(board);
  }

  const caseJob=loadCaseGeometry(1000).then(model=>{
    for(const obj of [...model.children]){
      const group=obj.userData.group;
      if(!caseMotion[group])throw Error('Unknown case group '+group);
      caseAssembly.add(obj);
      caseParts.push({obj,group,label:obj.userData.name||obj.name,home:obj.position.clone(),delta:v3(caseMotion[group])});
    }
    for(const group of Object.keys(caseMotion)){
      const parts=caseParts.filter(part=>part.group===group);
      const id='case-'+group;
      explodeRecords.push({id,label:group,delta:v3(caseMotion[group]),objects:parts.map(part=>({obj:part.obj,home:part.home}))});
      movementRows.push({id,label:group,delta:caseMotion[group],count:parts.length});
    }
    rebuildExplodeList();
    $('[data-mode=case]').disabled=false;
  });
  Promise.allSettled([fitJob,boardJob,modelJob,caseJob]).then(results=>{
    const openCase=location.hash==='#case' && caseParts.length>0;
    if(openCase)$('#case-open').value='48';
    const openCamera=location.hash==='#camera' && !document.querySelector('[data-mode=camera]').disabled;
    setMode(openCase?'case':openCamera?'camera':'assembly');
    $('#glb-download').href=raw+'atlas-m20.glb';
    status.textContent=boardLoaded?`${metadata.fixture?'Compact board':'Bench board'} · ${metadata.routed_tracks||0} copper segments · engineering draft`:'PCB export unavailable; original exterior only. Check CI artifacts.';
    if(!extLoaded)status.textContent='Exterior could not load. Select PCB only or download the files below.';
    if(boardLoaded)$('#pcb-fallback').hidden=true;else $('#pcb-fallback').hidden=false;
    const failed=results.filter(r=>r.status==='rejected');if(failed.length)console.warn(failed);
  });

  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();contextLost=true;if(frame!==null)cancelAnimationFrame(frame);surface.hidden=true;fallback('3D rendering paused. Use the static KiCad drawing or reload to try again.');
  });
}
start();
