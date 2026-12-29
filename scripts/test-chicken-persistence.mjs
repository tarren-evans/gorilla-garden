import assert from 'node:assert/strict';
import { createFarmingState,validateChickenSave,validateAdventureFarming } from '../src/gameplay/farming.js';
import { CHICKEN_RESIDENTS,CHICKEN_CARE } from '../src/data/chicken-residents.js';
import { createAdventureStore,getSaveKeys,getOfflineSeconds } from '../src/data/adventure-save.js';
import { createMemoryStorage } from '../src/data/developer-mode.js';
import { evaluateExpansion } from '../src/data/progression.js';
import { CHICKEN_COLLECTION_CATALOG } from '../src/data/chicken-collections.js';
import { createDiscoveryTracker,createLiveCollections } from '../src/data/collections.js';
import { renewableExpansionMarkup } from '../src/ui/farm-shop.js';
let owned=false,now=1000,fail=false;
const ids=[1,2,3,4,5],next=[...ids,6],r=CHICKEN_RESIDENTS.map(x=>x.id);
const state=createFarmingState(['test'],3,()=>0,{},false,()=>true,()=>true,()=>true,()=>owned);
const backing=createMemoryStorage(),storage={getItem:backing.getItem,removeItem:backing.removeItem,setItem(k,v){if(fail&&k===getSaveKeys().primary)throw Error('write failed');backing.setItem(k,v);}};
const valid=d=>validateAdventureFarming(d,['test'],3);
const store=createAdventureStore({storage,now:()=>now,validate:valid});
const payload=(farming,unlockedFarms,collections={unseen:[]})=>({farming,unlockedFarms,collections,player:{x:120,z:0},camera:{mode:'overhead',yaw:0,pitch:0}});
// Real crop transactions, no developer credits.
for(let i=0;i<5;i++){
    assert.equal(state.plant('test'),true);assert.equal(state.waterPlot('test'),true);state.update(86400);
    assert.equal(state.harvest('test'),true);assert.equal(state.sellGoldenCarrots(1),100);
}
const corn='farm-5-plot-4';
for(let i=0;i<5;i++){
    assert.equal(state.pumpkinGameplay.transact('corn','buy'),35);
    assert.equal(state.pumpkinGameplay.interact(corn),'plant');state.refillWater();
    assert.equal(state.pumpkinGameplay.interact(corn),'water');state.update(86400);
    assert.equal(state.pumpkinGameplay.interact(corn),'harvest');
    assert.equal(state.pumpkinGameplay.transact('corn','sell',3),66);
}
assert.equal(state.pumpkinStock('corn').harvested,15);
assert.equal(state.chickenGameplay.transact('buyFeed',1),0);
const legacy=state.exportSave();
assert.equal(store.save(payload(legacy,ids)),true);
assert.equal(validateChickenSave(legacy.chicken,false),true);
assert.equal(validateChickenSave(legacy.chicken,true),false);
for(const [largeCrops,coins,eligible] of [[14,350,false],[15,349,false],[15,350,true]]){
    const status=evaluateExpansion(5,{largeCrops},coins,true,false);
    assert.equal(status.eligible,eligible);
    assert.equal(/data-chicken-unlock disabled/.test(renewableExpansionMarkup(status,false,true)),!eligible);
}
assert.match(renewableExpansionMarkup(evaluateExpansion(5,{largeCrops:15},350,true,true),false,true),/Already Unlocked/);
assert.match(renewableExpansionMarkup(evaluateExpansion(6,{eggs:20},450),false,false,true),/Duck Pond/);
assert.match(renewableExpansionMarkup(evaluateExpansion(6,{eggs:20},450),false,false,true),/data-duck-unlock/);
assert.equal(state.spendExpansion(350),true);
const pending=state.exportSave({chickenUnlocked:true});assert.equal(validateChickenSave(pending.chicken,true),true);
fail=true;assert.equal(store.save(payload(pending,next)),false);fail=false;
assert.equal(state.restoreSave(legacy),true);assert.deepEqual(state.exportSave(),legacy);
assert.deepEqual(store.load().data.unlockedFarms,ids);
assert.equal(state.spendExpansion(350),true);assert.equal(store.save(payload(state.exportSave({chickenUnlocked:true}),next)),true);
owned=true;
assert.equal(state.chickenGameplay.transact('buyFeed',6),30);
state.refillWater();
assert.equal(state.chickenGameplay.care(r[0]),true);state.update(25);
assert.equal(state.chickenGameplay.care(r[1]),true);
assert.equal(store.save(payload(state.exportSave(),next)),true);
now+=35000;
const saved=store.load().data;
const create=()=>createFarmingState(['test'],3,()=>0,{},false,()=>true,()=>true,()=>true,()=>true);
const restored=create();assert.equal(restored.restoreSave(saved.farming,getOfflineSeconds(saved.savedAt,now)),true);
assert.equal(restored.chickenGameplay.getResident(r[0]).stage,'ready');
assert.equal(restored.chickenGameplay.getResident(r[1]).stage,'growing');
assert.equal(restored.chickenGameplay.getResident(r[2]).stage,'waiting');
assert.equal(restored.chickenGameplay.collect(r[0]),true);
const tracker=createDiscoveryTracker(null,restored.exportSave,restored.chickenCounts,CHICKEN_COLLECTION_CATALOG);
tracker.record({key:'animal:egg'});tracker.record({key:'animal:egg'});
assert.deepEqual(tracker.getUnseen(),['animal:egg']);
assert.equal(restored.chickenGameplay.transact('sellProduce',1),12);
assert.equal(restored.chickenGameplay.care(r[0]),true);
assert.equal(store.save(payload(restored.exportSave(),next,tracker.exportSave())),true);
now+=60000;
const again=store.load().data,final=create();assert.equal(final.restoreSave(again.farming,getOfflineSeconds(again.savedAt,now)),true);
assert.equal(final.chickenGameplay.collect(r[0]),true);assert.equal(final.chickenGameplay.collect(r[1]),true);
assert.equal(final.chickenStock().collected,3);assert.equal(final.chickenStock().sold,1);assert.equal(final.chickenStock().produce,2);
const live=createLiveCollections({readFarming:final.exportSave,readUnlockedFarms:()=>next,readCounts:final.chickenCounts,catalog:CHICKEN_COLLECTION_CATALOG});
assert.equal(live.getEntries().find(e=>e.id==='egg').count,3);
assert.deepEqual(createDiscoveryTracker(again.collections,final.exportSave,final.chickenCounts,CHICKEN_COLLECTION_CATALOG).getUnseen(),['animal:egg']);
assert.equal(final.developerTick({credits:true}),false);
assert.equal(final.snapshot().coins,25+final.snapshot().totalEarned-final.snapshot().totalSpent);
assert.equal(validateAdventureFarming(payload(again.farming,ids),['test']),false);
assert.equal(validateAdventureFarming(payload(legacy,next),['test']),false);
assert.equal(validateAdventureFarming(payload(again.farming,[...next,7]),['test']),false);
for(const mutate of [
 s=>s.chicken.residents.pop(),s=>s.chicken.residents[1]=s.chicken.residents[0],
 s=>s.chicken.residents[0].id='unknown',s=>s.chicken.residents[0].stage='dead',
 s=>s.chicken.residents[0].elapsed=-1,s=>s.chicken.inventory.feed=100,
 s=>s.chicken.inventory.produce=999,s=>s.chicken.residents[0].stage='ready',
 s=>s.chicken.inventory.sold=-1
]){
 const bad=structuredClone(again.farming);mutate(bad);
 const before=final.exportSave();assert.equal(final.restoreSave(bad),false);assert.deepEqual(final.exportSave(),before);
 assert.equal(store.save(payload(bad,next)),false);
}
assert.equal(store.load().data.savedAt,again.savedAt);
assert.equal(CHICKEN_CARE.cycleSeconds,60);
console.log('Chicken normal Adventure: actual crop payments, failed purchase rollback, legacy saves, offline care, repeat egg collection, discovery tracking, malformed save rejection and ledger conservation PASS');
