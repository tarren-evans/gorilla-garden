import {sellingCrate} from './selling-crate.js';
import * as THREE from 'three';
import {createGarden} from './garden.js';
import {pigFarmLayout,pigRoute,pigRestRoute,pigRestPose} from './pig-layout.js';
import {createPigMud} from './pig-mud.js';
import {createPigModel,PIG_POSES} from './pig-visuals.js';

import {shelter,shop,trough,hayBale,makeHearts,sleepSymbols,groupAt,box,dark,sign} from './pasture-props.js';
function pitSign(parent,s){
 const g=groupAt(parent,s);
 for(const x of [-.72,.72])box(g,x,.68,0,.13,1.15,.13,dark);
 sign(g,'THE PIT',0,1.34,0,1.88,.46);
 return g;
}
export function createPigFarm(parent,{farm1Shortcut=false,dairyPreview=false}={}){
 const layout=pigFarmLayout({farm1Shortcut,dairyPreview}),{tile,definition,level,obstacles}=layout;
 const garden=createGarden(parent,level,{south:0,...layout.openings});
 garden.group.name='Farm 10 - Pig Farm';garden.group.position.set(tile.x,0,tile.z);
 const find=id=>layout.structures.find(s=>s.id===id);
 const pigShelter=shelter(garden.group,find('pig-shelter')),farmShop=sellingCrate(garden.group,10,find('pig-shop'));
 const feeder=trough(garden.group,find('pig-feeder'),false),waterStation=trough(garden.group,find('pig-water'),true);
 const hayBales=[hayBale(garden.group,find('pig-hay-west')),hayBale(garden.group,find('pig-hay-east'))];
 const pitMarker=pitSign(garden.group,find('pig-pit-sign'));
 const mud=createPigMud(garden.group,layout.mud),residents=new Map(),careHearts=new Map(),herd=new THREE.Group();
 herd.name='Permanent pig residents';garden.group.add(herd);
 for(const [index,site] of layout.residents.entries()){
  const group=new THREE.Group();group.name='resident-'+site.id;herd.add(group);
  const model=createPigModel(site.id);group.add(model.root);
  const sleepZ=sleepSymbols(group,site.id);
  residents.set(site.id,{site,index,group,model,sleepZ,resting:false});careHearts.set(site.id,makeHearts(herd,site.id));
 }
 function updateHearts(r,delta){
  const h=careHearts.get(r.site.id);if(!Number.isFinite(h.elapsed))return;
  h.elapsed+=Math.min(delta,.25);
  h.particles.forEach((s,i)=>{
   const t=(h.elapsed-i*.12)/1.15;s.visible=t>=0&&t<1;if(!s.visible)return;
   s.material.opacity=1-Math.max(0,(t-.44)/.56);
   s.position.set(r.group.position.x+(i-1)*(.26+t*.18),r.group.position.y+1.45+t*.98+i*.1,r.group.position.z-.1);
   const size=(.32+i*.025)*(1+.18*t);s.scale.set(size,size,1);
  });if(h.elapsed>=1.4)h.elapsed=Infinity;
 }
 function showCareHearts(id){const r=residents.get(id);if(!r)return false;careHearts.get(id).elapsed=0;updateHearts(r,0);return true;}
 let clock=0;
 function updatePigVisuals(delta=0,override=null){
  if(!Number.isFinite(delta)||delta<0||override!==null&&!PIG_POSES.includes(override))return false;
  clock+=Math.min(delta,.25);
  for(const r of residents.values()){
   const route=pigRestRoute(r.site,r.index,clock);
   const p=override==='rest'?pigRestPose(r.index):override!==null?
    {...pigRoute(r.site,r.index,override==='walk'?clock:0),ground:.10,scale:1,resting:false}:route;
   const pose=override??(route.pose==='idle'?'sniff':route.pose);
   r.group.position.set(p.x,p.ground,p.z);r.group.rotation.y=p.yaw;
   r.model.root.scale.setScalar(r.model.resident.appearance.size*p.scale);
   r.resting=p.resting;r.model.setPose(pose,clock+r.index*.5);
   r.sleepZ.children.forEach((z,i)=>{
    z.visible=r.resting;const t=((clock*.45+i/3)%1);
    z.position.set(.13+i*.13,1.12+t*.62,.05);
    const size=.21+.10*t;z.scale.set(size,size,1);z.material.opacity=.9*(1-t*.7);
   });
   updateHearts(r,delta);
  }return true;
 }
 updatePigVisuals();
 return {id:10,tile,definition,level,garden,layout,obstacles,shelter:pigShelter,shop:farmShop,feeder,waterStation,mud,hayBales,pitMarker,residents,careHearts,showCareHearts,updatePigVisuals};
}
