import assert from 'node:assert/strict';
import {createFarmingState,validateAdventureFarming,validateFarmingSave} from '../src/gameplay/farming.js';
import {validateRabbitSave} from '../src/gameplay/rabbit-gameplay.js';
import {RABBIT_RESIDENTS,RABBIT_CARE} from '../src/data/rabbit-residents.js';
import {DUCK_RESIDENTS,DUCK_CARE} from '../src/data/duck-residents.js';
import {RABBIT_COLLECTION_CATALOG} from '../src/data/rabbit-collections.js';
import {createLiveCollections,createDiscoveryTracker} from '../src/data/collections.js';
import {createAdventureStore,getSaveKeys,getOfflineSeconds} from '../src/data/adventure-save.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';
import {evaluateExpansion} from '../src/data/progression.js';
import {renewableExpansionMarkup} from '../src/ui/farm-shop.js';
import {rabbitShopMarkup} from '../src/ui/rabbit-shop.js';
import {harvestBannerData} from '../src/ui/harvest-banners.js';

let owned=false,random=0,now=1000,fail=false;
const oldFarms=[1,2,3,4,5,6,7],newFarms=[...oldFarms,8],plots=['test'];
const make=()=>createFarmingState(plots,3,()=>random,{},false,()=>true,()=>true,()=>true,()=>true,()=>true,()=>owned);
const a=make(),memory=createMemoryStorage();
const storage={getItem:memory.getItem,removeItem:memory.removeItem,setItem(k,v){if(fail&&k===getSaveKeys().primary)throw Error('write failure');memory.setItem(k,v);}};
const store=createAdventureStore({storage,now:()=>now,validate:d=>validateAdventureFarming(d,plots)});
const payload=(farming,unlockedFarms,collections={unseen:[]})=>({farming,unlockedFarms,collections,player:{x:90,z:30},camera:{mode:'overhead',yaw:0,pitch:0}});
const offer=()=>evaluateExpansion(7,{duckEggs:a.duckStock().collected},a.snapshot().coins,true,owned);
assert.equal(a.developerTick({credits:true,seeds:true,water:true,growth:true}),false);
assert.equal(a.rabbitGameplay.care('mocha'),false);
assert.equal(a.rabbitGameplay.plant('rabbit-carrot-bed-1'),false);
assert.equal(a.rabbitGameplay.sell(1),0);
assert.equal(validateRabbitSave(undefined,true),false);
assert.equal(validateRabbitSave(undefined,false),true);
for(let i=0;i<5;i++){a.refillWater();assert.ok(a.plant('test'));assert.ok(a.waterPlot('test'));a.update(86400);assert.ok(a.harvest('test'));assert.equal(a.sellGoldenCarrots(1),100);}
for(let i=0;i<25;i++){
 const id=DUCK_RESIDENTS[i%6].id;
 assert.equal(a.duckGameplay.transact('buyFeed',1),DUCK_CARE.feedCost);
 a.refillWater();assert.ok(a.duckGameplay.care(id));a.update(DUCK_CARE.cycleSeconds);
 assert.ok(a.duckGameplay.collect(id));assert.equal(a.duckGameplay.transact('sellProduce',1),DUCK_CARE.eggSaleValue);
 if(i===23)assert.equal(offer().eligible,false);
}
random=.99;assert.equal(a.collectSeeds(),5);
for(let i=0;i<2;i++){a.refillWater();assert.ok(a.plant('test'));assert.ok(a.waterPlot('test'));a.update(60);assert.ok(a.harvest('test'));}
assert.equal(a.snapshot().carrots,2);assert.equal(a.duckStock().collected,25);
const legacy=a.exportSave();assert.equal(legacy.rabbit,undefined);assert.ok(store.save(payload(legacy,oldFarms)));
assert.equal(offer().eligible,true);assert.equal(offer().cost,550);
for(const [eggs,coins,eligible] of [[24,550,false],[25,549,false],[25,550,true]]){
 const status=evaluateExpansion(7,{duckEggs:eggs},coins,true,false);
 assert.equal(status.eligible,eligible);
 const markup=renewableExpansionMarkup(status,false,false,false,true);
 assert.match(markup,/Rabbit Garden/);assert.match(markup,/data-rabbit-unlock/);
 assert.equal(/data-rabbit-unlock disabled/.test(markup),!eligible);
}
assert.match(renewableExpansionMarkup(evaluateExpansion(7,{duckEggs:25},550,true,true),false,false,false,true),/Already Unlocked/);
// Exact save-before-commit purchase path used by Adventure, including rejected storage write rollback.
assert.ok(a.spendExpansion(offer().cost));
let candidate=a.exportSave({rabbitUnlocked:true});assert.ok(validateRabbitSave(candidate.rabbit,true));
assert.equal(candidate.rabbit.care.residents.length,6);assert.equal(candidate.rabbit.plots.length,4);
fail=true;assert.equal(store.save(payload(candidate,newFarms)),false);fail=false;
assert.ok(a.restoreSave(legacy));assert.deepEqual(a.exportSave(),legacy);assert.deepEqual(store.load().data.unlockedFarms,oldFarms);
assert.ok(a.spendExpansion(offer().cost));candidate=a.exportSave({rabbitUnlocked:true});
assert.ok(store.save(payload(candidate,newFarms)));owned=true;assert.equal(offer().eligible,false);
assert.equal(a.snapshot().coins,legacy.inventory.coins-550);
assert.equal(a.rabbitGameplay.care('mocha'),true);
const bed='rabbit-carrot-bed-1';assert.equal(a.rabbitGameplay.interact(bed),'plant');assert.equal(a.rabbitGameplay.interact(bed),'water');
assert.ok(store.save(payload(a.exportSave(),newFarms)));
now+=60000;const record=store.load().data,b=make();
assert.ok(b.restoreSave(record.farming,getOfflineSeconds(record.savedAt,now)));
assert.equal(b.rabbitGameplay.getResidents().find(r=>r.id==='mocha').stage,'ready');
assert.equal(b.rabbitGameplay.getPlot(bed).stage,'mature');
const catalog=RABBIT_COLLECTION_CATALOG,entry=catalog.find(e=>e.id==='rabbitCompost');
assert.ok(entry.implemented);assert.deepEqual(entry.farmIds,[8]);
assert.equal(catalog.some(e=>e.key==='animal:rabbit'),false);
const readEntries=farms=>createLiveCollections({readFarming:b.exportSave,readUnlockedFarms:()=>farms,readCounts:b.rabbitCounts,catalog}).getEntries();
assert.equal(readEntries(oldFarms).find(e=>e.id==='rabbitCompost').status,'locked');
assert.equal(readEntries(newFarms).find(e=>e.id==='rabbitCompost').status,'available');
assert.ok(b.rabbitGameplay.complete('mocha'));assert.equal(b.rabbitGameplay.complete('mocha'),false);
assert.equal(b.rabbitGameplay.interact(bed),'harvest');assert.equal(b.snapshot().carrots,2);
const tracker=createDiscoveryTracker(null,b.exportSave,b.rabbitCounts,catalog);
tracker.record({key:'animal:rabbitCompost'});tracker.record({key:'animal:rabbitCompost'});
assert.deepEqual(tracker.getUnseen(),['animal:rabbitCompost']);
assert.equal(harvestBannerData({id:'rabbitCompost',discovery:true}).name,'Garden compost');
assert.equal(b.rabbitGameplay.sell(1),RABBIT_CARE.compostSaleValue);
assert.equal(readEntries(newFarms).find(e=>e.id==='rabbitCompost').count,1);
assert.ok(b.rabbitGameplay.care('biscuit'));assert.ok(store.save(payload(b.exportSave(),newFarms,tracker.exportSave())));
now+=60000;const again=store.load().data,c=make();assert.ok(c.restoreSave(again.farming,getOfflineSeconds(again.savedAt,now)));
assert.ok(c.rabbitGameplay.complete('biscuit'));assert.equal(c.rabbitGameplay.stock().completed,2);
assert.equal(c.rabbitGameplay.stock().compost,1);
assert.deepEqual(createDiscoveryTracker(again.collections,c.exportSave,c.rabbitCounts,catalog).getUnseen(),['animal:rabbitCompost']);
assert.equal(c.snapshot().coins,25+c.snapshot().totalEarned-c.snapshot().totalSpent);
assert.equal(c.snapshot().harvested,c.snapshot().carrots+c.snapshot().goldenCarrots+c.snapshot().sold+c.snapshot().deposited+c.rabbitGameplay.stock().fed);
assert.equal(c.duckStock().collected,25);
assert.equal(c.rabbitGameplay.getResidents().length,RABBIT_RESIDENTS.length);
assert.ok(validateFarmingSave(c.exportSave(),plots));
assert.equal(validateAdventureFarming(payload(legacy,newFarms),plots),false);
assert.equal(validateAdventureFarming(payload(again.farming,oldFarms),plots),false);
assert.equal(validateAdventureFarming(payload(again.farming,[...newFarms,9]),plots),false);
assert.equal(validateAdventureFarming(payload(again.farming,newFarms),plots,3,true),false);
for(const mutate of [
 s=>delete s.rabbit,s=>s.rabbit.care.residents.pop(),s=>s.rabbit.care.residents[1]=s.rabbit.care.residents[0],
 s=>s.rabbit.care.residents[0].id='unknown',s=>s.rabbit.care.residents[0].stage='dead',
 s=>s.rabbit.care.residents[0].elapsed=-1,s=>s.rabbit.fed++,s=>s.rabbit.sold=99,
 s=>s.rabbit.harvested=Number.MAX_SAFE_INTEGER,s=>s.rabbit.plots[0].id='unknown',s=>s.rabbit.plots[0].stage='mature',
 s=>s.rabbit.unknown=true
]){
 const bad=structuredClone(again.farming);mutate(bad);const before=c.exportSave();
 assert.equal(c.restoreSave(bad),false);assert.deepEqual(c.exportSave(),before);assert.equal(store.save(payload(bad,newFarms)),false);
}
const sheep=evaluateExpansion(8,{carrots:20,rabbitCare:10},700,true,false);
assert.equal(sheep.eligible,true);
const markup=rabbitShopMarkup(c.snapshot(),c.rabbitGameplay.stock(),sheep,99);
assert.match(markup,/Sheep Meadow/);assert.match(markup,/data-sheep-unlock/);assert.doesNotMatch(markup,/data-sheep-unlock disabled/);
console.log('Rabbit normal Adventure: 25 real duck eggs, 550 credit purchase and rollback, legacy/owned saves, offline carrot and care cycles, compost discovery, malformed rejection and Sheep Meadow unlock offer PASS');
