import {THREE,OrbitControls,GLTFLoader,RoomEnvironment} from './vendor/three-runtime.js';
const $=s=>document.querySelector(s), raw=new URL('./assets/engineering/m20/',import.meta.url).href;
const stage=$('#stage'), surface=$('#surface'), status=$('#status');
function fallback(message) {
  status.textContent=message;
  $('#pcb-fallback').hidden=false;
  document.querySelectorAll('.toolbar button').forEach(button=>{button.disabled=true;});
}
function start() {
const scene=new THREE.Scene();let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){fallback('WebGL unavailable. Open the static KiCad drawing or download the PCB GLB.');return}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;surface.append(renderer.domElement);
const env=new RoomEnvironment(), pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(env,.08).texture;env.dispose();pmrem.dispose();
scene.add(new THREE.HemisphereLight(0xffffff,0x6e736f,1.2));
const light=new THREE.DirectionalLight(0xffffff,2.1);light.position.set(60,110,140);scene.add(light);
const camera=new THREE.PerspectiveCamera(40,1,.1,1500);camera.position.set(135,85,230);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=22;controls.maxDistance=650;
const loader=new GLTFLoader();
const dimensions=o=>new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
const center=o=>new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
const fmt=v=>[v.x,v.y,v.z].map(x=>x.toFixed(2)).join(' × ')+' mm';
const exterior=new THREE.Group(),board=new THREE.Group(),res=new THREE.Group();scene.add(exterior,board,res);let extLoaded=false,boardLoaded=false,meta=null,mode='assembly',fit=null;
const fitParts=new THREE.Group(); scene.add(fitParts); fitParts.visible=false;
const shellMats=[];
const wire=(w,h,d,col)=>new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w,h,d)),new THREE.LineBasicMaterial({color:col,transparent:true,opacity:.65,depthTest:false}));
const envelope=wire(62,104,15.5,0xe17f35);scene.add(envelope);
const battery=wire(43,38,5,0x377b9b);battery.position.set(0,-6,-3.5);res.add(battery);
const lcd=wire(39,31.5,3,0x377b9b);lcd.position.set(0,24,4);res.add(lcd);res.visible=false;
function addFitPart(item,size,color) {
 const part = new THREE.Mesh(new THREE.BoxGeometry(...size),new THREE.MeshStandardMaterial({
   color,transparent:true,opacity:.56,roughness:.58,depthWrite:false
 }));
 part.position.set(...item.at);
 fitParts.add(part);
}
const extGoal=new THREE.Vector3(),pcbGoal=new THREE.Vector3(0,-11,-1.5);
function recenter(g){g.updateMatrixWorld(true);const c=center(g);for(const ch of g.children)ch.position.sub(c);g.updateMatrixWorld(true)}
function setMode(next){if(next==='fit'&&!fit)return;mode=next;document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
exterior.visible=mode!=='pcb'&&mode!=='fit'&&extLoaded;
fitParts.visible=mode==='fit';
if(mode==='fit')res.visible=false;
$('#fit-summary').hidden=mode!=='fit';
board.visible=mode!=='exterior'&&boardLoaded;
const ghost=mode==='assembly';for(const {mat,opacity,transparent,depthWrite} of shellMats){mat.transparent=ghost||transparent;mat.opacity=ghost?.15:opacity;mat.depthWrite=ghost?false:depthWrite;mat.needsUpdate=true}
extGoal.set(mode==='explode'?-37:0,0,mode==='explode'?29:0);pcbGoal.set(mode==='explode'?37:0,mode==='pcb'?0:-11,mode==='explode'?-24:-1.5);
if(mode==='fit')pcbGoal.set(...fit.pcb.at);
if(mode==='pcb'){controls.target.set(0,0,0);camera.position.set(62,47,105)}else{controls.target.set(0,0,0);camera.position.set(135,85,230)}controls.update();}
function orientBoard(obj){const sz=dimensions(obj);const a=[sz.x,sz.y,sz.z].map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v);
// glTF uses metres. KiCad exports the PCB in that standard unit.
const unit=1000;
const axes=[new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1)];
const x=axes[a[1].i],y=axes[a[0].i],z=x.clone().cross(y);const matrix=new THREE.Matrix4().makeBasis(x,y,z).invert();obj.applyMatrix4(matrix);obj.scale.multiplyScalar(unit);
// The KiCad component side faces the negative model normal after axis mapping.
obj.rotateOnWorldAxis(new THREE.Vector3(1,0,0),Math.PI);
// KiCad export origin is already at the board centre in XY. Its
// laminate starts at physical Z=0 and is 1.51 mm thick.
obj.position.z-=.755;
obj.updateMatrixWorld(true);board.add(obj);return dimensions(board)}
async function fetchJSON(path){const r=await fetch(raw+path);if(!r.ok)throw Error('Generated assets not published');return r.json()}
function inventory(filter=''){const q=filter.toLowerCase();$('#inventory').replaceChildren();for(const p of meta?.footprints||[]){if(![p.ref,p.value,p.footprint].join(' ').toLowerCase().includes(q))continue;const row=document.createElement('div');row.className='item';const a=document.createElement('b'),b=document.createElement('span'),c=document.createElement('small'),d=document.createElement('span');a.textContent=p.ref;b.textContent=p.value;c.textContent=p.footprint;d.textContent=p.dnp?'DNP':p.library_model_available?'Library':'No model';row.append(a,b,c,d);$('#inventory').append(row)}}
$('#search').addEventListener('input',e=>inventory(e.target.value));
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{let r=mode==='pcb'?130:240;const v={angle:[.65,.4,1],front:[0,0,1],back:[0,0,-1],side:[1,0,.01]}[b.dataset.view];camera.position.copy(new THREE.Vector3(...v).normalize().multiplyScalar(r));controls.target.set(0,0,0);controls.update()});
$('#frame').onclick=()=>{$('#frame').setAttribute('aria-pressed',String(envelope.visible=!envelope.visible))};
$('#reserves').onclick=()=>{$('#reserves').setAttribute('aria-pressed',String(res.visible=!res.visible))};
const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()};new ResizeObserver(resize).observe(stage);resize();
renderer.setAnimationLoop(()=>{exterior.position.lerp(extGoal,.12);board.position.lerp(pcbGoal,.12);controls.update();renderer.render(scene,camera)});
const fitReady=Promise.all([
 fetchJSON('../m21/assembly.json'),fetchJSON('../m21/clearance.json')
]).then(([definition,clearances])=>{
 fit=definition;
 addFitPart(fit.battery,fit.battery.size_max,0x798398);
 addFitPart(fit.display,fit.display.size,0x546e8d);
 addFitPart(fit.harness_reserve,fit.harness_reserve.size,0xbd8431);
 const bounds=wire(...fit.battery.reserve,0x934c16);
 bounds.position.set(...fit.battery.at);
 fitParts.add(bounds);
 const gap=clearances.separation_mm.pcb_to_battery_reserve;
 $('#fit-summary').textContent=`LP503035 max-pack envelope · 1.51 mm substrate · ${gap.toFixed(2)} mm battery reserve to PCB. Bench headers, camera and exact harness still require review.`;
 $('[data-mode=fit]').disabled=false;
});
const jobs=[fitReady,loader.loadAsync('./assets/models/atlas.glb').then(g=>{const model=g.scene;exterior.add(model);const s=dimensions(exterior);model.scale.multiplyScalar(104/s.y);model.updateMatrixWorld(true);recenter(exterior);$('#ext-size').textContent=fmt(dimensions(exterior));model.traverse(n=>{if(!n.isMesh||!n.material)return;n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone();for(const m of Array.isArray(n.material)?n.material:[n.material])shellMats.push({mat:m,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite})});extLoaded=true}),fetchJSON('placement.json').then(async m=>{meta=m;const model=(await loader.loadAsync(raw+'atlas-m20.glb')).scene;const size=orientBoard(model);$('#pcb-size').textContent=fmt(size);$('#coverage').textContent=m.library_model_available_count+' model candidates / '+m.component_count+' footprints · '+m.dnp_count+' DNP';$('#missing').textContent='Missing footprints: '+(m.missing_footprints.join(', ')||'none')+'. Missing model candidates: '+(m.missing_populated_library_models.join(', ')||'none')+'.';inventory();boardLoaded=true})];
Promise.allSettled(jobs).then(results=>{setMode('assembly');status.textContent=boardLoaded?`Actual KiCad placement · ${meta.routed_tracks||0} local routes · draft`:'PCB export unavailable; original exterior only. Check CI artifacts.';if(boardLoaded)document.querySelector('#pcb-fallback').hidden=true;else document.querySelector('#pcb-fallback').hidden=false;if(results.some(x=>x.status==='rejected'))console.warn(results)});

renderer.domElement.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  renderer.setAnimationLoop(null);
  surface.hidden=true;
  fallback('3D rendering paused. Use the static KiCad drawing or reload to try again.');
});
}
start();
