import {fitCollar} from './collars.js';
import * as THREE from 'three';
import {getDairyResident,DAIRY_RESIDENTS} from '../data/dairy-residents.js';
import {getGardenMaterial} from './materials.js';

export const DAIRY_POSES=['idle','walk','graze','rest'];
const oval=new THREE.SphereGeometry(1,16,12);
const hoof=0x433739,pink=0xf3a5a0;
function group(parent,x,y,z){
 const node=new THREE.Group();node.position.set(x,y,z);parent.add(node);return node;
}
function part(parent,color,x,y,z,w,h,d){
 const mesh=new THREE.Mesh(oval,getGardenMaterial(color,w>.15&&h>.12?'coat':null));
 mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
export function createDairyModel(id){
 const resident=getDairyResident(id),index=DAIRY_RESIDENTS.indexOf(resident);
 const {coat,accent,size}=resident.appearance;
 const root=new THREE.Group(),body=group(root,0,.81,0),neck=group(body,0,.04,.43);
 fitCollar(neck,resident,.13,.118,.32,.323,.37);
 root.scale.setScalar(size);
 part(body,coat,0,0,0,.46,.43,.72);
 // Follow the flank curvature so the markings sit flush on each coat.
 const patch=new THREE.SphereGeometry(1,12,10);
 for(const side of [-1,1]){
  for(let j=0;j<1+(index%3);j++){
   const shape=patch.clone(),p=shape.attributes.position;
   for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i),z=(j-index%3/2)*.55+.22*u;
    const y=.12*Math.sin(index+j)+.36*v;
    p.setXYZ(i,side*.464*Math.sqrt(Math.max(0,1-y*y-z*z)),.433*y,.723*z);
   }
   shape.computeVertexNormals();
   body.add(new THREE.Mesh(shape,getGardenMaterial(accent,"coat")));
  }
 }
 patch.dispose();
 part(neck,coat,0,.19,.14,.32,.38,.31);
 part(neck,coat,0,.33,.37,.35,.37,.32);
 part(neck,accent,0,.52,.59,.105+.015*index,.16,.08);
 part(neck,pink,0,.19,.62,.29,.16,.165);
 for(const side of [-1,1]){
  part(neck,accent,side*.355,.49,.32,.19,.092,.105).rotation.z=side*.3;
  part(neck,0xffebbf,side*.21,.64,.32,.056,.136,.055).rotation.z=-side*.38;
  part(neck,0x261f28,side*.184,.395,.611,.049,.066,.036);
  part(neck,0xffffff,side*.177,.417,.64,.015,.018,.012);
  part(neck,0x814c4e,side*.115,.21,.773,.043,.027,.018);
 }
 const tail=group(body,0,.14,-.65);
 part(tail,coat,0,-.24,-.07,.034,.27,.035);
 part(tail,accent,0,-.51,-.07,.068,.12,.064);
 const legs=[];
 for(const x of [-1,1])for(const z of [-1,1]){
  const leg=group(body,x*.245,-.19,z*.39);
  part(leg,coat,0,-.24,0,.115,.313,.124);
  part(leg,hoof,0,-.54,.012,.125,.082,.139);
  legs.push({leg,phase:x*z});
 }
 function setPose(pose,time,settle=1){
  const rest=pose==='rest'?settle:0,walk=pose==='walk'?Math.sin(time*7):0;
  body.position.y=.81-.38*rest+.009*Math.sin(time*2);
  for(const {leg,phase} of legs)leg.rotation.x=phase*.23*walk-rest*1.39;
  neck.rotation.x=pose==='graze'?1.45+.06*Math.sin(time*4):.36*rest+.04*Math.sin(time*2);
  tail.rotation.z=.32*Math.sin(time*2.6)*(1-rest);
  tail.rotation.x=rest*.8;
 }
 return {root,resident,setPose};
}
