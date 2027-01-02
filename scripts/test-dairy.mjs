import {earnCarrotCredits} from './carrot-funding.mjs';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {createFarmingState,validateAdventureFarming} from '../src/gameplay/farming.js';
import {evaluateExpansion} from '../src/data/progression.js';
import {pigShopMarkup} from '../src/ui/pig-shop.js';
import {dairyShopMarkup} from '../src/ui/dairy-shop.js';
import {DAIRY_COLLECTION_CATALOG} from '../src/data/dairy-collections.js';
import {createAdventureStore,getOfflineSeconds} from '../src/data/adventure-save.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';

const world=createWorldRuntime(new Scene(),{sheepPreview:true,pigPreview:true,dairyPreview:true});
const owned=()=>world.getLoadedFarmIds();
for(let i=2;i<=10;i++){
 assert.equal(world.prepareExpansion(11),null);
 assert.ok(world.commitExpansion(world.prepareExpansion(i),false));
}
assert.ok(world.navigation.isBlocked(0,45));
const plots=['bed'],make=()=>createFarmingState(plots,3,()=>0,{},false,...Array.from({length:9},(_,i)=>()=>owned().includes(i+3)));
const a=make();
const memory=createMemoryStorage();
let fail=false;
const store=createAdventureStore({storage:{...memory,setItem(k,v){if(fail)throw Error('full');memory.setItem(k,v)}},now:()=>1000,validate:data=>validateAdventureFarming(data,plots)});
const payload=(farming,unlockedFarms=owned())=>({unlockedFarms,farming,collections:{unseen:[]},player:{x:0,z:30},camera:{mode:'overhead',yaw:0,pitch:0}});
earnCarrotCredits(a,'bed',1200);
assert.equal(a.dairyGameplay.transact('buyFeed',1),0);
for(let i=0;i<30;i++){
 a.refillWater();a.pigGameplay.transact('buyFeed',1);assert.ok(a.pigGameplay.care('poppy'));a.update(90);
 assert.ok(a.pigGameplay.collect('poppy'));a.pigGameplay.transact('sellProduce',1);
}
assert.equal(a.pigStock().collected,30);
for(const [count,coins,eligible] of [[29,350,false],[30,349,false],[30,350,true]]){
 const status=evaluateExpansion(10,{pigCare:count},coins,true,false);
 assert.equal(status.eligible,eligible);
 assert.equal(pigShopMarkup(a.pigStock(),a.snapshot(),status).includes('data-dairy-unlock disabled'),!eligible);
}
const legacy=a.exportSave();
assert.ok(store.save(payload(legacy)));
const prepared=world.prepareExpansion(11);
for(fail of [true,false]){
 assert.ok(a.spendExpansion(350));
 const candidate=a.exportSave({dairyUnlocked:true});
 assert.equal(validateAdventureFarming(payload(candidate),plots),false);
 assert.equal(store.save(payload(candidate,[...owned(),11])),!fail);
 if(fail){assert.ok(a.restoreSave(legacy));assert.deepEqual(a.exportSave(),legacy);assert.deepEqual(store.load().data.farming,legacy);}
}
assert.ok(world.commitExpansion(prepared,true));
for(let i=0;i<20;i++)world.update(.1);
assert.equal(world.prepareExpansion(12),null);
for(const [z,end] of [[40,50],[50,40]])assert.ok(Math.abs(world.navigation.move(0,z,0,end-z).z-end)<.01);
const farm=world.getLoadedFarm(11);
assert.deepEqual(farm.layout.openings,{north:2});
for(const {x,z} of Object.values(farm.layout.approaches))assert.equal(world.navigation.isBlocked(x,z+60),false);
assert.equal(farm.residents.size,6);
for(let i=0;i<960;i++)assert.ok(farm.updateDairyVisuals(.25));
const coins=a.snapshot().coins;
for(let cycle=0;cycle<5;cycle++){
 assert.equal(a.dairyGameplay.transact('buyFeed',6),60);
 for(const {id} of a.dairyGameplay.getResidents()){
  if(!a.snapshot().water)a.refillWater();
  assert.ok(a.dairyGameplay.care(id));assert.ok(!a.dairyGameplay.care(id));
 }
 a.update(119);assert.ok(!a.dairyGameplay.collect('clover'));
 assert.ok(store.save(payload(a.exportSave())));
 const b=make();assert.ok(b.restoreSave(store.load().data.farming));
 b.update(getOfflineSeconds(1000,86401000));
 for(const {id} of b.dairyGameplay.getResidents()){
  assert.ok(b.dairyGameplay.collect(id));assert.ok(!b.dairyGameplay.collect(id));
 }
 assert.equal(b.dairyGameplay.transact('sellProduce',6),180);
 assert.ok(a.restoreSave(b.exportSave()));
}
assert.equal(a.snapshot().coins,coins+600);
assert.equal(a.dairyCounts()['animal:milk'],30);
assert.ok(DAIRY_COLLECTION_CATALOG.some(e=>e.key==='animal:milk'&&e.implemented));
assert.match(dairyShopMarkup(a.dairyStock(),a.snapshot()),/horse hair bundles/);
const corrupt=a.exportSave();corrupt.dairy.inventory.produce++;
assert.ok(!validateAdventureFarming(payload(corrupt),plots));
console.log('Dairy gate, navigation, saves, herd, milk and economy PASS');
