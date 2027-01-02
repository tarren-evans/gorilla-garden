import * as T from 'three';
import {homeX,homeZ,hill} from './homestead-layout.js';

const ease=T.MathUtils.smoothstep;
export function brambleToss(world,visitor){
 const camera=new T.PerspectiveCamera(52,1,.06,250);
 const start=new T.Vector3(),end=new T.Vector3(homeX,hill+.1,homeZ+2.5);
 const aim=new T.Vector3(),side=new T.Vector3(),forward=new T.Vector3();
 let kid,arms,hips,time,flight,peak,heading;
 function begin(){
  if(kid)return;
  const actor=visitor.root;
  heading=actor.rotation.y;
  forward.set(Math.sin(heading),0,Math.cos(heading));
  side.set(forward.z,0,-forward.x);
  start.copy(actor.position).addScaledVector(forward,1);
  kid=world.avatar.clone(true);kid.visible=true;world.actorRoot.add(kid);
  const rig=kid.getObjectByName('Walk Rig');
  rig.position.set(0,0,0);rig.rotation.set(0,0,0);
  arms=['Left Shoulder','Right Shoulder'].map(n=>rig.getObjectByName(n));
  hips=['Left Hip','Right Hip'].map(n=>rig.getObjectByName(n));
  time=0;
  const distance=start.distanceTo(end);
  flight=1.65+distance*.008;
  peak=9+distance*.12;
  // Only the visual double leaves the ground. Saves always hold a walkable position.
  world.player.position.copy(end);update(0);
 }
 function update(dt){
  if(!kid)return;
  time+=Math.min(dt,.1);
  const lift=ease(time,.18,.72),wind=ease(time,0,.2)*(1-lift);
  const t=T.MathUtils.clamp((time-.72)/flight,0,1);
  const arc=4*t*(1-t),land=ease(time,.72+flight,1.15+flight);
  visitor.throwPose(lift,wind,ease(time,.76,1.24));
  kid.position.copy(start).lerp(end,t);
  kid.position.y+=lift*(1-t)*1.63+arc*peak;
  const up=lift*(1-land);
  kid.rotation.set(-.18*up,heading+Math.atan2(Math.sin(-heading),Math.cos(-heading))*ease(t,0,.7),.12*Math.sin(t*6.28)*up,'YXZ');
  arms.forEach((arm,i)=>{
   arm.rotation.set(0,0,(i?1:-1)*up*(1.83+.22*Math.sin(t*13)));
   hips[i].rotation.x=(i?1:-1)*up*(.31+.2*Math.sin(t*14));
  });
  kid.scale.y=1-.12*wind-.16*Math.sin(land*Math.PI);
  const wide=ease(t,0,.26)*(1-ease(t,.67,1));
  const turn=ease(t,0,.55);
  aim.copy(kid.position);aim.y+=1.24;
  aim.addScaledVector(forward,-.45*(1-turn));
  const yaw=Math.atan2(side.x+.35*forward.x,side.z+.35*forward.z);
  const angle=yaw*(1-turn);
  camera.position.copy(aim);
  camera.position.x+=Math.sin(angle)*(5.6+wide*6);
  camera.position.z+=Math.cos(angle)*(5.6+wide*6);
  camera.position.y+=1.4+wide*7+1.2*(1-lift);
  camera.lookAt(aim);
  if(land>=1)finish();
 }
 function finish(){
  if(!kid)return;
  kid.removeFromParent();kid=null;visitor.throwPose(0,0,1);
 }
 function render(renderer,scene,sky,aspect){
  camera.aspect=aspect;camera.updateProjectionMatrix();
  sky.setCloudVisibility(true);sky.follow(camera);
  const visible=world.player.visible;world.player.visible=false;
  try{renderer.render(scene,camera);}finally{world.player.visible=visible;}
 }
 return {begin,update,render,finish,get active(){return !!kid;}};
}
