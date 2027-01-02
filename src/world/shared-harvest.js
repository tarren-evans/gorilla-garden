import {contactShade} from './contact-shade.js';
import * as THREE from 'three';
const clamp=t=>Math.min(1,Math.max(0,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
export const PULL_SECONDS=5.4;

// Opposite sides of the crop, each gripping a separate long leaf.
export function createSharedHarvest(farmRoot,friend,gorilla,avatar){
 const stage=new THREE.Group();stage.name='Together';stage.position.copy(gorilla.bed.position);stage.position.y=.13;
 farmRoot.add(stage);
 const kid=avatar.clone(true);kid.visible=true;kid.rotation.set(0,0,0);
 const rig=kid.getObjectByName('Walk Rig');
 rig.position.set(0,0,0);
 const shoulders=['Left Shoulder','Right Shoulder'].map(n=>rig.getObjectByName(n));
 for(const n of ['Left Hip','Right Hip'])rig.getObjectByName(n).rotation.x=0;
 const ape=new THREE.Group();
 const body=gorilla.body.clone(true);ape.add(body);
 body.rotation.y=0;
 const arms=gorilla.arms.map(arm=>body.children[gorilla.body.children.indexOf(arm)]);
 body.getObjectByName('Golden Carrot').visible=false;
 const carrot=gorilla.carrot.clone(true);carrot.name='Shared root';
 const sparks=carrot.children.at(-1);
 const mound=new THREE.Mesh(new THREE.SphereGeometry(1,14,8),new THREE.MeshLambertMaterial({color:0x825232}));
 mound.scale.set(.73,.22,.62);
 stage.add(kid,ape,carrot,mound);
 const leftShadow=contactShade(stage,3.1,2.25,.003);
 const rightShadow=contactShade(stage,1.85,1.46,.003);
 const dirt=[];
 for(let i=0;i<14;i++){
  const m=new THREE.Mesh(new THREE.DodecahedronGeometry(.035+.014*(i%4)),mound.material);
  stage.add(m);dirt.push(m);
 }
 const camera=new THREE.PerspectiveCamera(41,1,.05,95);
 const grip=new THREE.Vector3();
 const apeGrip=new THREE.Object3D(),kidGrip=new THREE.Object3D();
 arms[1].add(apeGrip);shoulders[0].add(kidGrip);
 apeGrip.position.set(.17,-.56,.83);kidGrip.position.set(0,-.66,0);
 const leafGeometry=new THREE.CylinderGeometry(.048,.079,1,7);
 const up=new THREE.Vector3(0,1,0),basePoint=new THREE.Vector3(),direction=new THREE.Vector3();
 const handles=[apeGrip,kidGrip].map((hand,i)=>{
  const leaf=new THREE.Mesh(leafGeometry,new THREE.MeshLambertMaterial({color:i?0x7cc32c:0x579a20}));
  stage.add(leaf);
  return {leaf,hand};
 });
 function pullLeaves(height,release){
  basePoint.set(0,height,.04);
  for(const {hand,leaf} of handles){
   leaf.visible=release<1;
   if(!leaf.visible)continue;
   hand.getWorldPosition(grip);stage.worldToLocal(grip);
   grip.lerp(basePoint,release);
   direction.subVectors(grip,basePoint);
   leaf.scale.y=direction.length();
   leaf.position.lerpVectors(grip,basePoint,.5);
   leaf.quaternion.setFromUnitVectors(up,direction.normalize());
  }
 }
 let elapsed=0;
 function pose(t){
  const reach=ease(t/.66),pull=clamp((t-.66)/2.3);
  const effort=Math.sin(pull*Math.PI*3)**2;
  const release=clamp((t-2.96)/1.3),pop=ease(release*4),stand=ease((t-4.05)/.85);
  const cheer=Math.sin(Math.PI*clamp((t-3.22)/.82))**2;
  const height=.86+effort*.13+pull*.08;
  const arc=4*release*(1-release);
  const base=height-1.08;
  carrot.position.set(0,base+pop*.53+arc*2.45,0);
  carrot.scale.setScalar(1.42+.22*pop);
  carrot.rotation.set(0,t*.45,.09*Math.sin(pull*6*Math.PI)+release*2*Math.PI);
  sparks.visible=pop>0;sparks.rotation.z=t*3;
  dirt.forEach((d,i)=>{
   const a=i*2.4,u=release*2;
   d.visible=u>0&&u<1;
   d.position.set(Math.cos(a)*u*1.65,.12+u*(1-u)*(2+i%5),Math.sin(a)*u*1.1);
  });
  ape.rotation.order=kid.rotation.order='YXZ';
  // Keep both faces toward the camera. Pull outward, then cheer in place.
  ape.rotation.y=.85-.52*stand;kid.rotation.y=-.83+.52*stand;
  const lean=.11*reach-.21*effort;
  ape.rotation.x=lean*(1-pop);kid.rotation.x=lean*(1-pop);
  const a=ape.rotation.x,k=kid.rotation.x;
  const apeAngle=Math.atan2(.83,.56)-Math.acos(clamp((1.53*Math.cos(a)-height)/Math.hypot(.56,.83)))-a;
  const kidAngle=-Math.acos(clamp((1.34*Math.cos(k)-height)/.66))-k;
  arms[1].rotation.x=THREE.MathUtils.lerp(apeAngle,-1.45,pop);
  shoulders[0].rotation.x=THREE.MathUtils.lerp(kidAngle,-2.35,pop);
  arms[0].rotation.x=-.1-pop*(1.36+.25*Math.sin(t*9));
  shoulders[1].rotation.x=-.05-pop*(2.42+.26*Math.sin(t*9));
  body.position.y=0;
  const step=.29*(1-reach)+.14*effort+.22*pop;
  ape.position.set(-2.25-step,.27*cheer,-.57);
  kid.position.set(1.98+step,.38*cheer,-.28);
  leftShadow.position.set(ape.position.x,.003,ape.position.z);
  rightShadow.position.set(kid.position.x,.003,kid.position.z);
  pullLeaves(height+pop*.53+arc*2.45,ease(release*9));
 }
 stage.visible=false;
 return {
  stage,carrot,kid,ape,apeGrip,kidGrip,handles,
  get active(){return elapsed<PULL_SECONDS;},
  update(dt){elapsed=Math.min(PULL_SECONDS,elapsed+Math.min(.1,dt));pose(elapsed);},
  render(renderer,scene,player,aspect){
   const visible=player.visible,showBed=gorilla.bed.visible;
   const center=stage.getWorldPosition(new THREE.Vector3());
   const distance=8.5;
   camera.zoom=Math.min(1,aspect/1.36);
   camera.aspect=aspect;camera.updateProjectionMatrix();
   camera.position.copy(center).add(new THREE.Vector3(0,2.5,distance));
   camera.lookAt(center.x,center.y+1.84,center.z);
   stage.visible=true;gorilla.bed.visible=false;player.visible=false;friend.visible=false;
   try{renderer.render(scene,camera);}
   finally{stage.visible=false;gorilla.bed.visible=showBed;player.visible=visible;friend.visible=true;}
  }
 };
}
