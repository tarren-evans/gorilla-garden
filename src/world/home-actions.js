import * as T from 'three';

const ease=T.MathUtils.smoothstep,pi=Math.PI;
// Local camera, staging point and focus. Only the visible rig moves, so a
// save at any point restores the farmer on the floor next to the furniture.
const shots={
 bed:[[-.48,3.68,-4.3],[-3.49,1.55,-6.12],3.75],
 sofa:[[-.8,2.63,-5.66],[-2.9,1.66,-2.96],3.15],
 hearth:[[.26,2.79,-4.09],[-1.79,1.61,-6.6],2.65],
 kitchen:[[.21,3.42,-4.22],[2.93,1.83,-6.36],3.45]
};
export function homeActions(root,avatar){
 const camera=new T.PerspectiveCamera(51,1,.035,100);
 const stage=new T.Group();root.add(stage);stage.visible=false;
 const tray=new T.Group();stage.add(tray);
 const pan=new T.Mesh(new T.BoxGeometry(.94,.045,.57),new T.MeshLambertMaterial({color:0x42342e}));
 tray.add(pan);
 const biscuit=new T.CylinderGeometry(.087,.096,.048,10);
 const dough=new T.MeshLambertMaterial({color:0xe5ac63});
 for(const x of [-.28,0,.28]){
  const treat=new T.Mesh(biscuit,dough);treat.position.set(x,.064,0);tray.add(treat);
 }
 let id,elapsed,kid,hips,arms,eyes;
 function finish(){
  if(kid)stage.remove(kid);
  kid=null;stage.visible=false;id=null;
 }
 function start(action){
  if(id||!shots[action])return;
  id=action;elapsed=0;
  kid=avatar.clone(true);stage.add(kid);stage.visible=kid.visible=true;
  const rig=kid.getObjectByName('Walk Rig');
  rig.position.set(0,0,0);rig.rotation.set(0,0,0);
  hips=['Left Hip','Right Hip'].map(n=>rig.getObjectByName(n));
  arms=['Left Shoulder','Right Shoulder'].map(n=>rig.getObjectByName(n));
  eyes=[];
  rig.traverse(m=>{
   if(m.name==='Eye')eyes.push(m);
   if(id==='bed'&&['Sun hat','Hat crown','Boot'].includes(m.name))m.visible=false;
  });
  if(id==='bed'){
   const hair=rig.getObjectByName('Hair');
   const cap=hair.clone();cap.scale.set(1,.55,1.84);
   cap.position.set(0,.248,-.03);hair.parent.add(cap);
  }
  const [from,to]=shots[id];
  camera.position.fromArray(from).add(root.position);
  camera.lookAt(new T.Vector3(...to).add(root.position));
  tray.visible=id==='kitchen';
  update(0);
 }
 function update(dt){
  if(!id)return;
  elapsed+=Math.min(.1,dt);
  const t=elapsed,duration=shots[id][2];
  if(t>=duration)return finish();
  const pose=ease(t,0,.75)*(1-ease(t,duration-.72,duration));
  const breathe=Math.sin(4*t)*.014*pose;
  let arm=0,hip=0;
  kid.rotation.set(0,pi,0,'YXZ');
  if(id==='bed'){
   // Lower onto the quilt, pivot at the waist and close both eyes.
   const a=pose*pi/2;
   kid.rotation.set(-a,0,0,'YXZ');
   kid.position.set(-3.49,1.55+breathe-.67*Math.cos(a),-5.65+.67*Math.sin(a));
   hip=-1.45*(1-pose);
   arm=-.16*pose;
   for(const eye of eyes)eye.scale.y=1-.94*ease(pose,.6,1);
  }else if(id==='sofa'){
   kid.position.set(-2.9,.46+.19*pose+breathe,-3.52+.71*pose);
   hip=-pose*1.47;arm=-pose*.78;
   kid.rotation.x=-pose*.12;
  }else if(id==='hearth'){
   kid.position.set(-1.73,.46+breathe,-6.13);
   arm=-pose*(1.27+.11*Math.sin(t*7));
  }else{
   const reach=ease(t,0,.58)*(1-ease(t,2.75,3.39));
   const lift=ease(t,1.57,2.14)*(1-ease(t,2.36,2.98));
   kid.position.set(2.98,.46,-5.79-.15*reach);
   kid.rotation.x=.11*reach;
   arm=-reach*(1.47+.16*Math.sin(t*9)+.33*lift);
   tray.position.set(2.98,1.66+.43*lift,-6.99+.23*reach+.11*lift);
   dough.color.setHex(t<1.6?0xffde99:0xbb6627);
  }
  for(const [i,limb] of arms.entries()){
   limb.rotation.set(arm,0,(i?1:-1)*.09*pose);
   if(id==='kitchen')limb.rotation.y=(i?-1:1)*pose*.24;
  }
  for(const limb of hips)limb.rotation.set(hip,0,0);
 }
 function render(renderer,scene,aspect){
  camera.aspect=aspect;camera.fov=Math.max(51,Math.min(94,2*Math.atan(.54/aspect)*180/pi));
  camera.updateProjectionMatrix();
  const was=avatar.visible;avatar.visible=false;
  try{renderer.render(scene,camera);}finally{avatar.visible=was;}
 }
 return {start,finish,update,render,get active(){return !!id;}};
}
