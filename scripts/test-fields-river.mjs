import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {homeX,homeZ,lane,bridgeX} from '../src/world/homestead-layout.js';
import {createFarmingState} from '../src/gameplay/farming.js';
const scene=new Scene();
const world=createWorldRuntime(scene,{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true,tropicalPreview:true,junglePreview:true,finalePreview:true});
const find=name=>scene.getObjectByName(name);
const field=id=>find('Future farm '+id);
const types=new Set();
for(let id=2;id<=15;id++){
 types.add(field(id).userData.crop);
 field(id).traverse(n=>{
  if(n.isMesh)assert(n.geometry.attributes.position.array.every(Number.isFinite));
  if(n.isInstancedMesh)assert(n.instanceMatrix.array.every(Number.isFinite));
 });
}
assert.deepEqual([...types].sort(),['corn','sunflower']);
const river=find('Hilltop river').material.map;
const pond=find('Countryside ponds and stream').material.map;
const falls=find('Spring cascade').material.map;
const lake=find('Lake and headwater').material.map;
const ripples=find('Downstream ripples');
const fish=find('Leaping salmon');
world.update(.05);
const x=ripples.instanceMatrix.array[12];
assert(fish.visible);
world.update(.1);
assert(x<ripples.instanceMatrix.array[12]);
assert(river.offset.x<0&&lake.offset.x<0&&falls.offset.x>0&&pond.offset.x===0);
world.update(1);
assert(!fish.visible);
const path=[{x:homeX,z:homeZ+2.5},...lane.slice().reverse(),{x:bridgeX,z:-10}];
for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i];
 const steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.08);
 for(let j=0;j<=steps;j++){
  assert(!world.navigation.isBlocked(a.x+(b.x-a.x)*j/steps,a.z+(b.z-a.z)*j/steps));
 }
}
assert(world.navigation.isBlocked(30,0));
const state=createFarmingState(world.firstFarm.garden.plots.map(p=>p.id),15);
const before=state.snapshot().coins;
const dogs=world.dogs;
dogs.search([]);
function meet(name){
 const pos=find(name).position;
 assert(!world.navigation.isBlocked(pos.x,pos.z),name);
 world.player.position.copy(pos);
 world.update(.05);
 assert.equal(dogs.nearest(),name);
 assert.equal(state.friendGift(dogs,name),5);
 assert.equal(dogs.walking,name);
 assert.equal(state.friendGift(dogs,name),0);
}
meet('Rue');
meet('Oakland');
assert.equal(world.commitExpansion(null),false);
assert(field(2));
for(let id=2;id<=15;id++){
 const prepared=world.prepareExpansion(id);
 assert(field(id));
 assert(world.commitExpansion(prepared,id===15));
 assert(!world.commitExpansion(prepared));
 assert(!field(id));
 if(id<15)assert(field(id+1));
 if(id===3)meet('Ziggy');
 if(id===4)meet('Fiona');
 if(id===6)meet('Kona');
}
assert.equal(state.snapshot().coins,before+25);
assert.equal(dogs.friends.length,5);
console.log('Fields, river, welcome route and five dog rewards PASS');
