import {closeGable} from './carpentry.js';
import * as THREE from 'three';
import { getGardenMaterial } from './materials.js';
import { countrysideHeight } from './countryside-layout.js';
import { ruralSites } from './countryside-rural-layout.js';
export function createCountrysideRural(parent) {
 const group=new THREE.Group(); group.name='Decorative rural properties';
 const batches=new Map(), dummy=new THREE.Object3D();
 const box=new THREE.BoxGeometry(1,1,1), round=new THREE.CylinderGeometry(1,1,1,10), crown=new THREE.IcosahedronGeometry(1,0);
 function add(geo,color,x,z,w,h,d,offset=0,rotation=0,base=countrysideHeight(x,z),tilt=0) {
  const key=geo.uuid+color; if(!batches.has(key)) batches.set(key,{geo,color,matrices:[]});
  dummy.position.set(x,base+offset+h/2,z); dummy.scale.set(w,h,d); dummy.rotation.set(0,rotation,tilt); dummy.updateMatrix(); batches.get(key).matrices.push(dummy.matrix.clone());
 }
 function patch(x,z,w,d,color) {
  const geo=new THREE.PlaneGeometry(w,d,Math.ceil(w),Math.ceil(d)); geo.rotateX(-Math.PI/2); geo.translate(x,0,z);
  const pos=geo.attributes.position; for(let i=0;i<pos.count;i++) pos.setY(i,countrysideHeight(pos.getX(i),pos.getZ(i))+.12);
  geo.computeVertexNormals(); group.add(new THREE.Mesh(geo,getGardenMaterial(color,'soil')));
 }
 for(const s of ruralSites) {
  const {x,z}=s;
  patch(x,z+8,30,14,0x94734c);
  for(let i=0;i<9;i++) {
   const px=x-12+i*3;
   if(s.kind==='orchard') for(let j=0;j<3;j++) {const pz=z+3+j*5; add(round,0x805337,px,pz,.18,1.8,.18); add(crown,0x679a43,px,pz,1.2,1.2,1.2,1.3);}
   else patch(px,z+8,1.8,12,i%2?0xb8a34c:0x789b43);
  }
  const bx=x-6,bz=z-8, y=countrysideHeight(bx,bz);
  add(box,0x9c7957,bx,bz,8,2,6,-2,0,y);
  add(box,s.kind==='house'?0xe4c79a:0xb6503e,bx,bz,8,4,6,0,0,y);
  const attic=new THREE.Group();attic.position.set(bx,y,bz);group.add(attic);
  closeGable(attic,7.98,5.97,3.95,4.01,5.78);
  // Two sloped roof panels share box geometry.
  for(const sign of [-1,1]) add(box,0x70463c,bx+sign*2,bz,4.7,.28,6.6,4.76,0,y,-sign*.42);
  add(box,0x654638,bx,bz+3.04,2.3,2.7,.12,0,0,y);
  add(box,0x91c5d4,bx+2.5,bz+3.08,1.1,1.1,.12,1.8,0,y);
  const sx=x+6,sz=z-8; add(round,0xc4b7a1,sx,sz,1.6,5,1.6,-.5); add(crown,0x8d918e,sx,sz,1.65,1,1.65,4.2);
  for(const side of [-1,1]) for(let i=0;i<8;i++) {const px=x-14+i*4,pz=z+8+side*8; add(box,0x9b754e,px,pz,.22,1.1,.22); if(i<7) add(box,0x9b754e,px+2,pz,4,.16,.16,.65);}
 }
 for(const {geo,color,matrices} of batches.values()) {const m=new THREE.InstancedMesh(geo,getGardenMaterial(color,geo===round?'bark':geo===crown?'canopy':'wood'),matrices.length); matrices.forEach((v,i)=>m.setMatrixAt(i,v)); m.instanceMatrix.needsUpdate=true; m.computeBoundingSphere(); group.add(m);}
 parent.add(group); return group;
}
