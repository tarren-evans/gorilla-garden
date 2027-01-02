import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {fieldNotes,catchFish,sturgeonDue} from '../src/gameplay/field-notes.js';
import {createFarmingState,VEGETABLE_PLOTS} from '../src/gameplay/farming.js';

const scene=new Scene(),w=createWorldRuntime(scene),p=w.player.position,house=w.homestead.userData.house;
const nav=w.navigation;
for(const z of [-49,-58.5]){
 p.set(60,0,z);w.update(.3);
 const door=house.doors.find(d=>Math.abs(d.z-49-z)<2);
 assert.equal(door.open,1);
 {
  assert.equal(door.leaves[0].rotation.y,Math.PI/2);
  assert.equal(door.leaves[1].rotation.y,-Math.PI/2);
  assert.equal(door.leaves[1].position.x,1.02);
 }
 p.z=-53.8;w.update(.3);
 assert.equal(door.open,0);
 assert.equal(Math.abs(door.leaves[0].rotation.y),0);
}
assert(Math.abs(nav.move(60,-47,0,-12).z+59)<.001);
for(const x of [57,63])for(const z of [-50.62,-56.98])assert(nav.isBlocked(x,z));
for(const [x,z,id] of [[58,-55,'bed'],[62,-54.75,'kitchen'],[63,-52.7,'dresser'],[58.7,-55.15,'hearth']]){
 p.set(x,0,z);w.update(.1);
 assert(!nav.isBlocked(x,z));
 assert.equal(house.station(p),id);
}
const notes=fieldNotes();
for(let i=0;i<4;i++)catchFish(notes,null,()=>.1);
assert(sturgeonDue(notes));
p.set(6,0,-19);
const play=w.playground,events=[];
w.onSound(id=>events.push(id));
play.onCatch(big=>catchFish(notes,'Fiona',()=>.8,big),()=>sturgeonDue(notes));
assert(play.act());assert(play.act());w.update(2.2);
for(let i=1;i<=3;i++){
 assert.equal(play.describe().label,'Reel! '+i+'/3');
 assert(play.act());
 if(i<3){
  assert(!play.act());assert.equal(notes.fish[4].count,0);
  w.update(1.25);
 }
}
assert.equal(notes.fish[4].count,1);
assert(notes.fish[4].best>120);
assert.deepEqual(fieldNotes(notes),notes);
assert(scene.getObjectByName('Sturgeon scutes').visible);
for(let i=0;i<370;i++)w.update(.1);
assert(events.includes('geese')&&events.includes('salmon'));
const state=createFarmingState(['a'],3,Math.random,VEGETABLE_PLOTS,true,...Array(13).fill(()=>true));
state.enableBerryPreview();state.developerTick({seeds:true,vegetables:true});
assert(state.plant('a'));
assert(state.plantVegetable(Object.keys(VEGETABLE_PLOTS)[0]));
for(const farm of [state.berryGameplay,state.orchardGameplay,state.pumpkinGameplay,state.tropicalGameplay]){
 for(const b of farm.snapshot())assert(farm.plant(b.id));
}
const rabbit=state.rabbitGameplay;
assert(rabbit.plant(rabbit.snapshot().plots[0].id));
const before=state.snapshot().water;
assert(state.rain()>6);assert.equal(state.rain(),0);
assert.equal(state.snapshot().water,before);
assert.equal(state.getPlot('a').stage,'sprout');
assert.equal(rabbit.snapshot().plots[0].stage,'sprout');
console.log('PASS walk-through, stations, doors, sturgeon, wildlife and rain');
