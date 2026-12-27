import assert from 'node:assert/strict';
import { createFarmingState, validateOrchardSave,validateFarmingSave,validateBerrySave,validateVegetableSave } from '../src/gameplay/farming.js';
import { createAdventureStore,getOfflineSeconds } from '../src/data/adventure-save.js';
import { createMemoryStorage } from '../src/data/developer-mode.js';
import { evaluateExpansion } from '../src/data/progression.js';
import { orchardFarmLayout } from '../src/world/orchard-layout.js';
import { ORCHARD_COLLECTION_CATALOG } from '../src/data/orchard-collections.js';
import { createDiscoveryTracker,createLiveCollections } from '../src/data/collections.js';
const {plots}=orchardFarmLayout(), apple=plots[0].id, pear=plots[3].id;
let owned=false, now=1000;
const state=createFarmingState(['test'],3,()=>0,{},false,()=>true,()=>owned);
const validate=d=>d.unlockedFarms.length<=4 &&
 validateFarmingSave(d.farming,['test']) &&
 validateVegetableSave(d.farming.vegetables,d.unlockedFarms.includes(2)) &&
 validateBerrySave(d.farming.berries,d.unlockedFarms.includes(3)) &&
 validateOrchardSave(d.farming.orchard,d.unlockedFarms.includes(4));
const storage=createMemoryStorage();
const store=createAdventureStore({storage,now:()=>now,validate});
const payload=(farming,unlockedFarms,collections={unseen:[]})=>({farming,unlockedFarms,collections,player:{x:60,z:0},camera:{mode:'overhead',yaw:0,pitch:0}});
// Earn the credits with normal transactions, then 15 berries through five real harvests.
for(let i=0;i<3;i++){assert.equal(state.plant('test'),true);assert.equal(state.waterPlot('test'),true);state.update(86400);assert.equal(state.harvest('test'),true);assert.equal(state.sellGoldenCarrots(1),100);}
const bed='farm-3-plot-1';
assert.equal(state.berryEconomy.transact('strawberry','buy'),20);
assert.equal(state.berryGameplay.interact(bed),'plant');
for(let i=0;i<5;i++){state.refillWater();assert.equal(state.berryGameplay.interact(bed),'water');state.update(60);assert.equal(state.berryGameplay.interact(bed),'harvest');}
const legacy=state.exportSave();
assert.equal(legacy.orchard,undefined);
assert.equal(store.save(payload(legacy,[1,2,3])),true);
const old=store.load().data;
assert.equal(state.restoreSave(old.farming),true);
assert.equal(state.orchardGameplay.transact('apple','buy'),0);
assert.equal(state.developerTick({growth:true}),false);
assert.equal(evaluateExpansion(3,{berries:state.berryStock('strawberry').harvested},state.snapshot().coins).eligible,true);
assert.equal(state.spendExpansion(175),true);
// Save-before-world-commit, as the live purchase does.
const pending=state.exportSave({orchardUnlocked:true});
assert.equal(validateOrchardSave(pending.orchard,true),true);
assert.equal(store.save(payload(pending,[1,2,3,4])),true);
owned=true;
assert.equal(state.orchardGameplay.transact('apple','buy'),40);
assert.equal(state.orchardGameplay.transact('pear','buy'),55);
state.refillWater();
assert.equal(state.orchardGameplay.interact(apple),'plant');
assert.equal(state.orchardGameplay.interact(pear),'plant');
assert.equal(state.orchardGameplay.interact(apple),'water');
state.update(35);
assert.equal(store.save(payload(state.exportSave(),[1,2,3,4])),true);
now+=85000;
const loaded=store.load().data;
const next=createFarmingState(['test'],3,Math.random,{},false,()=>true,()=>true);
assert.equal(next.restoreSave(loaded.farming,getOfflineSeconds(loaded.savedAt,now)),true);
assert.equal(next.orchardGameplay.getPlot(apple).stage,'mature');
assert.equal(next.orchardGameplay.getPlot(pear).stage,'planted');
assert.equal(next.orchardGameplay.interact(apple),'harvest');
assert.equal(next.orchardStock('apple').harvested,4);
const tracker=createDiscoveryTracker(null,next.exportSave,next.orchardCounts,ORCHARD_COLLECTION_CATALOG);
tracker.record({key:'crop:apple'});
assert.equal(next.orchardGameplay.transact('apple','sell',4),48);
assert.equal(next.orchardGameplay.interact(apple),'water');
assert.equal(store.save(payload(next.exportSave(),[1,2,3,4],tracker.exportSave())),true);
now+=60000;
const repeat=store.load().data;
const restored=createFarmingState(['test'],3,Math.random,{},false,()=>true,()=>true);
assert.equal(restored.restoreSave(repeat.farming,getOfflineSeconds(repeat.savedAt,now)),true);
assert.equal(restored.orchardGameplay.getPlot(apple).stage,'mature');
assert.equal(restored.orchardStock('apple').produce,0);
assert.equal(restored.orchardGameplay.interact(apple),'harvest');
assert.equal(restored.orchardStock('apple').harvested,8);
assert.equal(restored.berryStock('strawberry').harvested,15);
assert.deepEqual(createDiscoveryTracker(repeat.collections,restored.exportSave,restored.orchardCounts,ORCHARD_COLLECTION_CATALOG).getUnseen(),['crop:apple']);
const read=createLiveCollections({readFarming:restored.exportSave,readCounts:restored.orchardCounts,readUnlockedFarms:()=>[1,2,3,4],catalog:ORCHARD_COLLECTION_CATALOG});
assert.equal(read.getEntries().find(c=>c.id==='apple').count,8);
const locked=createFarmingState(['test'],3,Math.random,{},false,()=>true,()=>false);
assert.equal(locked.restoreSave(repeat.farming),false);
assert.equal(locked.restoreSave(legacy),true);
assert.equal(store.save(payload(repeat.farming,[1,2,3])),false);
assert.equal(store.save(payload(legacy,[1,2,3,4])),false);
assert.equal(store.save(payload(repeat.farming,[1,2,3,4,5])),false);
const bad=structuredClone(repeat.farming);bad.orchard.plots[0].elapsed=-1;
const before=restored.exportSave();
assert.equal(restored.restoreSave(bad),false);
assert.deepEqual(restored.exportSave(),before);
assert.equal(store.save(payload(bad,[1,2,3,4])),false);
assert.equal(store.load().data.savedAt,repeat.savedAt);
assert.equal(restored.snapshot().coins,25+restored.snapshot().totalEarned-restored.snapshot().totalSpent);
console.log('Orchard normal adventure: genuine ledger progression, legacy save, save-before-commit, offline initial and repeat cycles, discovery restore, malformed and locked save rejection PASS');
