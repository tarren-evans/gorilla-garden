import assert from 'node:assert/strict';
import {createFarmingState,validatePumpkinSave,validateAdventureFarming} from '../src/gameplay/farming.js';
import {createAdventureStore,getOfflineSeconds,getSaveKeys} from '../src/data/adventure-save.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';
import {evaluateExpansion} from '../src/data/progression.js';
import {pumpkinFarmLayout} from '../src/world/pumpkin-layout.js';
import {createDiscoveryTracker,createLiveCollections} from '../src/data/collections.js';
import {PUMPKIN_COLLECTION_CATALOG} from '../src/data/pumpkin-collections.js';
import {renewableExpansionMarkup} from '../src/ui/farm-shop.js';

const {plots}=pumpkinFarmLayout(),p=plots[0].id,c=plots[3].id;
let owned=false,now=1000,failWrite=false;
const state=createFarmingState(['test'],3,()=>0,{},false,()=>true,()=>true,()=>owned);
const validate=d=>validateAdventureFarming(d,['test'],3);
const backing=createMemoryStorage();
const storage={getItem:backing.getItem,removeItem:backing.removeItem,setItem(key,value){if(failWrite&&key===getSaveKeys().primary)throw Error('Simulated storage failure');backing.setItem(key,value);}};
const store=createAdventureStore({storage,now:()=>now,validate});
const payload=(farming,unlockedFarms,collections={unseen:[]})=>({farming,unlockedFarms,collections,player:{x:90,z:0},camera:{mode:'overhead',yaw:0,pitch:0}});
const oldOwnership=[1,2,3,4],newOwnership=[1,2,3,4,5];
for(let i=0;i<4;i++){
    assert.equal(state.plant('test'),true);assert.equal(state.waterPlot('test'),true);state.update(86400);
    assert.equal(state.harvest('test'),true);assert.equal(state.sellGoldenCarrots(1),100);
}
const apple='farm-4-plot-1';
assert.equal(state.orchardGameplay.transact('apple','buy'),40);
assert.equal(state.orchardGameplay.interact(apple),'plant');
for(let i=0;i<5;i++){state.refillWater();assert.equal(state.orchardGameplay.interact(apple),'water');state.update(120);assert.equal(state.orchardGameplay.interact(apple),'harvest');}
const legacy=state.exportSave();
assert.equal(legacy.pumpkin,undefined);assert.equal(state.orchardStock('apple').harvested,20);
assert.equal(store.save(payload(legacy,oldOwnership)),true);
assert.equal(state.restoreSave(store.load().data.farming),true);
assert.equal(state.pumpkinGameplay.transact('pumpkin','buy'),0);
for(const [fruit,coins,eligible] of [[19,250,false],[20,249,false],[20,250,true]]){
    const status=evaluateExpansion(4,{fruit},coins,true,false),markup=renewableExpansionMarkup(status,true);
    assert.equal(status.eligible,eligible);assert.equal(/data-pumpkin-unlock disabled/.test(markup),!eligible);
}
assert.match(renewableExpansionMarkup(evaluateExpansion(4,{fruit:20},250,true,true),true),/Already Unlocked/);
assert.equal(evaluateExpansion(4,{fruit:20},state.snapshot().coins).eligible,true);
// A failed persistent purchase rolls the real ledger back before world commit.
assert.equal(state.spendExpansion(250),true);
const pending=state.exportSave({pumpkinUnlocked:true});
assert.equal(validatePumpkinSave(pending.pumpkin,true),true);
failWrite=true;assert.equal(store.save(payload(pending,newOwnership)),false);failWrite=false;
assert.equal(state.restoreSave(legacy),true);
assert.deepEqual(state.exportSave(),legacy);
assert.deepEqual(store.load().data.unlockedFarms,oldOwnership);
// Retry successfully; actual save-before-commit creates the six empty beds atomically.
assert.equal(state.spendExpansion(250),true);
assert.equal(store.save(payload(state.exportSave({pumpkinUnlocked:true}),newOwnership)),true);
owned=true;assert.equal(state.pumpkinGameplay.transact('pumpkin','buy'),45);
assert.equal(state.pumpkinGameplay.transact('corn','buy'),35);
state.refillWater();
assert.equal(state.pumpkinGameplay.interact(p),'plant');assert.equal(state.pumpkinGameplay.interact(c),'plant');
assert.equal(state.pumpkinGameplay.interact(p),'water');state.update(40);
assert.equal(store.save(payload(state.exportSave(),newOwnership)),true);
now+=80000;
const saved=store.load().data;
const restored=createFarmingState(['test'],3,Math.random,{},false,()=>true,()=>true,()=>true);
assert.equal(restored.restoreSave(saved.farming,getOfflineSeconds(saved.savedAt,now)),true);
assert.equal(restored.pumpkinGameplay.getPlot(p).stage,'mature');assert.equal(restored.pumpkinGameplay.getPlot(c).stage,'planted');
assert.equal(restored.pumpkinGameplay.interact(p),'harvest');assert.equal(restored.pumpkinGameplay.getPlot(p).stage,'empty');
assert.equal(restored.pumpkinStock('pumpkin').harvested,2);
const tracker=createDiscoveryTracker(null,restored.exportSave,restored.pumpkinCounts,PUMPKIN_COLLECTION_CATALOG);
tracker.record({key:'crop:pumpkin'});
assert.equal(restored.pumpkinGameplay.transact('pumpkin','sell',2),80);
assert.equal(restored.pumpkinGameplay.transact('pumpkin','buy'),45);
assert.equal(restored.pumpkinGameplay.interact(p),'plant');assert.equal(restored.pumpkinGameplay.interact(p),'water');
assert.equal(restored.pumpkinGameplay.interact(c),'water');
assert.equal(store.save(payload(restored.exportSave(),newOwnership,tracker.exportSave())),true);
now+=120000;
const again=store.load().data,final=createFarmingState(['test'],3,Math.random,{},false,()=>true,()=>true,()=>true);
assert.equal(final.restoreSave(again.farming,getOfflineSeconds(again.savedAt,now)),true);
assert.equal(final.pumpkinGameplay.interact(p),'harvest');assert.equal(final.pumpkinGameplay.interact(c),'harvest');
assert.equal(final.pumpkinStock('pumpkin').harvested,4);assert.equal(final.pumpkinStock('pumpkin').sold,2);assert.equal(final.pumpkinStock('corn').harvested,3);
assert.equal(final.orchardStock('apple').harvested,20);
assert.deepEqual(createDiscoveryTracker(again.collections,final.exportSave,final.pumpkinCounts,PUMPKIN_COLLECTION_CATALOG).getUnseen(),['crop:pumpkin']);
const live=createLiveCollections({readFarming:final.exportSave,readUnlockedFarms:()=>newOwnership,readCounts:final.pumpkinCounts,catalog:PUMPKIN_COLLECTION_CATALOG});
assert.equal(live.getEntries().find(e=>e.id==='pumpkin').count,4);
assert.equal(live.getEntries().find(e=>e.id==='corn').count,3);
assert.equal(final.developerTick({credits:true,seeds:true,growth:true}),false);
assert.equal(final.snapshot().coins,25+final.snapshot().totalEarned-final.snapshot().totalSpent);
const locked=createFarmingState(['test'],3,Math.random,{},false,()=>true,()=>true,()=>false);
assert.equal(locked.restoreSave(again.farming),false);assert.equal(locked.restoreSave(legacy),true);
assert.equal(validate(payload(again.farming,oldOwnership)),false);
assert.equal(validate(payload(legacy,newOwnership)),false);
assert.equal(validate(payload(again.farming,[1,2,3,4,5,6])),false);
assert.equal(validateAdventureFarming(payload(again.farming,newOwnership),['test'],3,true),false);
for(const mutate of [
    s=>s.pumpkin.plots.pop(),s=>s.pumpkin.plots[1]=s.pumpkin.plots[0],
    s=>s.pumpkin.plots[0].cropId='corn',s=>s.pumpkin.plots[0].established=true,
    s=>s.pumpkin.plots[0].elapsed=-1,s=>s.pumpkin.inventory.pumpkin.seeds=100,
    s=>s.pumpkin.inventory.corn.harvested=1,s=>s.pumpkin.inventory.pumpkin.produce=999
]){
    const bad=structuredClone(again.farming);mutate(bad);
    const before=final.exportSave();
    assert.equal(final.restoreSave(bad),false);assert.deepEqual(final.exportSave(),before);
    assert.equal(store.save(payload(bad,newOwnership)),false);
}
assert.equal(store.load().data.savedAt,again.savedAt);
console.log('Pumpkin normal Adventure: real payments, failed purchase rollback, legacy and owned saves, offline replant cycles, discoveries, strict malformed/locked rejection and ledger conservation PASS');
