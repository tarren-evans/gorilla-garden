import {clueStone,muddyTrail} from './clue-stone.js';
import * as THREE from 'three';
import {getFarmTile} from './registry.js';
import {getFarmDefinition} from '../data/farms.js';
import {getLevelConfig} from '../data/levels.js';
import {farmFenceOpenings} from './fence-layout.js';
import {createGarden} from './garden.js';
import {getGardenMaterial} from './materials.js';
import {box,sign,groupAt} from './pasture-props.js';
import {JUNGLE_CLUES} from '../gameplay/jungle-clues.js';

const round=new THREE.SphereGeometry(1,12,8);
const trunk=new THREE.CylinderGeometry(.76,1,1,9);
const stone=new THREE.DodecahedronGeometry(1);
const gem=new THREE.OctahedronGeometry(.18);
const gold=new THREE.MeshBasicMaterial({color:0xffdf55});
const peel=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
 new THREE.Vector3(0,.24,0),new THREE.Vector3(.44,-.12,0),new THREE.Vector3(.73,.16,0)),9,.09,6,false);
function shape(g,geo,color,x,y,z,w,h,d,surface=null){
 const m=new THREE.Mesh(geo,getGardenMaterial(color,surface));
 m.scale.set(w,h,d);m.position.set(x,y,z);g.add(m);return m;
}
function leaves(g,y,n,r,tilt){
 for(let j=0;j<n;j++){
  const a=j*2*Math.PI/n;
  const m=shape(g,round,[0x19724a,0x529732,0x34884b][j%3],r*.44*Math.cos(a),y,r*.44*Math.sin(a),r*.62,.085,r*.18,'leaf');
  m.rotation.order='YXZ';m.rotation.y=-a;m.rotation.z=tilt+.1*(j%3);
 }
}
// Batch rigid leaves and blossoms in parent coordinates. The three
// revived flower beds keep independent visibility and growth transforms.
export function batchPlants(root){
 const parts=new Map();
 root.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert();
 for(const cluster of root.children){
  if(!/^(jungle-tree-|grove-|bloom$)/.test(cluster.name))continue;
  cluster.traverse(m=>{
   if(!m.isMesh)return;
   const key=m.geometry.uuid+':'+m.material.uuid;
   if(!parts.has(key))parts.set(key,[]);
   parts.get(key).push(m);
  });
 }
 for(const meshes of parts.values()){
  const batch=new THREE.InstancedMesh(meshes[0].geometry,meshes[0].material,meshes.length);
  batch.name='Garden foliage';
  meshes.forEach((m,i)=>{
   batch.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
   m.removeFromParent();
  });
  batch.computeBoundingSphere();
  root.add(batch);
 }
}
export function flowers(g,x,z,color){
 for(let i=0;i<3;i++){
  const stem=groupAt(g,{id:'bloom',x:x+i*.38,z:z+Math.sin(i)*.25});
  leaves(stem,.29,5,.46,.44);
  for(let j=0;j<5;j++){
   const a=j*Math.PI*.4;
   shape(stem,round,color,.13*Math.cos(a),.58,.13*Math.sin(a),.12,.075,.12);
  }
  shape(stem,round,0xffdb53,0,.64,0,.087,.08,.087);
 }
}
export function tree(g,i){
 const h=3.15+(i%4)*.43;
 shape(g,trunk,0x855036,0,h/2,0,.39,h,.39,'bark');
 if(i%3===0){
  leaves(g,h,10,2.05,-.38);leaves(g,h+.15,6,1.43,.35);
 }else{
  for(let j=0;j<3;j++){
   const a=j*2.1;
   shape(g,stone,[0x216537,0x317f41,0x449744][j],.54*Math.cos(a),h+j*.36,.54*Math.sin(a),1.36,1.1,1.25,'canopy');
  }
  for(const x of [-.74,.65])shape(g,trunk,0x52823d,x,h-.65,.35,.047,1.7,.047).rotation.z=x*.12;
 }
 leaves(g,.38,7,.97,.38);
}
function drawClue(g,id){
 if(id==='prints')return muddyTrail(g);
 if(id==='peel'){
  shape(g,trunk,0xffd12c,0,.41,0,.137,.54,.13).rotation.z=-.25;
  shape(g,round,0x85512d,.07,.7,0,.095,.055,.1);
  for(let i=0;i<3;i++)shape(g,peel,0xffdc33,0,.05,0,1,1,1).rotation.y=i*2.094;
  return 1.08;
 }
 if(id==='hand')return clueStone(g,false);
 if(id==='nest'){
  shape(g,round,0x925935,0,.15,0,1.05,.19,.94,'wood');
  for(let i=0;i<13;i++){
   const a=i*2*Math.PI/13;
   const m=shape(g,round,i%2?0x76a542:0x578335,.78*Math.cos(a),.32,.72*Math.sin(a),.45,.13,.21,'leaf');
   m.rotation.y=-a+1.2;
  }
  leaves(g,.25,6,.64,0);return .97;
 }
 return clueStone(g,true);
}
export function createJungleFarm(parent,{finalePreview=false}={}){
 const tile=getFarmTile(14),definition=getFarmDefinition(14),base=getLevelConfig(1);
 const level={...base,id:14,name:definition.name,world:{...base.world,plotRows:0,plotColumns:0,spawnX:0,spawnZ:0},stations:{}};
 const openings=farmFenceOpenings(14,finalePreview?[13,15]:[13],{south:0});
 const garden=createGarden(parent,level,openings),root=garden.group;
 root.name='Farm 14 - Jungle Outskirts';root.position.set(tile.x,0,tile.z);
 const obstacles=[],markers=new Map();
 function solid(id,x,z,w,d){
  obstacles.push({id,minX:tile.x+x-w/2,maxX:tile.x+x+w/2,minZ:tile.z+z-d/2,maxZ:tile.z+z+d/2});
 }
 const trees=[[-10,-9],[-7.5,-9.8],[-3.2,-10],[.5,-9.6],[4,-10],[8.3,-9.8],[10.5,-7.6],
  [-10.4,-4.3],[10.7,-3.9],[-10.2,7.6],[-8.6,10],[-4.7,10],[-.6,10.4],[4.8,10],[8,10],[10.4,7.3],
  [-3.6,4.5],[3.7,-4.7],[5.1,5.4]];
 trees.forEach(([x,z],i)=>{
  const id='jungle-tree-'+i;
  tree(groupAt(root,{id,x,z}),i);solid(id,x,z,.94,.94);
 });
 for(const [x,z,c] of [[-9,5,0xff4759],[9,4,0xff8825],[-9,-6,0xffaf27],[1,-8,0xf65380],[6,9,0xffc839],[-5.6,8,0xe85d89]])flowers(root,x,z,c);
 batchPlants(root);
 const board=groupAt(root,{id:'jungle-board',x:-7.8,z:-2.8});
 for(const x of [-.94,.94])box(board,x,1,-.13,.14,1.9,.16,0x865336);
 sign(board,'GORILLA CLUES',0,1.67,0,2.58,.59);
 sign(board,'Find all five!',0,1.07,0,2.22,.47);
 solid('jungle-board',-7.8,-2.8,2.64,.34);
 for(const clue of JUNGLE_CLUES){
  const g=groupAt(root,clue);g.position.y=clue.id==='prints' ? .132 : .115;
  const h=drawClue(g,clue.id);
  if(['hand','nest','carrot'].includes(clue.id))solid(clue.id,clue.x,clue.z,2,1.65);
  const star=new THREE.Mesh(gem,gold);star.position.y=h;g.add(star);
  const check=groupAt(g,{id:'found',x:0,z:0});check.position.y=h;check.visible=false;
  shape(check,round,0x166649,0,0,0,.25,.25,.09);
  box(check,-.082,-.033,.101,.06,.16,.045,0xffffdd,null).rotation.z=.79;
  box(check,.048,.013,.101,.06,.285,.045,0xffffdd,null).rotation.z=-.67;
  markers.set(clue.id,{star,check,h});
 }
 let time=0;
 function updateClues(progress){
  for(const [id,m] of markers){
   m.check.visible=progress.has(id);m.star.visible=!m.check.visible;
  }
 }
 function animate(delta,player){
  time+=Math.min(delta,.15);
  for(const m of markers.values()){
   if(m.check.visible){
    const p=m.check.parent.position;
    m.check.rotation.order='YXZ';
    m.check.rotation.y=Math.atan2(player.x-tile.x-p.x,player.z-tile.z-p.z);
    m.check.rotation.x=-.42;
    continue;
   }
   m.star.rotation.y=time*1.8;m.star.position.y=m.h+.08*Math.sin(time*3);
  }
 }
 return {id:14,tile,definition,level,garden,obstacles,openings,markers,updateClues,animate};
}
