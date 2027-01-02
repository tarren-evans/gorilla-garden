import * as T from 'three';

const ease=T.MathUtils.smoothstep,pi=Math.PI;
// Local camera, staging point and focus. Only the visible rig moves, so a
// save at any point restores the farmer on the floor next to the furniture.
const shots={
 bed:[[-.48,3.68,-4.3],[-3.49,1.55,-6.12],3.75],
 sofa:[[-.8,2.63,-5.66],[-2.9,1.66,-2.96],3.15],
 hearth:[[.26,2.79,-4.09],[-1.79,1.61,-6.6],2.65],
 kitchen:[[3.4,3.5,-5.25],[2.45,1.35,-6.35],6.85]
};
export function homeActions(root,avatar){
 const camera=new T.PerspectiveCamera(51,1,.035,100);
 const stage=new T.Group();root.add(stage);stage.visible=false;
 const tray=new T.Group();tray.name='Baking tray';stage.add(tray);
 const raw=new T.Color(0xffde99),baked=new T.Color(0xc67530);
 const down=new T.Vector3(0,-1,0),reachTarget=new T.Vector3(),gripPoint=new T.Vector3();
 const aim=new T.Quaternion();
 let ready;
 const pan=new T.Mesh(new T.BoxGeometry(.78,.045,.5),new T.MeshLambertMaterial({color:0x42342e}));
 tray.add(pan);
 const biscuit=new T.CylinderGeometry(.087,.096,.048,10);
 const dough=new T.MeshLambertMaterial({color:0xe5ac63});
 for(const x of [-.245,0,.245]){
  const treat=new T.Mesh(biscuit,dough);treat.position.set(x,.064,0);tray.add(treat);
 }
 let id,elapsed,kid,hips,arms,eyes,sleep;
 // The next day is already saved. Keep the current sky until the quilt
 // animation fades out, even if rendering stalls or the scene is closed.
 function morning(){
  if(!sleep?.reset)return;
  sleep.reset();
  sleep.reset=null;
 }
 function finish(){
  if(id==='kitchen'){
   root.userData.house.setOven();
   ready=null;tray.visible=false;dough.emissive.setHex(0);
  }
  if(sleep){
   morning();
   sleep.shade.remove();
   sleep=null;
  }
  if(kid)stage.remove(kid);
  kid=null;stage.visible=false;id=null;
 }
 function start(action,transition){
  if(id||!shots[action])return;
  id=action;elapsed=0;
  if(id==='bed')sleep=transition;
  if(id==='kitchen')ready=transition?.ready;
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
   if(sleep){
    const fade=ease(t,1.2,2.35)*(1-ease(t,2.7,3.65));
    sleep.shade.style.opacity=String(fade);
    if(t>=2.5)morning();
    if(t>=3.35&&sleep.greet){sleep.greet();sleep.greet=null;}
   }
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
   // Load and unload along the same path. The rack can only slide
   // through the doorway after the door has folded fully down.
   const phase=Math.min(t,duration-t);
   const open=ease(phase,.1,.77)*(1-ease(phase,2.48,3.02));
   const rack=ease(phase,.78,1.18)*(1-ease(phase,2.02,2.45));
   const heat=ease(phase,2.94,3.28);
   const brown=ease(t,3.02,3.84);
   const carry=ease(phase,1.04,1.98);
   const out=ease(phase,1.08,1.5);
   const lower=ease(phase,1.53,1.98);
   const lift=.14*Math.sin(pi*carry);
   root.userData.house.setOven(open,rack,heat);
   tray.position.set(1.79+1.01*ease(phase,1.35,1.97),
    1.63+lift-.663*lower,phase>=1.98?-7.12+.91*rack:-7.02+.81*out);
   dough.color.copy(raw).lerp(baked,brown);
   dough.emissive.setRGB(.48*heat,.14*heat,.016*heat);
   for(const treat of tray.children)if(treat!==pan)treat.scale.y=1+.48*brown;
   const bend=ease(phase,1.35,1.97)*(1-ease(phase,2.55,3.16));
   const closeup=ease(phase,2,2.99);
   camera.position.set(3.4-.05*closeup,3.5-2.02*closeup,-5.25+.55*closeup).add(root.position);
   camera.lookAt(2.45+root.position.x+.28*closeup,1.35+root.position.y-.28*closeup,-6.35+root.position.z-.46*closeup);
   kid.position.set(1.5+.18*bend,.46-.12*bend,-5.96+.22*bend);
   kid.rotation.y=pi-.53*ease(phase,.05,.69)+.51*ease(phase,.87,1.1)-.93*ease(phase,1.39,1.92);
   kid.rotation.x=.12+.44*bend;
   hip=-1.32*bend;
   const grip=ease(phase,.03,.18)*(1-ease(phase,2.99,3.24));
   const gripTray=ease(phase,.72,1.03)*(1-ease(phase,1.96,2.16));
   const gripRack=ease(phase,1.95,2.12)*(1-ease(phase,2.38,2.56));
   for(const limb of arms){
    limb.rotation.set(0,0,0);
    const side=Math.sign(limb.position.x);
    reachTarget.set(2.8-side*.29,.64+.66*Math.cos(open*pi/2)-.087*Math.sin(open*pi/2),
      -6.595+.66*Math.sin(open*pi/2)+.087*Math.cos(open*pi/2));
    reachTarget.lerp(tray.position,gripTray);
    reachTarget.x-=side*.35*gripTray;
    reachTarget.y+=.02*gripTray;
    reachTarget.z+=.19*gripTray;
    reachTarget.lerp(gripPoint.set(2.8-side*.31,.96,-6.755+.91*rack),gripRack);
    reachTarget.sub(kid.position).applyQuaternion(aim.copy(kid.quaternion).invert()).sub(limb.position);
    aim.setFromUnitVectors(down,reachTarget.normalize());
    limb.quaternion.slerp(aim,grip);
   }
   for(const limb of hips)limb.rotation.x=hip;
   if(t>=5.1&&ready){ready();ready=null;}
   return;
  }
  for(const [i,limb] of arms.entries()){
   limb.rotation.set(arm,0,(i?1:-1)*.09*pose);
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
