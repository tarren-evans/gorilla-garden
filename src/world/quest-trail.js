import * as THREE from 'three';
import {box,groupAt} from './pasture-props.js';
import {SUPPLIES} from '../gameplay/gorilla-finale.js';

// Reverse flood on the actual navigation grid. Reuse the distance map as the
// player moves so walking off course never requires restarting a quest.
export function createRoute(nav){
 // Half-unit grid includes the north yard through z=-77, with a blocked rim.
 const width=293,size=width*301;
 const key=(x,z)=>Math.round(2*x)+26+width*(Math.round(2*z)+154);
 const xOf=k=>(k%width-26)/2,zOf=k=>(Math.floor(k/width)-154)/2;
 const walkable=new Int8Array(size),next=new Int32Array(size),queue=new Int32Array(size);
 const offsets=[1,-1,width,-width];
 function free(k){
  if(!walkable[k])walkable[k]=nav.isBlocked(xOf(k),zOf(k))?-1:1;
  return walkable[k]===1;
 }
 let destination=null,revision,head=0,tail=0;
 function begin(target){
  if(revision!==nav.revision){revision=nav.revision;walkable.fill(0);destination=null;}
  if(destination===target)return;
  destination=target;next.fill(-1);
  head=tail=0;
  const center=key(target.x,target.z);
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
   const k=center+i+j*width;
   if(Math.hypot(xOf(k)-target.x,zOf(k)-target.z)<target.range-.24&&free(k)){
    next[k]=k;queue[tail++]=k;
   }
  }
 }
 // Optional budget spreads a roaming character's search over several frames.
 // Existing callers still receive a complete route immediately.
 return (player,target,length=22,budget=Infinity)=>{
  begin(target);
  let k=key(player.x,player.z);
  while(head<tail && next[k]===-1){
   if(budget--<=0)return null;
   const cell=queue[head++];
   for(const d of offsets){
    const q=cell+d;
    if(next[q]!==-1||!free(q))continue;
    next[q]=cell;queue[tail++]=q;
   }
  }
  if(next[k]<0){
   const q=offsets.map(d=>k+d).find(q=>next[q]>=0);
   if(q===undefined)return [];
   k=q;
  }
  const points=[];
  while(next[k]!==k&&points.length<length){
   k=next[k];points.push({x:xOf(k),z:zOf(k)});
  }
  return points;
 };
}
function makeSupply(parent,s){
 const g=groupAt(parent,s);
 if(s.icon==='wood'){
  for(const i of [-1,1]){
   box(g,0,.34+i*.09,0,1.13,.17,.45,0xe5a35d).rotation.y=i*.12;
   box(g,i*.32,.34,0,.072,.39,.57,0x66442e,null);
  }
 }else if(s.icon==='flower'){
  box(g,0,.58,0,.69,.86,.19,0xffe5a4,'cotton');
  box(g,0,.92,0,.72,.17,.22,0x468144,'paint');
  const oval=new THREE.SphereGeometry(1,8,6);
  const petals=new THREE.MeshLambertMaterial({color:[0xff584a,0xff94d5,0xffb626][s.farm-11]});
  for(let i=0;i<6;i++){
   const angle=i*Math.PI/3;
   const petal=new THREE.Mesh(oval,petals);
   petal.position.set(Math.cos(angle)*.145,.52+Math.sin(angle)*.145,.13);
   petal.scale.set(.112,.073,.047);petal.rotation.z=angle;g.add(petal);
  }
  const center=new THREE.Mesh(oval,new THREE.MeshLambertMaterial({color:0xffd844}));
  center.position.set(0,.52,.17);center.scale.set(.092,.092,.055);g.add(center);
 }else if(s.icon==='banana'){
  const banana=new THREE.TorusGeometry(.32,.087,8,14,2.25);
  for(const i of [-1,1]){
   const m=new THREE.Mesh(banana,new THREE.MeshLambertMaterial({color:0xffda24}));
   m.position.set(i*.12,.66,i*.12);m.rotation.z=3.6;g.add(m);
  }
 }else{
  for(const [y,r,h,c] of [[.38,.36,.53,0xc38347],[.62,.395,.09,0x647680],[.68,.34,.09,s.icon==='mud'?0x9e6440:0x55311d]]){
   const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.88,h,10),new THREE.MeshLambertMaterial({color:c}));
   m.position.y=y;g.add(m);
  }
 }
 g.visible=false;return g;
}
export function createQuestTrail(world,farm){
 const route=createRoute(world.navigation);
 const root=new THREE.Group();root.name='Garden quest guide';world.terrainRoot.add(root);
 const targets=SUPPLIES.map(s=>{
  const f=world.getLoadedFarm(s.farm);
  return {...s,x:f.tile.x+s.x,z:f.tile.z+s.z,range:2.4,type:'finale-pickup',model:makeSupply(f.garden.group,s)};
 });
 const gold=new THREE.MeshBasicMaterial({color:0xffdf36});
 const diamond=new THREE.Mesh(new THREE.OctahedronGeometry(.245),gold);
 root.add(diamond);
 const marks=Array.from({length:7},()=>{
  const g=new THREE.Group();root.add(g);
  for(const s of [-1,1]){
   const bar=new THREE.Mesh(new THREE.BoxGeometry(.32,.048,.115),gold);
   bar.rotation.y=s*.68;bar.position.x=.116*s;g.add(bar);
  }
  return g;
 });
 const local=new Map(farm.targets.map(t=>[t.id,t]));
 function target(id){
  if(id==='refill')return local.get('pool');
  if(id.includes('-'))return local.get(id.split('-')[1]);
  return targets.find(t=>t.id===id)??local.get('gorilla');
 }
 const right=new THREE.Vector3();
 function update(ids,player,camera){
  for(const t of targets){
   t.model.visible=ids.includes(t.id);
   if(t.model.visible)t.model.rotation.y=Math.atan2(player.x-t.x,player.z-t.z);
  }
  root.visible=ids.length>0;
  if(!root.visible)return null;
  const goal=target(ids[0]);
  diamond.position.set(goal.x,goal.id==='gorilla'?3.95:1.5,goal.z);
  diamond.rotation.y=performance.now()*.002;
  const dist=Math.hypot(goal.x-player.x,goal.z-player.z);
  const path=dist<=goal.range?[]:route(player,goal);
  marks.forEach((g,i)=>{
   const p=path[2+i*3],q=path[3+i*3]??goal;
   g.visible=!!p;
   if(p){g.position.set(p.x,.175,p.z);g.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);}
  });
  if(!camera||dist<=goal.range)return null;
  // The direction cue rotates with either gameplay camera.
  right.set(1,0,0).applyQuaternion(camera.quaternion);
  const p=path[3]??goal,dx=p.x-player.x,dz=p.z-player.z;
  return Math.atan2(dx*right.x+dz*right.z,dx*right.z-dz*right.x);
 }
 return {targets,target,update};
}
