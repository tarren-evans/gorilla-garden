import * as THREE from 'three';
import {duckFarmLayout,duckRoute} from '../world/duck-layout.js';
import {createDuckModel} from '../world/duck-visuals.js';
const layout=duckFarmLayout(),host=document.querySelector('#scene'),status=document.querySelector('#status');
const resident=document.querySelector('#resident'),activity=document.querySelector('#activity'),zoom=document.querySelector('#zoom');
const scene=new THREE.Scene();scene.background=new THREE.Color(0xcde5bd);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));host.appendChild(renderer.domElement);
const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,150);
scene.add(new THREE.HemisphereLight(0xffffe6,0x748b63,2.5));const sun=new THREE.DirectionalLight(0xfff0d7,2.1);sun.position.set(-7,15,8);scene.add(sun);
function box(x,y,z,w,h,d,color){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.86}));o.position.set(x,y,z);scene.add(o);return o;}
box(0,-.11,0,24,.2,24,0x8db95e);
const outline=new THREE.Shape(),p=layout.pond;const vertices=[[-4.7,-3.6],[4.7,-3.6],[4.7,-2.3],[5.7,-2.3],[5.7,2.3],[4.7,2.3],[4.7,3.6],[-4.7,3.6],[-4.7,2.3],[-5.7,2.3],[-5.7,-2.3],[-4.7,-2.3]];
vertices.forEach(([x,z],i)=>i?outline.lineTo(x,-z):outline.moveTo(x,-z));outline.closePath();
const surface=new THREE.Mesh(new THREE.ShapeGeometry(outline),new THREE.MeshStandardMaterial({color:0x59b2c1,roughness:.5,metalness:.04}));surface.rotation.x=-Math.PI/2;surface.position.set(p.x,.035,p.z);scene.add(surface);
const shore=new THREE.Mesh(surface.geometry,new THREE.MeshStandardMaterial({color:0xb6a073,roughness:1}));shore.rotation.x=-Math.PI/2;shore.position.set(p.x,.012,p.z);shore.scale.set(1.07,1.1,1);scene.add(shore);
const reedMat=new THREE.MeshStandardMaterial({color:0x708a3d}),tipMat=new THREE.MeshStandardMaterial({color:0x855935});
for(const [x,z] of [[-5.7,-7.1],[-5.7,-2.4],[4.8,-7.2],[4.8,-2.5],[-3.6,-8.8],[2.5,-8.8]])for(let i=0;i<4;i++){
 const h=.45+i*.11,xx=x+(i-1.5)*.13,zz=z+Math.sin(i*2)*.16;
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.018,.026,h,5),reedMat);stem.position.set(xx,h/2,zz);stem.rotation.z=(i-1.5)*.055;scene.add(stem);
 const tip=new THREE.Mesh(new THREE.CapsuleGeometry(.046,.14,3,6),tipMat);tip.position.set(xx-(i-1.5)*.055*h/2,h,zz);scene.add(tip);
}
// Low footprint placeholders only; the shelter, shop and care stations are constructed next.
for(const s of layout.structures)box(s.x,.05,s.z,s.width,.1,s.depth,0xb3a17c);
const ducks=layout.residents.map((r,i)=>{const m=createDuckModel(r.id);scene.add(m.root);const option=document.createElement('option');option.value=r.id;option.textContent=r.name;resident.append(option);return {r,i,m};});
let yaw=.65,pitch=.78,drag=null;
function resize(){const w=host.clientWidth,h=host.clientHeight;if(w&&h)renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(host);resize();
renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;yaw-=(e.clientX-drag.x)*.008;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-drag.y)*.006,.25,1.35);drag={x:e.clientX,y:e.clientY};});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(ev,()=>drag=null);
document.querySelector('#reset').onclick=()=>{yaw=.65;pitch=.78;zoom.value='1';resident.value='all';activity.value='mixed';};
const target=new THREE.Vector3();
function frame(ms){const t=ms/1000;
for(const {r,i,m} of ducks){const mode=activity.value,swimming=mode==='swim'||mode==='dabble'||(mode==='mixed'&&i%2===0);
 const route=duckRoute(r,i,mode==='idle'?0:t,swimming);m.root.position.set(route.x,swimming?.055:0,route.z);m.root.rotation.y=route.yaw;m.setPose(mode==='idle'?'idle':mode==='dabble'?'dabble':route.pose,t+i*.5);
 m.root.visible=resident.value==='all'||resident.value===r.id;}
const selected=ducks.find(d=>d.r.id===resident.value);
if(selected)target.copy(selected.m.root.position).add(new THREE.Vector3(0,.65,0));else target.set(0,0,0);
const half=(selected?1.7:14)/Number(zoom.value),aspect=host.clientWidth/Math.max(1,host.clientHeight);camera.left=-half*Math.max(1,aspect);camera.right=-camera.left;camera.top=half*Math.max(1,1/aspect);camera.bottom=-camera.top;camera.updateProjectionMatrix();
camera.position.set(target.x+30*Math.sin(yaw)*Math.cos(pitch),target.y+30*Math.sin(pitch),target.z+30*Math.cos(yaw)*Math.cos(pitch));camera.lookAt(target);renderer.render(scene,camera);requestAnimationFrame(frame);}
status.textContent='Drag to orbit. Choose a resident or activity to inspect the models. Building footprints are staged; care and Adventure integration come next.';
requestAnimationFrame(frame);
