import {insideHouse,elevation} from './homestead-layout.js';
import {brambleToss} from './bramble-toss.js';
import {damagedBeds} from './dug-beds.js';
import {emberWatch} from '../gameplay/ember-watch.js';
import {fieldFires} from './field-fires.js';
import * as T from 'three';
import {makeWendigo} from './wendigo.js';


export function nightChase(app,world,notes,weather,lighting,audio){
 const flames=fieldFires(world);
 let watch,save,warning='',level=0,lostUntil=0;
 const banner=document.createElement('div');
 banner.className='night-tip';banner.hidden=true;banner.setAttribute('role','status');app.append(banner);
 const p=world.player.position,nav=world.navigation;
 const visitor=makeWendigo(),actor=visitor.root;
 world.actorRoot.add(actor);actor.visible=false;
 const toss=brambleToss(world,visitor);
 const last=p.clone(),velocity=new T.Vector3(),lead=new T.Vector3();
 let burst=0,callAt=0,mode="",dawn=0;
 const syncBeds=damagedBeds(world);
 let lastDug='',hitBed=false,next=0,elapsed=0,field=null,tagged=false,notice=0;
 function tip(msg){
  if(warning&&(!msg||Math.floor(elapsed/3)%2===0))msg=warning;
  if(banner.hidden!==!msg)banner.hidden=!msg;
  if(banner.textContent!==msg)banner.textContent=msg;
 }
 function blocked(t){return !!watch?.damaged(t);}
 function knockBed(){
  hitBed=!!watch?.knock(world.getCurrentFarm()?.id,p);
 }
 // Bend the same little patch in both detail levels, keeping exact transforms for dawn.
 function bend(){
  const candidates=world.tiles.map(tile=>world.root.getObjectByName('Future farm '+tile.id))
   .filter(g=>g?.userData.crop==='sunflower').sort((a,b)=>a.position.distanceToSquared(p)-b.position.distanceToSquared(p));
  const group=candidates[0];if(!group)return;
  field={group,restore:[]};
  group.traverse(mesh=>{
   if(!mesh.isInstancedMesh)return;
   for(let i=0;i<mesh.count;i++){
    const m=new T.Matrix4();mesh.getMatrixAt(i,m);
    if(Math.hypot(m.elements[12]+4,m.elements[14])>3)continue;
    field.restore.push([mesh,i,m.clone()]);
    m.multiply(new T.Matrix4().makeRotationX(1.1));mesh.setMatrixAt(i,m);mesh.instanceMatrix.needsUpdate=true;
   }
  });
 }
 function reset(){
  if(field?.group.parent)for(const [mesh,i,m] of field.restore){mesh.setMatrixAt(i,m);mesh.instanceMatrix.needsUpdate=true;}
  field=null;tagged=false;hitBed=false;actor.visible=false;next=0;notice=0;tip('');
 }
 const merchant=world.jefe,day=merchant.actor;
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(.084),new T.MeshBasicMaterial({color:0xffcf66}),18);
 sparks.visible=false;sparks.frustumCulled=false;world.actorRoot.add(sparks);
 const pose=new T.Object3D();
 let phase=0,yaw=0,goal=null,path=[];
 function change(dt,night){
  if(phase===0){
   actor.position.copy(day.position);yaw=day.rotation.y;
   merchant.setNight(true);bend();next=0;
   path=[];goal=null;mode="";dawn=burst=0;
  }else if(phase===1)yaw=actor.rotation.y;
  phase=T.MathUtils.clamp(phase+(night?1:-1)*dt/1.8,0,1);
  const swing=Math.sin(Math.PI*phase);
  day.position.copy(actor.position);
  const angle=yaw+Math.PI*2*phase;
  day.rotation.y=actor.rotation.y=angle;
  day.visible=phase<.5;actor.visible=!day.visible;
  const visible=day.visible?day:actor;
  visible.scale.set(1-.64*swing,1-.28*swing,1-.64*swing);
  sparks.visible=phase>0&&phase<1;
  sparks.position.copy(actor.position);
  for(let i=0;i<18;i++){
   const a=i*2.4+angle*1.4,r=(.82+.23*Math.cos(i))*swing;
   pose.position.set(Math.sin(a)*r,.23+2.6*((i/18+phase)%1),Math.cos(a)*r);
   pose.scale.setScalar(1.45*swing);pose.rotation.y=a;
   pose.updateMatrix();sparks.setMatrixAt(i,pose.matrix);
  }
  sparks.instanceMatrix.needsUpdate=true;
  if(phase===0){
   reset();merchant.setNight(false);actor.scale.setScalar(1);
  }else if(phase===1){callAt=0;}
 }
 function clear(a,b){
  const count=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.25);
  for(let i=1;i<count;i++)if(nav.isBlocked(a.x+(b.x-a.x)*i/count,a.z+(b.z-a.z)*i/count))return false;
  return true;
 }
 // Reuse the merchant's budgeted route search. Never teleport to the player.
 function follow(dt,d,target=p){
  const hunting=target===p;
  const q=actor.position;
  const direct=d<18&&clear(q,target);
  if(direct){goal=null;path=[];}
  else if(!path.length){
   goal??={x:target.x,z:target.z,range:1.15};
   const route=merchant.route(q,goal,120,700);
   if(!route)return;
   goal=null;path=route;
  }
  // Lead the runner across open ground, but use gate routes behind obstacles.
  burst=(burst+dt)%(5.9-.32*level);
  const charging=hunting&&direct&&burst>1.05&&burst<2.45;
  lead.copy(p).addScaledVector(velocity,Math.min(.57,Math.max(0,(d-2)*.09)));
  const cut=hunting&&direct&&!nav.isBlocked(lead.x,lead.z)&&clear(q,lead);
  const dest=path[0]??(cut?lead:target),dx=dest.x-q.x,dz=dest.z-q.z,len=Math.hypot(dx,dz)||1;
  const pace=!hunting?6:d>14?6.4:charging?5.5+level*.2:4.15+level*.2;
  const step=Math.min(pace*dt,len,Math.max(0,d-.87));
  const moved=nav.move(q.x,q.z,dx*step/len,dz*step/len);
  q.x=moved.x;q.z=moved.z;q.y=.1+elevation(q.x,q.z);actor.rotation.y=Math.atan2(dx,dz);
  if(path.length&&len-step<.035)path.shift();
  if(moved.blockedX||moved.blockedZ)path=[];
  visitor.animate(elapsed,charging?1.35:1);
 }
 function update(dt,paused,camera){
  warning='';
  if(paused){tip('');return;}
  if(toss.active){
   toss.update(dt);
   tip(toss.active?'Back to the farmhouse!':hitBed?'Bramble dug up a bed! Replant it.':'Safe at home!');
   if(!toss.active){last.copy(p);velocity.set(0,0,0);actor.visible=false;}
   return;
  }
  if(dt>0){
   const k=1-Math.exp(-9*dt);
   velocity.x+=((p.x-last.x)/dt-velocity.x)*k;
   velocity.z+=((p.z-last.z)/dt-velocity.z)*k;
   velocity.clampLength(0,6.3);last.copy(p);
  }
  elapsed+=dt;
  const night=lighting.spooky&&weather.nightfall;
  if(watch){
   const prior=notes.embers.wave;
   const lost=watch.update(lighting.spooky);
   if(prior!==notes.embers.wave)save();
   const signature=notes.dug.join('|');
   if(signature!==lastDug){syncBeds(notes.dug);lastDug=signature;}
   level=watch.level();
   if(lost)lostUntil=elapsed+6;
   const beds=notes.embers.fires.length?watch.active():[];
   flames.update(dt,night,level,beds);
   if(beds.length){
    const seconds=notes.time>=334?445-notes.time:85-notes.time;
    warning=night?(Math.floor(elapsed/6)%2?'Sleep now to save every crop!':flames.hint(beds)):
     flames.hint(beds)+' '+seconds+'s to save crops!';
   }else if(night&&phase===1)warning='Field fires! Sleep to protect your crops.';
   else if(elapsed<lostUntil)warning='Bramble dug up beds! Replant them.';
  }
  const q=actor.position,d=Math.hypot(p.x-q.x,p.z-q.z);
  const indoors=insideHouse(p.x,p.z);
  // Run back to the fields before changing shape. Sleep skips the getaway.
  const leaving=!night&&phase===1&&lighting.spooky&&weather.clock>=334&&dawn<7;
  if((night&&phase<1)||(!night&&phase>0&&!leaving)){
   change(dt,night);
   tip(night?'Bramble! The animals are running to bed!':'Morning is here!');
   return;
  }
  if(!night&&!leaving){
   tip(lighting.spooky&&notes.time>=165&&notes.time<=211?'Dusk! Sleep at home to keep crops safe.':'');
   return;
  }
  actor.visible=d<52;
  const intent=leaving?'dawn':indoors||elapsed<next?'fields':'hunt';
  if(intent!==mode){
   mode=intent;goal=null;path=[];callAt=0;
  }
  if(mode!=='hunt'){
   if(leaving)dawn+=dt;
   const farm=world.getCurrentFarm()??world.firstFarm;
   const fire=!leaving&&notes.embers?.fires.length&&watch?.active()[0];
   const destination=fire||{x:farm.tile.x+(p.x>farm.tile.x?-8:8),z:farm.tile.z+7};
   const gap=Math.hypot(q.x-destination.x,q.z-destination.z);
   if(gap>(fire?2.5:1.5))follow(dt,gap,destination);
   else visitor.animate(elapsed,0);
   tip(leaving?'Morning is here!':elapsed<notice&&hitBed?'Bramble dug up a bed! Replant it.':indoors?'Safe inside! Sleep to protect the farms.':'Get inside the farmhouse!');
   return;
  }
  if(elapsed>=callAt){
   const near=1-Math.min(1,d/34);
   audio.grunt?.(false,.24+.76*near);
   callAt=elapsed+1.5+2.8*(1-near)+.36*Math.random();
  }
  follow(dt,d);
  tip(Math.floor(elapsed/3)%2?'Follow the gold lanterns home!':'Run from Bramble! Get inside the farmhouse!');
  if(d<1.23&&clear(q,p)){
   if(!tagged)knockBed();
   tagged=true;notice=elapsed+6;audio.grunt?.();
   world.playground.finish();toss.begin();save?.();
   next=elapsed+6;goal=null;path=[];
  }
 }
 return {update,blocked,toss,replant(t){return watch.replant(t);},
  bindCrops(state,targets,persist){watch=emberWatch(notes,state,targets);save=persist;},
  worked(){if(lighting.spooky)watch?.work();},
  burning(t){return watch?.burning(t);},
  douse(t){watch.douse(t);},
  hide(){toss.finish();warning='';tip('');}
 };
}
