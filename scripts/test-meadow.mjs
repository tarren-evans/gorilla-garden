import assert from 'node:assert/strict';
import {Scene, OrthographicCamera, PerspectiveCamera, Box3} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {createVegetableServices} from '../src/ui/vegetable-shop.js';

const scene=new Scene();
const w=createWorldRuntime(scene,{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true,tropicalPreview:true,junglePreview:true,finalePreview:true});
const camera=new PerspectiveCamera(),overhead=new OrthographicCamera();
const borders=()=>scene.getObjectsByProperty('name','Farm border').length;
let gables=0,animals=0;
for(let id=1;id<=15;id++){
 if(id>1){
  const next=w.prepareExpansion(id);
  assert.equal(borders(),id-1,'Prepared farms must not leak vegetation');
  assert.ok(w.commitExpansion(next,false));
 }
 assert.equal(borders(),id);
 const f=w.getLoadedFarm(id),root=f.garden.group;
 root.updateWorldMatrix(true,true);
 const {x,z}=f.tile;
 const ground=root.getObjectByName('Meadow turf');
 assert.ok(ground.material.vertexColors);
 assert.equal(root.children.filter(o=>o.name==='Split rail fence').length,3);
 const near=root.getObjectByName('Near meadow');
 assert.ok(near.getObjectByName('Grass tufts').geometry.attributes.position.count<=1650*12);
 camera.position.set(x,2,z);camera.updateMatrixWorld();
 near.update(camera);assert.ok(near.levels[0].object.visible);
 camera.position.set(x+85,2,z);camera.updateMatrixWorld();
 near.update(camera);assert.ok(!near.levels[0].object.visible);
 const envelope=new Box3().setFromObject(root.getObjectByName('Farm border'));
 assert.ok(envelope.min.x<x-12&&envelope.max.x>x+12);
 if(id===2){
  const water=f.waterStation.position;
  assert.ok(water.z<-5);
  const service=createVegetableServices({farm:f,state:{refillWater:()=>5},isEnabled:()=>true});
  assert.equal(service.targetAt(x-9,z+1),null);
  assert.ok(!w.navigation.isBlocked(x-9,z-4.33));
  assert.equal(service.transact('refill',null,x-9,z-4.33),5);
  for(let i=-11;i<=-8;i+=.25)assert.ok(!w.navigation.isBlocked(x+i,z));
 }
 if(id>=6&&id<=12){
  const lod=root.getObjectByName('Resident detail');
  lod.update(camera);assert.ok(!lod.levels[0].object.visible);
  overhead.position.set(x+25,32,z+36);overhead.updateMatrixWorld();
  lod.update(overhead);assert.ok(lod.levels[0].object.visible);
  for(const r of f.residents.values()){
   assert.ok(r.group.getObjectByName('Soft contact'));animals++;
  }
 }
 root.traverse(m=>{
  if(!m.isMesh)return;
  if(m.isMesh&&m.geometry.type==='BoxGeometry'){
   assert.notEqual(m.material.map?.name,'garden-petal','Square petals in farm '+id);
   assert(![0x398a43,0xf3dc72,0xe8a6cf].includes(m.material.color?.getHex()),'Legacy block flowers in farm '+id);
  }
  if(m.name==='Timber gable')gables++;
  if(m.material.map?.name==='garden-water')assert.ok(m.material.transparent&&!m.material.depthWrite);
  if(!m.geometry.attributes.uv)return;
  assert.ok(m.geometry.attributes.uv.array.every(Number.isFinite),id+' '+m.name);
 });
}
for(const id of [2,3])assert.equal(w.getLoadedFarm(id).garden.group.getObjectByName('Corner wildflowers').count,120);
assert.equal(animals,42);
assert.equal(gables,7);
for(let id=2;id<=13;id++){
 const farm=w.getLoadedFarm(id);
 assert.equal(farm.shop.userData.sellingCrate,true);
 const p=farm.shop.getWorldPosition(farm.shop.position.clone());
 assert(w.navigation.isBlocked(p.x,p.z));
 const a=id===2?{x:0,z:-5.8}:farm.layout?.approaches?.shop??farm.level.stations.shop;
 const x=farm.tile.x+a.x,z=farm.tile.z+a.z;
 assert(!w.navigation.isBlocked(x,z),'Approach to crate '+id);
 assert(Math.hypot(p.x-x,p.z-z)<2.3,'Crate within reach '+id);
}
assert.ok(scene.getObjectByName('Countryside ponds and stream').material.transparent);
assert.equal(scene.getObjectByName('mud-surface').material.map.name,'garden-mud');
console.log('PASS staged borders, tuft budget, refill, 7 shelter gables, 42 animal shadows, overhead visibility and water');
