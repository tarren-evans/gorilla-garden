import assert from 'node:assert/strict';
import * as T from 'three';
import {familySlots} from '../src/data/family.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';
import {farmerProfile} from '../src/data/farmer-profile.js';
import {fieldNotes,catchFish,growthBonus} from '../src/gameplay/field-notes.js';
import {createWorldRuntime} from '../src/world/runtime.js';
import {createRoute} from '../src/world/quest-trail.js';
import {sunGarden} from '../src/world/sun-garden.js';
import {fishingCamera} from '../src/player/fishing-camera.js';
import {createWeather} from '../src/world/seasons.js';
import {createCountrysideSky} from '../src/world/countryside-sky.js';

const storage=createMemoryStorage();
Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true});
const first=familySlots();
assert(!first.select(4));
for(let i=1;i<=3;i++){
 assert(first.select(i));const slot=familySlots();
 assert.equal(slot.active,i);
 assert.equal(slot.storage.getItem('gorilla-garden:adventure:v1'),null);
 slot.storage.setItem('gorilla-garden:adventure:v1',JSON.stringify({unlockedFarms:Array(i).fill(1)}));
 farmerProfile(slot.storage).save({style:'classic',names:{classic:'Farmer '+i}});
}
assert.equal(JSON.parse(first.storage.getItem('gorilla-garden:adventure:v1')).unlockedFarms.length,1);
assert.deepEqual(first.cards().map(c=>c.name),['Farmer 1','Farmer 2','Farmer 3']);
assert(!familySlots(createMemoryStorage()).select(2));
const notes=fieldNotes({hearts:[9,-1],beds:[2,1,3]});
for(let i=0;i<4;i++)assert.equal(catchFish(notes,'Fiona',()=>.2).id,i);
assert.deepEqual(fieldNotes(JSON.parse(JSON.stringify(notes))),notes);
assert(growthBonus(notes,'Ziggy').animals>1);
assert(growthBonus(notes,'Rue').plants>1);
const scene=new T.Scene(),world=createWorldRuntime(scene,{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true,tropicalPreview:true,junglePreview:true,finalePreview:true});
const nav=world.navigation,route=createRoute(nav);
for(let i=2;i<=15;i++)world.commitExpansion(world.prepareExpansion(i),false);
for(const t of world.tiles)assert(route({x:60,z:-46.5},{...t,range:4},1500).length>0,'Farm '+t.id);
const helper=sunGarden(world,notes);
world.player.position.set(60,4.6,-62);
helper.update(.1);helper.wave();
assert(scene.getObjectByName('Friendship garden').visible);
const sky=createCountrysideSky(scene);
const weather=createWeather(scene,sky,new T.DirectionalLight(),new T.HemisphereLight(),world.player);
for(let i=0;i<1000;i++)weather.update(.1);
assert(weather.raining);
const blend=fishingCamera(),to=new T.PerspectiveCamera(59,1.78,.045,115);
to.position.set(6.45,2.2,-19.51);to.lookAt(9.74,1.44,-19.2);
for(const from of [new T.OrthographicCamera(-20,20,10,-10,.1,150),new T.PerspectiveCamera(60,1.78,.08,150)]){
 from.position.set(31,32,17);from.lookAt(6,0,-19);
 assert.equal(blend(from,to,0),from);assert.equal(blend(from,to,1),to);
 for(let i=1;i<50;i++){
  const c=blend(from,to,i/50);
  assert(c.projectionMatrix.elements.every(Number.isFinite));
  assert(Math.abs(c.projectionMatrix.determinant())>1e-9);
 }
}
console.log('PASS independent saves, all farm routes, dog perks, fish, garden, weather and camera transitions');
