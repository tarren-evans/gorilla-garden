import {getGardenMaterial} from './materials.js';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Rounded voxel shapes match the farmer in the app artwork.
export function createGorilla(root){
 const fur=0x392932,shade=0x231c29,skin=0xa67570,nose=0xce9687,blue=0x185dd5,denim=0x103e9f,gold=0xffb912;
 const finishes=new Map([[blue,'denim'],[denim,'denim'],[0x3583fa,'denim'],[0xfca522,'straw'],[0xffce38,'straw'],[0x79bf19,'cotton'],[fur,'down'],[shade,'down']]);
 function joint(parent,x,y,z){
  const g=new THREE.Group();parent.add(g);g.position.set(x,y,z);return g;
 }
 function block(parent,c,x,y,z,w,h,d,r=.04){
  const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,1,r),getGardenMaterial(c,finishes.get(c)));
  m.position.set(x,y,z);parent.add(m);return m;
 }
 const body=joint(root,0,0,0);
 block(body,fur,0,1.21,0,1.36,1.26,.94,.24);
 block(body,skin,0,1.45,.41,.8,.58,.22,.1);
 block(body,denim,0,.85,0,1.42,.51,1,.14);
 block(body,blue,0,1.08,.5,1.12,.62,.16,.06);
 block(body,denim,0,1.07,.6,.58,.33,.06);
 block(body,0x3583fa,0,1.2,.64,.62,.085,.055);
 const head=joint(body,0,2.36,.09),hat=joint(head,0,.57,0);
 block(head,shade,0,0,0,1.72,1.39,1.22,.28);
 block(head,fur,0,-.16,.29,1.69,.86,.9,.21);
 block(head,skin,0,.13,.6,1.2,.72,.21,.12);
 block(head,nose,0,-.265,.738,1,.57,.31,.13);
 const smile=joint(head,0,-.29,.897);
 block(smile,0x4d1626,0,0,0,.61,.25,.036,.018);
 block(smile,0xff6079,0,-.084,.022,.36,.094,.028);
 const frown=block(head,shade,0,-.335,.898,.38,.043,.03);
 block(head,nose,0,-.07,.895,.53,.2,.15);
 hat.rotation.z=.085;
 block(hat,0xfca522,0,.04,0,2.25,.17,1.77,.08);
 block(hat,0xffce38,0,.26,0,1.58,.39,1.29,.1);
 block(hat,0x79bf19,0,.19,0,1.61,.15,1.305);
 const eyes=[],brows=[],arms=[];
 for(const s of [-1,1]){
  block(body,denim,s*.405,.57,0,.65,.61,.75,.12).rotation.z=.13*s;
  block(body,fur,s*.46,.22,.075,.63,.43,.88,.11);
  block(body,skin,s*.46,.14,.4,.59,.26,.37,.08);
  block(body,blue,s*.464,1.55,.423,.21,.61,.24).rotation.x=-.36;
  block(body,gold,s*.46,1.36,.61,.167,.167,.09);
  const arm=joint(body,s*.77,1.53,0);arms.push(arm);
  block(arm,fur,s*.1,-.29,.04,.58,.93,.66,.17).rotation.z=s*.21;
  block(arm,shade,s*.19,-.58,.36,.56,.59,.87,.17);
  block(arm,skin,s*.17,-.56,.8,.48,.49,.43,.11);
  block(arm,nose,-s*.01,-.43,.87,.22,.24,.28,.07);
  block(head,skin,s*.86,-.015,0,.28,.46,.32,.09);
  block(head,nose,s*.88,-.015,.14,.16,.26,.1);
  const eye=joint(head,s*.296,.177,.72);eyes.push(eye);
  block(eye,0xfffcf3,0,0,0,.345,.35,.08);
  block(eye,0x160f1d,-s*.03,-.025,.048,.21,.28,.069);
  block(eye,0xffffff,-s*.065,.045,.092,.072,.072,.02);
  brows.push(block(head,skin,s*.3,.365,.773,.46,.125,.12));
  block(head,shade,s*.143,-.067,.976,.097,.061,.02);
  block(frown,shade,s*.21,-.035,0,.14,.042,.033).rotation.z=-s*.52;
 }
 const prize=joint(arms[1],.17,-.59,1);
 prize.name='Golden Carrot';prize.visible=false;
 // The raised hand rotates forward around the shoulder, so local Z points up.
 const carrot=joint(prize,0,0,0);carrot.rotation.x=1.32;
 for(let i=0;i<5;i++){
  const w=.135+i*.078;
  block(carrot,[0xff9c04,0xffb006,0xffc611,0xffd62a,0xffe54e][i],0,.09+i*.15,0,w,.175,w);
 }
 for(const i of [-1,0,1])block(carrot,i?0x72ba14:0x9add26,i*.114,.88,0,.14,.35,.15).rotation.z=-i*.55;
 const sparks=joint(carrot,0,.53,0);
 for(let i=0;i<7;i++){
  const a=i*Math.PI*2/7;
  block(sparks,0xfff899,.43*Math.cos(a),.49*Math.sin(a),0,.046,.143,.046).rotation.z=a-Math.PI/2;
 }
 let time=0,waveTime=0,happy=false,lift=0,earned=false,initialized=false;
 // Keep the growing crop and its soil stationary while the gorilla turns.
 const bed=joint(root.parent,root.position.x+.94,root.position.y,root.position.z+.68);
 bed.name='Golden carrot bed';
 const seedling=joint(bed,0,.2,0);
 for(const s of [-1,0,1])block(seedling,0x80cb3c,s*.13,.23,0,.13,.5,.16).rotation.z=-s*.64;
 const mound=block(bed,0x79492b,0,.08,0,.76,.24,.71,.1);
 const ripe=carrot.clone(true);
 ripe.name='Rooted carrot';ripe.rotation.set(0,0,0);ripe.position.set(0,-.24,0);
 ripe.children.at(-1).visible=false;bed.add(ripe);
 return {
  body,arms,carrot,bed,
  wave(){waveTime=2;},
  sync(f){
   happy=f.has("feed");
   if(f.earned&&!earned&&initialized)waveTime=2;
   earned=f.earned;
   if(!initialized)lift=earned?1:0;
   initialized=true;
   mound.visible=f.has('fertilize')&&!earned;
   seedling.visible=f.has('seed')&&!f.ready;
   seedling.scale.setScalar(.27+.24*f.growth-.18*f.wait/8);
   ripe.visible=f.ready&&!earned;prize.visible=earned;smile.visible=happy;frown.visible=!happy;
   brows.forEach((m,i)=>m.rotation.z=(i?1:-1)*(happy?-.12:f.met ? .04 : .32));
  },
  animate(dt,x,z){
   time+=dt;waveTime=Math.max(0,waveTime-dt);
   body.rotation.y=Math.atan2(x,z);
   body.position.y=.019*Math.sin(time*2.4)+.13*Math.abs(Math.sin(waveTime*5))*Math.min(1,waveTime*3);
   head.rotation.z=.047*Math.sin(time*1.9);
   head.rotation.x=happy ? .04 : .12;
   for(const eye of eyes)eye.scale.y=time%3.6<.12 ? .1 : 1;
   arms[0].rotation.x=waveTime>0 ? -1.86+.31*Math.sin(time*10) : -.12;
   lift=earned?Math.min(1,lift+dt*1.35):0;
   const eased=lift*lift*(3-2*lift);
   arms[1].rotation.x=prize.visible ? .46-eased*(1.8+.06*Math.sin(time*3)) : -.12;
   carrot.rotation.x=-arms[1].rotation.x;
   carrot.position.set(0,-.44*(1-eased)*Math.cos(carrot.rotation.x),-.44*(1-eased)*Math.sin(carrot.rotation.x));
   sparks.visible=earned;
   sparks.rotation.z=time;sparks.scale.setScalar(1+.14*Math.sin(time*5));
  }
 };
}
