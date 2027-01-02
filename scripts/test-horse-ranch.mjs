import {earnCarrotCredits} from './carrot-funding.mjs';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {createFarmingState,validateAdventureFarming} from '../src/gameplay/farming.js';
import {evaluateExpansion} from '../src/data/progression.js';
import {dairyShopMarkup} from '../src/ui/dairy-shop.js';
import {horseShopMarkup} from '../src/ui/horse-shop.js';
import {HORSE_COLLECTION_CATALOG} from '../src/data/horse-collections.js';
import {createAdventureStore,getOfflineSeconds,getSaveKeys} from '../src/data/adventure-save.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';

const w=createWorldRuntime(new Scene(),{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true});
const owned=()=>w.getLoadedFarmIds();
for(let i=2;i<=11;i++){
 assert.equal(w.prepareExpansion(12),null);
 assert.ok(w.commitExpansion(w.prepareExpansion(i),false));
}
assert.ok(w.navigation.isBlocked(15,60));
const plots=['bed'],make=()=>createFarmingState(plots,3,()=>0,{},false,...Array.from({length:10},(_,i)=>()=>owned().includes(i+3)));
const a=make(),memory=createMemoryStorage();
let fail=false;
const store=createAdventureStore({storage:{...memory,setItem(k,v){if(fail&&k===getSaveKeys().primary)throw Error('full');memory.setItem(k,v)}},now:()=>1000,validate:data=>validateAdventureFarming(data,plots)});
const payload=(farming,unlockedFarms=owned())=>({unlockedFarms,farming,collections:{unseen:[]},player:{x:0,z:60},camera:{mode:'overhead',yaw:0,pitch:0}});
earnCarrotCredits(a,'bed',1200);
assert.equal(a.horseGameplay.transact('buyFeed',1),0);
assert.equal(a.horseGameplay.brush('sunny'),0);
for(let i=0;i<30;i++){
 a.refillWater();a.dairyGameplay.transact('buyFeed',1);assert.ok(a.dairyGameplay.care('clover'));a.update(120);
 assert.ok(a.dairyGameplay.collect('clover'));a.dairyGameplay.transact('sellProduce',1);
}
assert.equal(a.dairyStock().collected,30);
for(const [milk,coins,eligible] of [[29,600,false],[30,599,false],[30,600,true]]){
 const status=evaluateExpansion(11,{milk},coins,true,false);
 assert.equal(status.eligible,eligible);
 assert.equal(dairyShopMarkup(a.dairyStock(),a.snapshot(),status).includes('data-horse-unlock disabled'),!eligible);
}
const legacy=a.exportSave();
assert.ok(store.save(payload(legacy)));
const prepared=w.prepareExpansion(12);
for(fail of [true,false]){
 assert.ok(a.spendExpansion(600));
 const candidate=a.exportSave({horseUnlocked:true});
 assert.equal(validateAdventureFarming(payload(candidate),plots),false);
 assert.equal(store.save(payload(candidate,[...owned(),12])),!fail);
 if(fail){assert.ok(a.restoreSave(legacy));assert.deepEqual(a.exportSave(),legacy);assert.deepEqual(store.load().data.farming,legacy);}
}
assert.ok(w.commitExpansion(prepared,true));
for(let i=0;i<20;i++)w.update(.1);
assert.equal(w.prepareExpansion(13),null);
assert.ok(w.navigation.isBlocked(30,45));
for(const [x,end] of [[10,20],[20,10]])assert.ok(Math.abs(w.navigation.move(x,60,end-x,0).x-end)<.01);
const farm=w.getLoadedFarm(12);
assert.deepEqual(farm.layout.openings,{west:2});
for(const {x,z} of Object.values(farm.layout.approaches))assert.equal(w.navigation.isBlocked(x+30,z+60),false);
assert.equal(farm.residents.size,6);
const stalls=new Set();
for(let i=0;i<960;i++){
 assert.ok(farm.updateHorseVisuals(.25));
 for(const r of farm.residents.values())if(r.resting)stalls.add(r.group.position.x);
}
assert.equal(stalls.size,6);
const coins=a.snapshot().coins;
for(let cycle=0;cycle<6;cycle++){
 assert.equal(a.horseGameplay.transact('buyFeed',6),72);
 for(const {id} of a.horseGameplay.getResidents()){
  if(!a.snapshot().water)a.refillWater();
  assert.ok(a.horseGameplay.care(id));assert.ok(!a.horseGameplay.care(id));
 }
 a.update(119);assert.equal(a.horseGameplay.brush('sunny'),0);
 a.update(getOfflineSeconds(1000,86401000));
 for(const {id} of a.horseGameplay.getResidents()){
  assert.equal(a.horseGameplay.brush(id),1);
  assert.equal(a.horseGameplay.brush(id),2);
 }
 assert.equal(a.horseStock().produce,0);
 assert.ok(store.save(payload(a.exportSave())));
 const b=make();assert.ok(b.restoreSave(store.load().data.farming));
 for(const {id} of b.horseGameplay.getResidents()){
  assert.equal(b.horseGameplay.progress(id),2);
  assert.equal(b.horseGameplay.brush(id),3);assert.equal(b.horseGameplay.brush(id),0);
  assert.ok(farm.showBrush(id));farm.updateHorseVisuals(.1);
  assert.ok(farm.residents.get(id).group.getObjectByName('grooming-brush').visible);
 }
 assert.equal(b.horseGameplay.transact('sellProduce',7),0);
 assert.equal(b.horseGameplay.transact('sellProduce',6),216);
 assert.ok(a.restoreSave(b.exportSave()));
}
assert.equal(a.snapshot().coins,coins+864);
assert.equal(a.horseCounts()['animal:horseHair'],36);
assert.ok(HORSE_COLLECTION_CATALOG.some(e=>e.key==='animal:horseHair'&&e.implemented));
assert.match(horseShopMarkup(a.horseStock(),a.snapshot()),/Horse Hair Bundles/);
for(const bad of [1,3,-1,1.5,null]){
 const corrupt=a.exportSave();corrupt.horse.strokes.sunny=bad;
 assert.ok(!validateAdventureFarming(payload(corrupt),plots));
}
console.log('Horse Ranch gate, stable, travel, rollback, grooming, persistence, repeat sales PASS');
