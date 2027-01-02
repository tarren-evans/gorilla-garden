import * as T from 'three';
import {box} from './pasture-props.js';
import {getGardenMaterial} from './materials.js';
import {homeX,homeZ,bridgeX} from './homestead-layout.js';
import {nearRiverZ} from './countryside-water-layout.js';
import {createFishing,releaseDuration} from './bridge-fishing.js';
import {contactShade} from './contact-shade.js';

const mint=0x20ae99, red=0xf04f42, blue=0x327ac4, gold=0xffc434, cream=0xfff1c6, ink=0x273b55;
function group(parent,name,x,y,z){
 const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
}
function shape(g,geometry,c,x,y,z){
 const m=new T.Mesh(geometry,getGardenMaterial(c,'paint'));
 m.position.set(x,y,z);g.add(m);return m;
}
function drum(g,c,x,y,z,r,h,b=r){
 return shape(g,new T.CylinderGeometry(r,b,h,24),c,x,y,z);
}
function ball(g,c,x,y,z,r){
 return shape(g,new T.SphereGeometry(r,12,8),c,x,y,z);
}
function ring(g,c,x,y,z,r,t){
 return shape(g,new T.TorusGeometry(r,t,8,32),c,x,y,z).rotateX(Math.PI/2);
}
function sandbox(yard){
 const pit=group(yard,'Sand and toys',5,0,-13);
 box(pit,0,.17,0,4.3,.32,3.4,0xffdb91,'sand');
 for(const s of [-1,1]){
  box(pit,0,.23,s*1.72,4.5,.46,.18,0xc87a46);
  box(pit,s*2.16,.23,0,.18,.46,3.27,0xc87a46);
  for(const t of [-1,1]) box(pit,s*1.92,.49,t*1.48,.66,.1,.66,s===t?mint:gold);
 }
 const toys=[
  g=>{drum(g,red,0,.23,0,.26,.46,.18);ring(g,cream,0,.46,0,.26,.03);
   shape(g,new T.TorusGeometry(.26,.024,6,16,Math.PI),gold,0,.44,0);},
  g=>{ball(g,blue,0,.29,0,.29);ring(g,gold,0,.29,0,.254,.05);},
  g=>{box(g,0,.22,0,.73,.19,.36,gold);box(g,.2,.42,0,.3,.27,.34,red);
   for(const a of [-1,1])for(const b of [-1,1])drum(g,ink,a*.23,.12,b*.19,.12,.08).rotation.x=Math.PI/2;},
  g=>{box(g,0,.06,0,.1,.09,.84,mint);box(g,0,.08,.42,.33,.09,.32,blue);
   box(g,0,.08,-.43,.28,.09,.08,gold);},
  g=>{ball(g,gold,0,.14,0,.2);ball(g,gold,.1,.35,0,.15);box(g,.25,.33,0,.16,.06,.17,red);
   for(const s of [-1,1])ball(g,ink,.16,.38,s*.126,.027);}
 ];
 for(const [x,z] of [[-1.38,.7],[1.4,-.73],[1.42,.71],[-1.41,-.7]]){
  const toy=group(pit,'Toy',x,.33,z);toy.rotation.y=Math.random()*3;
  toys.splice(Math.floor(Math.random()*toys.length),1)[0](toy);
 }
 const castle=group(pit,'Sandcastle',0,.33,0);
 box(castle,0,.29,0,1.35,.58,1.12,0xefbb68,'sand');
 for(const s of [-1,1])for(const t of [-1,1]){
  drum(castle,0xffda8b,s*.62,.45,t*.51,.21,.9,.28);
  drum(castle,red,s*.62,1.08,t*.51,0,.38,.28);
 }
 drum(castle,cream,0,1.03,0,.027,.93);
 box(castle,.22,1.39,0,.43,.24,.04,mint);
 castle.visible=false;
 return castle;
}
export function createPlayground(home,parent,player){
 const yard=group(home,'Backyard',0,.1,0);
 const mat=group(yard,'Trampoline',-5,0,-13);
 drum(mat,blue,0,.095,0,2.05,.19);
 drum(mat,ink,0,.2,0,1.86,.05);
 ring(mat,mint,0,.22,0,1.93,.15);
 ring(mat,gold,0,.229,0,.75,.025);
 for(let i=0;i<8;i++)ball(mat,cream,1.56*Math.sin(i*Math.PI/4),.222,1.56*Math.cos(i*Math.PI/4),.06).scale.y=.21;
 const castle=sandbox(yard);
 const beam=group(yard,'Seesaw',-5,.8,-21);
 drum(yard,mint,-5,.4,-21,.28,.8,.56);
 box(beam,0,0,0,4.5,.18,.38,0xdc913e);
 const swing=group(yard,'Swings',4,3.36,-21);
 box(swing,0,0,0,6.12,.22,.24,red);
 for(const s of [-1,1]){
  box(beam,s*1.77,.14,0,.85,.12,.68,s>0?red:blue);
  box(beam,s*1.16,.39,0,.09,.66,.1,mint);
  box(beam,s*1.16,.7,0,.12,.12,.74,gold);
  for(const t of [-1,1])box(swing,s*2.8,-1.68,t*.46,.18,3.52,.18,blue).rotation.x=-t*.268;
  box(swing,s*2.8,-2.5,0,.16,.14,1.48,gold);
 }
 const seats=[-1,1].map(s=>{
  const seat=group(swing,'Swing seat',s*1.24,0,0);
  for(const t of [-1,1])drum(seat,cream,t*.57,-1.36,0,.035,2.72);
  box(seat,0,-2.72,0,1.32,.15,.62,s<0?gold:mint);
  return seat;
 });
 for(const [x,z,w,d] of [[-5,-13,5,5],[5,-13,6,5],[-5,-21,6,2],[4,-21,8,3]])
  contactShade(yard,w,d,.01).position.set(x,.012,z);
 const fish=createFishing(parent);
 let blend=0;
 let caught='Salmon',record=null;
 let challenge=()=>false,giant=false,pulls=0;
 function onCatch(fn,due=()=>false){record=fn;challenge=due;}
 const p=player.position;
 let playSound=null,quiet=false;
 let ride=null,origin=null,time=0,phase=null,elapsed=0,side=1;
 const target={type:'play'};
 const byWater=()=>Math.abs(p.x-bridgeX)<1.5&&Math.abs(p.z-nearRiverZ(bridgeX))<1.65;
 function nearby(){
  if(ride)return ride;
  if(byWater()&&!quiet)return 'fish';
  const x=p.x-homeX,z=p.z-homeZ;
  if(Math.hypot(x+5,z+13)<1.9)return 'jump';
  if(Math.abs(x-5)<3.25&&Math.abs(z+13)<2.95)return 'sand';
  if(Math.abs(x+5)<3.15&&Math.abs(z+21)<1.91)return 'rock';
  if(Math.abs(x-4)<3.4&&Math.abs(z+21)<2.39)return 'swing';
 }
 function describe(){
  const kind=nearby();
  if(ride)return {label:'Hop off',hint:'Tap to finish your ride.',enabled:true};
  const [label,hint]={
   jump:['Jump!','Bounce on the trampoline!'],
   rock:['Seesaw','Go up and down!'],
   swing:['Swing','Ride the swing!'],
   sand:castle.visible?['Start over','Clear your sandcastle.']:['Build','Make a sandcastle!'],
   fish:phase==='pull'?['Hold on!','The sturgeon is pulling. Wait for Reel!']:
    phase==='bite'&&giant?['Reel! '+(pulls+1)+'/3','A big sturgeon! Tap once to reel.']:
    phase==='bite'?['Reel in!','A fish! Tap to catch and let it go.']:
    phase==='waiting'?['Fishing…','Wait for a bite!']:phase==='release'?elapsed<1.08?['Reeling in','Here it comes!']:elapsed<1.63?['Caught it!',caught]:elapsed<2.69?['Let it go!',caught]:['Splash!','Swim free, little fish!']:
    phase==='ready'?['Cast line','Ready to fish! Walk away to put the rod back.']:['Pick up rod','Take the fishing rod from the rail.']
  }[kind];
  return {label,hint,enabled:kind!=='fish'||!phase||phase==='ready'||phase==='bite'};
 }
 function finish(){
  if(origin)p.copy(origin);
  origin=ride=null;
  beam.rotation.z=0;
  seats.forEach(g=>g.rotation.x=0);
 }
 function act(){
  const kind=nearby();
  if(!kind||!describe().enabled)return false;
  if(ride)finish();
  else if(kind==='fish'){
   if(phase==='ready'){giant=challenge();pulls=0;}
   if(phase==='bite'&&giant&&++pulls<3){phase='pull';elapsed=0;return true;}
   if(phase==='bite'&&record){
    const result=record(giant);
    fish.dress(result);
    caught=result.name+' • '+result.length+' cm'+(result.record?' • Best!':'');
   }
   phase=!phase?'ready':phase==='ready'?'waiting':'release';elapsed=0;}
  else if(kind==='sand'){castle.visible=!castle.visible;playSound='sand';}
  else{
   origin=p.clone();ride=kind;time=0;
   side=p.x<homeX+(kind==='rock'?-5:4)?-1:1;
  }
  return true;
 }
 function update(dt,sheltered=false){
  quiet=sheltered;
  yard.visible=p.z< -24&&Math.abs(p.x-homeX)<45;
  if(!byWater()||quiet&&phase!=='release')phase=null;
  if(phase){
   elapsed+=dt;
   if(phase==='pull'&&elapsed>=1.18){phase='bite';elapsed=0;}
   if(phase==='waiting'&&elapsed>=2){phase='bite';elapsed=0;}
   if(phase==='release'&&elapsed>=releaseDuration)phase=null;
  }
  const zoomIn=phase&&(phase!=='release'||elapsed<releaseDuration-.82);
  blend=T.MathUtils.clamp(blend+(zoomIn?1:-1)*dt/.78,0,1);
  fish.update(phase,elapsed,Math.abs(p.x-6)<32&&Math.abs(p.z+19)<32);
  if(!ride){
   if(nearby()==='jump')p.y+=.225;
   return;
  }
  const before=time;
  time+=dt;
  // Follow actual mat contact and the wood moving through its midpoint.
  if(ride==='jump'&&Math.floor(before)<Math.floor(time))playSound='jump';
  if(ride!=='jump'&&Math.floor(before/1.25)<Math.floor(time/1.25)&&time<5)playSound=ride;
  const t=Math.min(time/(ride==='jump'?3:5),1);
  const wave=Math.sin(t*Math.PI*4)*Math.sin(t*Math.PI);
  if(ride==='jump')p.y=origin.y+2.55*Math.abs(Math.sin(t*3*Math.PI));
  else{
   const pos=new T.Vector3();
   if(ride==='rock'){
    beam.rotation.z=.28*wave;
    beam.localToWorld(pos.set(side*1.77,.2,0));
   }else{
    const seat=seats[side<0?0:1];seat.rotation.x=.59*wave;
    seat.localToWorld(pos.set(0,-2.645,0));
   }
   p.lerpVectors(origin,pos,Math.min(1,t*12,(1-t)*12));
  }
  if(t===1)finish();
 }
 update(0);
 return {onCatch,takeSound(){const event=playSound;playSound=null;return event;},get soundPhase(){return phase==='release'&&elapsed>=2.69?'splash':phase;},get fishingView(){return blend>0?fish.view:null;},get fishingBlend(){return blend;},target,nearby,describe,act,update,finish,get riding(){return !!ride;},get origin(){return origin;}};
}
