import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {createJefeFacts} from '../src/gameplay/jefe-facts.js';
import {createRoute} from '../src/world/quest-trail.js';

const scene=new Scene();
const world=createWorldRuntime(scene,{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true,tropicalPreview:true,junglePreview:true,finalePreview:true});
const {jefe,player,navigation}=world;
const p=scene.getObjectByName('Jefe').position;
const start=p.clone();
player.position.set(60,4.6,-46.5);
for(let i=0;i<100;i++)jefe.update(.1);
assert(p.equals(start));
player.position.set(7,.1,-8.5);
assert(jefe.nearby());
for(let i=0;i<100;i++)jefe.update(.1);
assert(p.equals(start));
player.position.set(0,.1,9);
for(let i=0;i<120;i++)jefe.update(.1);
assert(p.distanceTo(start)>3);
const facts=createJefeFacts(()=>.3);
for(let id=1;id<=15;id++){
 if(id>1)assert(world.commitExpansion(world.prepareExpansion(id),false));
 const deck=Array.from({length:10},()=>facts(id));
 assert.equal(new Set(deck).size,10);
 assert(deck.every(f=>typeof f==='string'&&f.length<115));
 const tile=world.getFarmStatus(id).tile;
 player.position.set(tile.x+6,.1,tile.z-7);
 for(let step=0;step<1200;step++){
  const old=p.clone();
  jefe.update(.1);
  assert(old.distanceTo(p)<.16);
  assert(!navigation.isBlocked(p.x,p.z));
  if(Math.abs(p.x-tile.x)<10&&Math.abs(p.z-tile.z)<10)break;
  assert(step<1199,'stuck on the way to '+id+' at '+p.toArray());
 }
}
const goal={x:7,z:-7,range:1.5};
const route=createRoute(navigation);
assert.equal(route(p,goal,1100,100),null);
const full=createRoute(navigation)(p,goal,1100);
assert(full.length>0);
assert.deepEqual(route(p,goal,1100),full);
console.log('PASS Jefe patrol, conversations, farm facts and incremental paths across 15 farms');
import {elevation} from '../src/world/homestead-layout.js';
for(const [x,z] of [[60,-40],[30,-31],[7,-7]]){
 jefe.setNight(true);
 p.set(x,4.6,z);
 jefe.setNight(false);
 assert.equal(p.y,.1+elevation(x,z));
}
console.log('PASS Jefe dawn height on hill, slope and farm');
