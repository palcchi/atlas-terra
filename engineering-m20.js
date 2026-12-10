import {THREE,OrbitControls,GLTFLoader,RoomEnvironment} from './vendor/three-runtime.js';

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
  const camera=new THREE.PerspectiveCamera(40,1,.1,1500);camera.position.set(155,96,250);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.minDistance=24;controls.maxDistance=700;

  const exterior=new THREE.Group(),board=new THREE.Group(),fitParts=new THREE.Group();
  scene.add(exterior,board,fitParts);
  const bodyFrame=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(...SOURCE_BODY)),new THREE.LineBasicMaterial({color:0x5c665f,transparent:true,opacity:.5}));
  const packageFrame=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(...PACKAGE_TARGET)),new THREE.LineBasicMaterial({color:0xd8793a,transparent:true,opacity:.38}));
  const legacyFrame=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(...OLD_TARGET)),new THREE.LineBasicMaterial({color:0xd8793a,transparent:true,opacity:.6}));
  scene.add(bodyFrame,packageFrame,legacyFrame);packageFrame.visible=false;legacyFrame.visible=false;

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
        objects.push({obj,home:obj.position.clone()});
      }
      if(objects.length){
        explodeRecords.push({id:def.id,label:def.label,delta:v3(def.delta).divideScalar(scaleFactor),objects});
        movementRows.push({id:def.id,label:def.label,delta:def.delta,count:objects.length});
      }
    }
    rebuildExplodeList();
  }

  let hinge, cameraSweep, displayStudy, stepFitReport;
  function updateDisplayFit(){
    requestRender();
    const show=mode==='fit' && displayStudy;
    const selection=$('#display-fit').value;
    if(displayStudy)displayStudy.visible=Boolean(show&&selection==='full');
    const provisional=fitRecords.find(item=>item.id==='display-envelope');
    if (show && provisional) provisional.obj.visible=selection==='legacy';
    if (!show) return;
    const result=selection==='legacy'
      ? stepFitReport?.rigid_clearance_mm.populated_pcb_to_lcd_envelope
      : stepFitReport?.thin_display_envelope_study.populated_pcb_clearance_mm;
    $('#display-fit-result').textContent=result===undefined
      ? 'Waiting for the populated STEP clearance report.'
      : result===0?'Touches the populated PCB.':`${result.toFixed(3)} mm nominal gap to the populated PCB.`;
  }
  $('#display-fit').onchange=updateDisplayFit;
  function setCameraAngle(degrees){
    if (!hinge || !cameraSweep) return;
    requestRender();
    hinge.quaternion.setFromAxisAngle(v3([1,0,0]),THREE.MathUtils.degToRad(degrees));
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
    updateGuide();
    if (next!=='camera')setCameraAngle(0);
    $('#camera-panel').hidden=next!=='camera';
    if (next==='camera')setCameraAngle(0);
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    const exteriorMode=['assembly','explode','exterior','camera'].includes(mode);
    exterior.visible=exteriorMode&&extLoaded;
    board.visible=!['exterior','camera'].includes(mode)&&boardLoaded;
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
      if(mode==='explode'){
        camera.position.set(275,108,145).multiplyScalar(Math.max(1,1.35/camera.aspect));
        controls.maxDistance=1400;
      }
      controls.update();
    }
  }

  function setExplodeProgress(f){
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

  Promise.allSettled([fitJob,boardJob,modelJob]).then(results=>{
    setMode('assembly');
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
