import {contactShade} from './contact-shade.js';
import {getGardenMaterial} from './materials.js';
import {createSharedHarvest} from './shared-harvest.js';
import * as THREE from 'three';
import {getFarmTile} from './registry.js';
import {getFarmDefinition} from '../data/farms.js';
import {getLevelConfig} from '../data/levels.js';
import {farmFenceOpenings} from './fence-layout.js';
import {createGarden} from './garden.js';
import {box,groupAt} from './pasture-props.js';
import {flowers,tree,batchPlants} from './jungle-farm.js';
import {createGorilla} from './gorilla.js';
import {BEDS} from '../gameplay/gorilla-finale.js';

export function createGorillaFarm(parent){
 const tile=getFarmTile(15),definition=getFarmDefinition(15),base=getLevelConfig(1);
 const level={...base,id:15,name:definition.name,world:{...base.world,plotRows:0,plotColumns:0,spawnX:0,spawnZ:0},stations:{}};
 const openings=farmFenceOpenings(15,[14,6],{south:0});
 const garden=createGarden(parent,level,openings),root=garden.group;
 root.name='Farm 15 - Gorilla’s Garden';root.position.set(tile.x,0,tile.z);
 const obstacles=[],targets=[];
 function site(id,x,z,w,d,type,range=2.9){
  const cx=tile.x+x,cz=tile.z+z;
  obstacles.push({id,minX:cx-w/2,maxX:cx+w/2,minZ:cz-d/2,maxZ:cz+d/2});
  if(type)targets.push({id,x:cx,z:cz,type:'finale-'+type,range});
  return groupAt(root,{id,x,z});
 }
 const trees=[[-10,-9],[-6,-10],[-3,-9],[8.5,-6.6],[3,-9],[6,-10],[10,-9],
  [-10,-5],[10,-5],[10,0],[10,5],[10,9],[6,10],[2,10],[-2,10],[-6,10],[-10,8],[-10,4]];
 trees.forEach(([x,z],i)=>{
  tree(site('grove-'+i,x,z,.95,.95),i);
  if(i%2===0)flowers(root,x*.86-.4,z*.86,i%4?0xffb827:0xfa4b79);
 });
 batchPlants(root);
 const friend=site('gorilla',0,-3,2.55,2.55,'friend',3.75);
 friend.position.y=.11;
 const gorilla=createGorilla(friend);
 contactShade(friend,3.1,2.25,.023);
 const pool=site('pool',-5,-4,2.25,2.25,'refill');
 const cylinder=new THREE.CylinderGeometry(1,1,1,12);
 for(const [y,r,h,color] of [[.4,1,.6,0x928882],[.73,1.12,.18,0xc1b6a2],[.82,.98,.05,0x35cfff]]){
  const m=new THREE.Mesh(cylinder,getGardenMaterial(color,color===0x35cfff?'water':'soil'));m.scale.set(r,h,r);m.position.y=y;pool.add(m);
 }
 const drop=new THREE.OctahedronGeometry(.19),blue=new THREE.MeshBasicMaterial({color:0x25baff});
 function marker(g){
  const m=new THREE.Mesh(drop,blue);g.add(m);m.scale.y=1.6;return m;
 }
 const water=marker(pool);
 const beds=BEDS.map((id,i)=>{
  const [x,z]=[[-5,4],[3,5],[6,-2]][i];
  const g=site(id,x,z,3.2,2.3,'bed');
  const frame=groupAt(g,{id:"frame",x:0,z:0});
  for(const s of [-1,1]){
   box(frame,0,.29,s*1.09,3.2,.38,.14,0xbc7746);
   box(frame,s*1.52,.29,0,.16,.38,2.1,0xe39f60);
  }
  const broken=groupAt(g,{id:'broken',x:0,z:0});
  for(const side of [-1,1]){
   box(broken,side*.94,.35,1,1.13,.27,.15,0xb67946).rotation.z=-side*.17;
   box(broken,side*1.44,.32,0,.17,.33,2.03,0xaa6838).rotation.y=side*.08;
  }
  box(broken,0,.24,-1.08,3,.25,.16,0xb67946);
  const sprouts=groupAt(g,{id:'sprouts',x:0,z:0});
  for(const col of [-1,0,1])for(const side of [-1,1])
   box(sprouts,col+.09*side,.53,0,.12,.38,.12,0x82cb36,'leaf').rotation.z=-side*.64;
  const soil=box(g,0,.28,0,3,.27,2.1,0xa87446,'soil');
  const bloom=groupAt(g,{id:'revived',x:0,z:0}),dry=groupAt(g,{id:'wilted',x:0,z:0});
  bloom.position.y=.31;
  for(const row of [-.48,.39]){
   for(const col of [-1.17,.17])flowers(bloom,col,row,[0xff584a,0xff94d5,0xffb626][i]);
   for(const col of [-1,0,1]){
    box(dry,col,.62,row,.075,.46,.075,0x89823a,null).rotation.z=.24;
    for(const s of [-1,1])box(dry,col-.04+s*.14,.71,row,.37,.078,.17,0xb5a045,null).rotation.z=-s*.67;
   }
  }
  batchPlants(bloom);
  return {id,bloom,dry,frame,broken,sprouts,soil,mark:marker(g)};
 });
 let time=0;
 function sync(f){
  gorilla.sync(f);
  for(const b of beds){
   const live=f.has('water-'+b.id),fixed=f.has('fix-'+b.id),planted=f.has('plant-'+b.id);
   b.frame.visible=fixed;b.broken.visible=!fixed;b.sprouts.visible=planted&&!live;
   b.dry.visible=!fixed;b.mark.visible=planted&&!live;b.bloom.visible=live;
   b.soil.scale.y=live ? .32 : .27;
  }
 }
 function animate(dt,p){
  dt=Math.min(dt,.15);time+=dt;
  gorilla.animate(dt,p.x-tile.x,p.z-tile.z+3);
  water.position.y=1.46+.08*Math.sin(time*3);
  for(const b of beds){
   b.mark.position.y=water.position.y;b.mark.rotation.y=time*2;
   if(!b.bloom.visible)b.bloom.scale.y=.05;
   else b.bloom.scale.y=Math.min(1,b.bloom.scale.y+dt*2);
  }
 }
 let harvest=null;
 function startPull(avatar){
  harvest=createSharedHarvest(root,friend,gorilla,avatar);harvest.update(0);
 }
 return {friend,startPull,get harvest(){return harvest;},id:15,tile,definition,level,garden,obstacles,openings,targets,sync,animate,wave:gorilla.wave};
}
