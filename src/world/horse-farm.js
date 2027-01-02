import {sellingCrate} from './selling-crate.js';
import {closeGable} from './carpentry.js';
import * as THREE from 'three';
import {createGarden} from './garden.js';
import {horseFarmLayout,horseRoute,horseRestRoute,horseRestPose} from './horse-layout.js';
import {createHorseModel,HORSE_POSES} from './horse-visuals.js';
import {groupAt,box,sign,shop,trough,hayBale,makeHearts,sleepSymbols,textMap} from './pasture-props.js';
function stable(parent,s){
 const g=groupAt(parent,s);
 const pine=0xaa7142,cream=0xf6dda9,teal=0x287368;
 box(g,0,.2,0,12.4,.2,3.4,pine);
 box(g,0,1.52,-1.61,12.35,2.5,.16,pine);
 for(let i=0;i<=6;i++){
  const x=(i-3)*2;
  box(g,x,1.56,1.5,.14,2.67,.14,cream);
  for(const y of [.65,1])box(g,x,y,0,.1,.12,3.1,cream);
  if(i===6)continue;
  box(g,x+1,.36,0,1.82,.12,2.8,0xe2be66,'soil');
  sign(g,HORSE_RESIDENTS[i].name,x+1,2.66,1.58,1.73,.34);
 }
 for(const side of [-1,1]){
  const roof=box(g,0,3.03,side*.9,12.6,.15,1.89,teal,'paint');
  roof.rotation.x=side*.23;
 }
    for(const side of [-1,1])box(g,side*6.07,1.52,0,.14,2.5,3.2,pine);
    closeGable(g,3.22,12.17,2.74,2.84,3.22,true);
 box(g,0,2.65,1.46,12.2,.36,.13,pine);
 sign(g,'HORSE STABLES',0,3.25,1.61,4.2,.55);
 return g;
}
import {HORSE_RESIDENTS} from '../data/horse-residents.js';
export function createHorseFarm(parent,options){
 const layout=horseFarmLayout(options),{tile,definition,level,obstacles}=layout;
 const garden=createGarden(parent,level,{south:0,...layout.openings});
 garden.group.name='Farm 12 - Horse Ranch';garden.group.position.set(tile.x,0,tile.z);
 const find=id=>layout.structures.find(s=>s.id===id);
 const horseShelter=stable(garden.group,find('horse-shelter')),farmShop=sellingCrate(garden.group,12,find('horse-shop'));
 const feeder=trough(garden.group,find('horse-feeder'),false),waterStation=trough(garden.group,find('horse-water'),true);
 const hayBales=[hayBale(garden.group,find('horse-hay-west')),hayBale(garden.group,find('horse-hay-east'))];
 const residents=new Map(),careHearts=new Map(),herd=new THREE.Group();
 herd.name='Permanent horse residents';garden.group.add(herd);
 for(const [index,site] of layout.residents.entries()){
  const group=new THREE.Group();group.name='resident-'+site.id;herd.add(group);
  const model=createHorseModel(site.id);group.add(model.root);
  const ready=new THREE.Sprite(new THREE.SpriteMaterial({map:textMap('BRUSH',240,72,true),transparent:true}));
  ready.scale.set(.95,.37,1);ready.position.y=2.99;ready.visible=false;group.add(ready);
  const sleepZ=sleepSymbols(group,site.id);
  residents.set(site.id,{site,index,group,model,ready,sleepZ,resting:false,time:0,brushTime:Infinity});careHearts.set(site.id,makeHearts(herd,site.id,'horse'));
 }
 function updateHearts(r,delta){
  const h=careHearts.get(r.site.id);if(!Number.isFinite(h.elapsed))return;
  h.elapsed+=Math.min(delta,.25);
  h.particles.forEach((s,i)=>{
   const t=(h.elapsed-i*.12)/1.15;s.visible=t>=0&&t<1;if(!s.visible)return;
   s.material.opacity=1-Math.max(0,(t-.44)/.56);
   s.position.set(r.group.position.x+(i-1)*(.26+t*.18),r.group.position.y+2.05+t*.98+i*.1,r.group.position.z-.1);
   const size=(.32+i*.025)*(1+.18*t);s.scale.set(size,size,1);
  });if(h.elapsed>=1.4)h.elapsed=Infinity;
 }
 function showCareHearts(id){const r=residents.get(id);if(!r)return false;careHearts.get(id).elapsed=0;updateHearts(r,0);return true;}
 function showBrush(id){
  const r=residents.get(id);
  if(!r)return false;
  r.brushTime=0;
  return true;
 }
 function updateHorseVisuals(delta=0,override=null){
  if(!Number.isFinite(delta)||delta<0||override!==null&&!HORSE_POSES.includes(override))return false;

  for(const r of residents.values()){
   const dt=Math.min(delta,.25);
   r.brushTime+=dt;
   if(r.brushTime>2)r.time+=dt;
   const clock=r.time;
   const route=horseRestRoute(r.site,r.index,clock);
   const p=override==='rest'?horseRestPose(r.index):override!==null?
    {...horseRoute(r.site,r.index,override==='walk'?clock:0),ground:.10,scale:1,resting:false}:route;
   const pose=override??(r.brushTime<=2?'idle':route.pose);
   r.group.position.set(p.x,p.ground,p.z);r.group.rotation.y=p.yaw;
   r.model.root.scale.setScalar(r.model.resident.appearance.size*p.scale);
   r.resting=p.resting;r.model.setPose(pose,clock+r.index*.5,p.settle,r.brushTime);
   r.sleepZ.children.forEach((z,i)=>{
    z.visible=r.resting;const t=((clock*.45+i/3)%1);
    z.position.set(.13+i*.13,1.82+t*.56,.05);
    const size=.21+.10*t;z.scale.set(size,size,1);z.material.opacity=.9*(1-t*.7);
   });
   updateHearts(r,delta);
  }return true;
 }
 updateHorseVisuals();
 return {id:12,tile,definition,level,garden,layout,obstacles,shelter:horseShelter,shop:farmShop,feeder,waterStation,hayBales,residents,careHearts,showCareHearts,showBrush,updateHorseVisuals};
}
