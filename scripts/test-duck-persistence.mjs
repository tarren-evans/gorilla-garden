import assert from 'node:assert/strict';
import {createFarmingState,validateAdventureFarming,validateDuckSave} from '../src/gameplay/farming.js';
import {CHICKEN_RESIDENTS} from '../src/data/chicken-residents.js';
import {DUCK_RESIDENTS,DUCK_CARE} from '../src/data/duck-residents.js';
import {evaluateExpansion} from '../src/data/progression.js';
import {renewableExpansionMarkup} from '../src/ui/farm-shop.js';
import {createAdventureStore,getSaveKeys,getOfflineSeconds} from '../src/data/adventure-save.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';
import {DUCK_COLLECTION_CATALOG} from '../src/data/duck-collections.js';
import {createLiveCollections,createDiscoveryTracker} from '../src/data/collections.js';
let owned=false,now=1000,fail=false;
const farms=[1,2,3,4,5,6],next=[...farms,7],ids=DUCK_RESIDENTS.map(r=>r.id),chickens=CHICKEN_RESIDENTS.map(r=>r.id);
const create=()=>createFarmingState(['test'],3,()=>0,{},false,()=>true,()=>true,()=>true,()=>true,()=>owned);
const state=create(),memory=createMemoryStorage(),storage={getItem:memory.getItem,removeItem:memory.removeItem,setItem(k,v){if(fail&&k===getSaveKeys().primary)throw Error('write failure');memory.setItem(k,v);}};
const payload=(farming,unlockedFarms,collections={unseen:[]})=>({farming,unlockedFarms,collections,player:{x:90,z:30},camera:{mode:'overhead',yaw:0,pitch:0}});
const store=createAdventureStore({storage,now:()=>now,validate:d=>validateAdventureFarming(d,['test'])});
assert.equal(state.developerTick({credits:true}),false);
// Real transactions against the existing common ledger.
for(let i=0;i<5;i++){state.refillWater();assert.equal(state.plant('test'),true);assert.equal(state.waterPlot('test'),true);state.update(86400);assert.equal(state.harvest('test'),true);assert.equal(state.sellGoldenCarrots(1),100);}
for(let i=0;i<20;i++){const id=chickens[i%6];assert.equal(state.chickenGameplay.transact('buyFeed',1),5);state.refillWater();assert.equal(state.chickenGameplay.care(id),true);state.update(60);assert.equal(state.chickenGameplay.collect(id),true);assert.equal(state.chickenGameplay.transact('sellProduce',1),12);}
const legacy=state.exportSave();assert.equal(legacy.duck,undefined);assert.equal(store.save(payload(legacy,farms)),true);
assert.equal(state.duckGameplay.transact('buyFeed',1),0);
for(const [eggs,coins,eligible] of [[19,450,false],[20,449,false],[20,450,true]]){
    const status=evaluateExpansion(6,{eggs},coins,true,false);assert.equal(status.eligible,eligible);
    const markup=renewableExpansionMarkup(status,false,false,true);assert.match(markup,/Next Farm: Duck Pond/);
    assert.equal(/data-duck-unlock disabled/.test(markup),!eligible);
}
assert.match(renewableExpansionMarkup(evaluateExpansion(6,{eggs:20},450,true,true),false,false,true),/Already Unlocked/);
assert.match(renewableExpansionMarkup(evaluateExpansion(7,{duckEggs:25},550,true,false),false,false,false,true),/Rabbit Garden/);
assert.match(renewableExpansionMarkup(evaluateExpansion(7,{duckEggs:25},550,true,false),false,false,false,true),/data-rabbit-unlock/);
assert.equal(state.spendExpansion(450),true);
let candidate=state.exportSave({duckUnlocked:true});assert.equal(validateDuckSave(candidate.duck,true),true);
fail=true;assert.equal(store.save(payload(candidate,next)),false);fail=false;
assert.equal(state.restoreSave(legacy),true);assert.deepEqual(state.exportSave(),legacy);
assert.deepEqual(store.load().data.unlockedFarms,farms);
assert.equal(state.spendExpansion(450),true);candidate=state.exportSave({duckUnlocked:true});
assert.equal(store.save(payload(candidate,next)),true);owned=true;
assert.equal(state.duckGameplay.transact('buyFeed',6),42);state.refillWater();
assert.equal(state.duckGameplay.care(ids[0]),true);state.update(30);assert.equal(state.duckGameplay.care(ids[1]),true);
assert.equal(store.save(payload(state.exportSave(),next)),true);now+=60000;
const record=store.load().data,restored=create();
assert.equal(restored.restoreSave(record.farming,getOfflineSeconds(record.savedAt,now)),true);
assert.equal(restored.duckGameplay.getResident(ids[0]).stage,'ready');
assert.equal(restored.duckGameplay.getResident(ids[1]).stage,'growing');
assert.equal(restored.duckGameplay.collect(ids[0]),true);
const tracker=createDiscoveryTracker(null,restored.exportSave,restored.duckCounts,DUCK_COLLECTION_CATALOG);
tracker.record({key:'animal:duckEgg'});tracker.record({key:'animal:duckEgg'});assert.deepEqual(tracker.getUnseen(),['animal:duckEgg']);
assert.equal(restored.duckGameplay.transact('sellProduce',1),18);
assert.equal(restored.duckGameplay.care(ids[0]),true);
assert.equal(store.save(payload(restored.exportSave(),next,tracker.exportSave())),true);
now+=90000;const again=store.load().data,final=create();
assert.equal(final.restoreSave(again.farming,getOfflineSeconds(again.savedAt,now)),true);
assert.equal(final.duckGameplay.collect(ids[0]),true);assert.equal(final.duckGameplay.collect(ids[1]),true);
assert.deepEqual(final.duckStock(),{feed:3,produce:2,collected:3,sold:1});
assert.equal(final.chickenStock().collected,20);
const live=createLiveCollections({readFarming:final.exportSave,readUnlockedFarms:()=>next,readCounts:()=>({...final.chickenCounts(),...final.duckCounts()}),catalog:DUCK_COLLECTION_CATALOG});
assert.equal(live.getEntries().find(e=>e.id==='duckEgg').count,3);assert.equal(live.getEntries().find(e=>e.id==='egg').count,20);
assert.deepEqual(createDiscoveryTracker(again.collections,final.exportSave,final.duckCounts,DUCK_COLLECTION_CATALOG).getUnseen(),['animal:duckEgg']);
assert.equal(final.snapshot().coins,25+final.snapshot().totalEarned-final.snapshot().totalSpent);
assert.equal(validateAdventureFarming(payload(legacy,next),['test']),false);
assert.equal(validateAdventureFarming(payload(again.farming,farms),['test']),false);
assert.equal(validateAdventureFarming(payload(again.farming,[...next,8]),['test']),false);
for(const mutate of [s=>s.duck.residents.pop(),s=>s.duck.residents[1]=s.duck.residents[0],s=>s.duck.residents[0].id='unknown',s=>s.duck.residents[0].stage='dead',s=>s.duck.residents[0].elapsed=-1,s=>s.duck.inventory.feed=100,s=>s.duck.inventory.produce=999,s=>s.duck.inventory.sold=-1]){
    const bad=structuredClone(again.farming);mutate(bad);const before=final.exportSave();
    assert.equal(final.restoreSave(bad),false);assert.deepEqual(final.exportSave(),before);assert.equal(store.save(payload(bad,next)),false);
}
assert.equal(DUCK_CARE.cycleSeconds,90);
console.log('Duck normal Adventure: actual chicken egg and credit progression, atomic ownership purchase, legacy saves, offline repeat cycles, discovery and malformed rejection PASS');
