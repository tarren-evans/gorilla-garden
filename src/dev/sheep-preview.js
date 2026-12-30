import * as THREE from 'three';
import {createSheepFarm} from '../world/sheep-farm.js';
const host=document.querySelector('#scene'),status=document.querySelector('#status');
const resident=document.querySelector('#resident'),activity=document.querySelector('#activity'),zoom=document.querySelector('#zoom'),fleece=document.querySelector('#fleece');
const scene=new THREE.Scene();scene.background=new THREE.Color(0xcde5bd);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));host.appendChild(renderer.domElement);
const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,150);
scene.add(new THREE.HemisphereLight(0xffffe6,0x748b63,2.5));const sun=new THREE.DirectionalLight(0xfff0d7,2.1);sun.position.set(-7,15,8);scene.add(sun);
const farm=createSheepFarm(scene);
farm.garden.group.position.set(0,0,0);
const sheep=[...farm.residents.values()];
for(const r of sheep){const option=document.createElement('option');option.value=r.site.id;option.textContent=r.site.name;resident.append(option);}
document.querySelector('#care').onclick=()=>{for(const r of sheep)if(resident.value==='all'||resident.value===r.site.id)farm.showCareHearts(r.site.id);};
let yaw=.65,pitch=.78,drag=null;
function resize(){const w=host.clientWidth,h=host.clientHeight;if(w&&h)renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(host);resize();
renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;yaw-=(e.clientX-drag.x)*.008;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-drag.y)*.006,.25,1.35);drag={x:e.clientX,y:e.clientY};});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(ev,()=>drag=null);
document.querySelector('#reset').onclick=()=>{yaw=.65;pitch=.78;zoom.value='1';resident.value='all';activity.value='mixed';fleece.value='0';};
const target=new THREE.Vector3();
let previous=0;
function frame(ms){const dt=previous?Math.min(.25,(ms-previous)/1000):0;previous=ms;
farm.updateSheepVisuals(dt,activity.value==='mixed'?null:activity.value);
for(const r of sheep){
 r.group.visible=resident.value==='all'||resident.value===r.site.id;
 farm.setFleece(r.site.id,Number(fleece.value));
}
const selected=sheep.find(d=>d.site.id===resident.value);
if(selected)target.copy(selected.group.position).add(new THREE.Vector3(0,.75,0));else target.set(0,0,0);
const half=(selected?2.1:14)/Number(zoom.value),aspect=host.clientWidth/Math.max(1,host.clientHeight);camera.left=-half*Math.max(1,aspect);camera.right=-camera.left;camera.top=half*Math.max(1,1/aspect);camera.bottom=-camera.top;camera.updateProjectionMatrix();
camera.position.set(target.x+30*Math.sin(yaw)*Math.cos(pitch),target.y+30*Math.sin(pitch),target.z+30*Math.cos(yaw)*Math.cos(pitch));camera.lookAt(target);renderer.render(scene,camera);requestAnimationFrame(frame);}
status.textContent='Drag to orbit. Choose a resident or activity to inspect the models. Full wool, shorn and regrowing states are inspectable. Watch staggered shelter naps, or select Rest to see all sheep sleeping. Care hearts and fleece states are visual tests only.';
requestAnimationFrame(frame);
