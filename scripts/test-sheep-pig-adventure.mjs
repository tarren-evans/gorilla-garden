import {earnCarrotCredits} from './carrot-funding.mjs';
import assert from 'node:assert/strict';
import {createFarmingState,validateAdventureFarming,validateFarmingSave,validateSheepSave,validatePigSave} from '../src/gameplay/farming.js';
import {SHEEP_CARE} from '../src/data/sheep-residents.js';
import {PIG_CARE} from '../src/data/pig-residents.js';
import {evaluateExpansion} from '../src/data/progression.js';
import {rabbitShopMarkup} from '../src/ui/rabbit-shop.js';
import {sheepShopMarkup} from '../src/ui/sheep-shop.js';
import {createAdventureStore,getSaveKeys,getOfflineSeconds} from '../src/data/adventure-save.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';
let sheep=false,pig=false,random=0,now=1000,fail=false;
const plots=['test'],old=[1,2,3,4,5,6,7,8],nine=[...old,9],ten=[...nine,10];
const make=()=>createFarmingState(plots,3,()=>random,{},false,()=>true,()=>true,()=>true,()=>true,()=>true,()=>true,()=>sheep,()=>pig);
const a=make(),memory=createMemoryStorage();
const storage={getItem:memory.getItem,removeItem:memory.removeItem,setItem(k,v){if(fail&&k===getSaveKeys().primary)throw Error('write failure');memory.setItem(k,v);}};
const store=createAdventureStore({storage,now:()=>now,validate:d=>validateAdventureFarming(d,plots)});
const payload=(farming,unlockedFarms)=>({farming,unlockedFarms,collections:{unseen:[]},player:{x:60,z:30},camera:{mode:'overhead',yaw:0,pitch:0}});
assert.equal(a.developerTick({credits:true,water:true,growth:true}),false);
assert.equal(a.sheepGameplay.transact('buyFeed',1),0);assert.equal(a.pigGameplay.care('poppy'),false);
const grow=()=>{if(!a.snapshot().seeds)assert.equal(a.collectSeeds(),5);a.refillWater();assert.ok(a.plant('test'));assert.ok(a.waterPlot('test'));a.update(86400);assert.ok(a.harvest('test'));};
earnCarrotCredits(a,'test',1500);
random=.99;for(let i=0;i<12;i++)grow();
for(let i=0;i<10;i++){a.refillWater();assert.equal(a.rabbitGameplay.care('mocha'),true);a.update(60);assert.equal(a.rabbitGameplay.complete('mocha'),true);}
const legacy=a.exportSave();assert.equal(legacy.sheep,undefined);assert.equal(legacy.pig,undefined);
assert.ok(store.save(payload(legacy,old)));assert.ok(validateAdventureFarming(payload(legacy,old),plots));
for(const [carrots,care,coins,eligible] of [[19,10,250,false],[20,9,250,false],[20,10,249,false],[20,10,250,true]]){
 const status=evaluateExpansion(8,{carrots,rabbitCare:care},coins,true,false);assert.equal(status.eligible,eligible);
 const markup=rabbitShopMarkup(a.snapshot(),a.rabbitGameplay.stock(),status,99);
 assert.match(markup,/data-sheep-unlock/);assert.equal(/data-sheep-unlock disabled/.test(markup),!eligible);
}
assert.ok(a.spendExpansion(250));let candidate=a.exportSave({sheepUnlocked:true});assert.ok(validateSheepSave(candidate.sheep,true));
fail=true;assert.equal(store.save(payload(candidate,nine)),false);fail=false;
assert.ok(a.restoreSave(legacy));assert.deepEqual(a.exportSave(),legacy);assert.deepEqual(store.load().data.unlockedFarms,old);
assert.ok(a.spendExpansion(250));candidate=a.exportSave({sheepUnlocked:true});assert.ok(store.save(payload(candidate,nine)));sheep=true;
assert.equal(a.sheepGameplay.fleece('cloud'),0);assert.equal(a.pigGameplay.transact('buyFeed',1),0);
for(let i=0;i<13;i++){assert.equal(a.sheepGameplay.transact('buyFeed',1),SHEEP_CARE.feedCost);a.refillWater();assert.ok(a.sheepGameplay.care('cloud'));a.update(SHEEP_CARE.cycleSeconds);assert.ok(a.sheepGameplay.collect('cloud'));}
assert.equal(a.sheepStock().collected,26);assert.equal(a.sheepGameplay.transact('sellProduce',10),160);
for(const [wool,coins,eligible] of [[24,300,false],[25,299,false],[25,300,true]]){
 const status=evaluateExpansion(9,{wool},coins,true,false);assert.equal(status.eligible,eligible);
 const markup=sheepShopMarkup(a.sheepStock(),a.snapshot(),status);
 assert.match(markup,/data-pig-unlock/);assert.equal(/data-pig-unlock disabled/.test(markup),!eligible);
}
const before=a.exportSave();assert.ok(a.spendExpansion(300));candidate=a.exportSave({pigUnlocked:true});assert.ok(validatePigSave(candidate.pig,true));
fail=true;assert.equal(store.save(payload(candidate,ten)),false);fail=false;assert.ok(a.restoreSave(before));assert.deepEqual(a.exportSave(),before);
assert.ok(a.spendExpansion(300));candidate=a.exportSave({pigUnlocked:true});assert.ok(store.save(payload(candidate,ten)));pig=true;
assert.equal(a.pigGameplay.transact('buyFeed',1),PIG_CARE.feedCost);a.refillWater();assert.ok(a.pigGameplay.care('poppy'));
assert.equal(a.sheepGameplay.transact('sellProduce',1),SHEEP_CARE.eggSaleValue);
assert.ok(a.sheepGameplay.transact('buyFeed',1));a.refillWater();assert.ok(a.sheepGameplay.care('misty'));
assert.ok(store.save(payload(a.exportSave(),ten)));now+=120000;
const restored=store.load().data,b=make();assert.ok(b.restoreSave(restored.farming,getOfflineSeconds(restored.savedAt,now)));
assert.equal(b.pigGameplay.getResident('poppy').stage,'ready');assert.equal(b.sheepGameplay.getResident('misty').stage,'ready');
assert.ok(b.pigGameplay.collect('poppy'));assert.ok(b.sheepGameplay.collect('misty'));assert.equal(b.pigStock().collected,1);assert.equal(b.sheepStock().collected,28);
assert.equal(b.snapshot().coins,25+b.snapshot().totalEarned-b.snapshot().totalSpent);assert.ok(validateFarmingSave(b.exportSave(),plots));
assert.equal(validateAdventureFarming(payload(restored.farming,nine),plots),false);assert.equal(validateAdventureFarming(payload(legacy,ten),plots),false);
for(const mutate of [s=>delete s.sheep,s=>delete s.pig,s=>s.sheep.residents.pop(),s=>s.sheep.residents[1]=s.sheep.residents[0],s=>s.pig.residents[0].stage='dead',s=>s.pig.residents[0].elapsed=-1,s=>s.pig.inventory.sold=99,s=>s.sheep.inventory.collected=Number.MAX_SAFE_INTEGER]){
 const bad=structuredClone(restored.farming);mutate(bad);const before=b.exportSave();
 assert.equal(b.restoreSave(bad),false);assert.deepEqual(b.exportSave(),before);assert.equal(store.save(payload(bad,ten)),false);
}
assert.equal(evaluateExpansion(9,{wool:25},300,true,true).eligible,false);
console.log('Sheep and Pig Adventure: real progression, legacy migration, save-before-commit, rejected-write rollback, offline care, strict validation and conservation PASS');
