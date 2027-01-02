import {packStarter} from '../src/gameplay/market.js';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {createFarmingState,validateAdventureFarming,VEGETABLE_PLOTS,farmProgress,saleReceipts} from '../src/gameplay/farming.js';
import {getFarmProgression,evaluateExpansion} from '../src/data/progression.js';
import {createAdventureStore,getSaveKeys} from '../src/data/adventure-save.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';
import {JUNGLE_CLUES} from '../src/gameplay/jungle-clues.js';

const w=createWorldRuntime(new Scene(),{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true,tropicalPreview:true,junglePreview:true,finalePreview:true});
const ids=w.firstFarm.garden.plots.map(p=>p.id);
const make=()=>createFarmingState(ids,3,Math.random,VEGETABLE_PLOTS,false,...Array.from({length:13},(_,i)=>()=>!!w.getLoadedFarm(i+3)));
const memory=createMemoryStorage(),keys=getSaveKeys();
const store=createAdventureStore({storage:memory,validate:d=>validateAdventureFarming(d,ids)});
let a=make(),fees=0,extra=0;
const payload=(farming,unlockedFarms=w.getLoadedFarmIds())=>({unlockedFarms,farming,collections:{unseen:[]},player:{x:0,z:9},camera:{mode:'overhead',yaw:0,pitch:0}});
// A failed second write must not report a rollback of a committed save.
const limited=createMemoryStorage();
const quotaStore=createAdventureStore({storage:{...limited,setItem(k,v){
 if(k===keys.recovery)throw Error('quota');
 limited.setItem(k,v);
}},validate:d=>validateAdventureFarming(d,ids)});
assert.ok(quotaStore.save(payload(a.exportSave())));
assert.match(quotaStore.getLastError(),/without a recovery/);
assert.deepEqual(quotaStore.load().data.farming,a.exportSave());
assert.equal(quotaStore.save(payload(a.exportSave())),false);
function check(){
 const v=a.snapshot();
 assert.equal(v.coins,25+v.totalEarned-v.totalSpent);
 assert.equal(saleReceipts(a.exportSave())+200*a.jungle.count(),v.totalEarned);
 assert.ok(v.coins>=0);
}
function reload(){
 check();
 const data=a.exportSave();
 assert.ok(store.save(payload(data)),store.getLastError());
 a=make();assert.ok(a.restoreSave(store.load().data.farming));
 assert.deepEqual(a.exportSave(),data);
}
function carrot(keep=false){
 if(!a.snapshot().seeds)assert.ok(a.collectSeeds());
 a.refillWater();assert.ok(a.plant(ids[0]));assert.ok(a.waterPlot(ids[0]));
 a.update(20);assert.ok(a.harvest(ids[0]));
 if(!keep)assert.equal(a.sellCarrots(1),10);
}
const fund=n=>{while(a.snapshot().coins<n){carrot();extra++;}};
function crop(name,i){
 const g=a[name+'Gameplay'],shop=name==='berry'?a.berryEconomy:g;
 const p=g.snapshot()[i%g.snapshot().length],id=p.cropType;
 if(p.stage==='empty'){
  const price=shop.offers().find(o=>o.id===id).seedCost;
  if(!shop.offers().find(o=>o.id===id).seeds){fund(price);assert.equal(shop.transact(id,'buy'),price);}assert.ok(g.plant(p.id));
 }
 a.refillWater();assert.ok(g.water(p.id));a.update(200);assert.ok(g.harvest(p.id));
 const offer=shop.offers().find(o=>o.id===id);
 assert.equal(shop.transact(id,'sell',offer.produce),offer.produce*offer.saleValue);
 assert.equal(shop.transact(id,'sell'),0);
}
const names={6:'chicken',7:'duck',9:'sheep',10:'pig',11:'dairy',12:'horse'};
function care(name,i){
 const g=a[name+'Gameplay'],id=g.getResidents()[i%6].id;
 if(!a[name+'Stock']().feed){fund(12);assert.ok(g.transact('buyFeed',1));}
 a.refillWater();assert.ok(g.care(id));assert.ok(!g.care(id));a.update(180);
 if(name==='horse'){
  for(let n=1;n<=3;n++)assert.equal(g.brush(id),n);
  assert.equal(g.brush(id),0);
 }else {assert.ok(g.collect(id));assert.ok(!g.collect(id));}
 assert.ok(g.transact('sellProduce',a[name+'Stock']().produce));assert.equal(g.transact('sellProduce'),0);
}
function produce(id,i){
 if(id===1)return carrot();
 if(id===2){
  const [plot,c]=Object.entries(VEGETABLE_PLOTS)[i%6];
  if(!a.vegetableSnapshot().inventory[c].seeds)assert.ok(a.buyVegetableSeeds(c));a.refillWater();assert.ok(a.plantVegetable(plot));
  assert.ok(a.waterVegetable(plot));a.update(45);assert.ok(a.harvestVegetable(plot));assert.ok(a.sellVegetables(c));return;
 }
 if(names[id])return care(names[id],i);
 if(id===8){
  const g=a.rabbitGameplay,r=g.getResidents()[i%6].id,p=g.snapshot().plots[i%4].id;
  if(!a.snapshot().seeds)a.collectSeeds();
  a.refillWater();assert.ok(g.plant(p));assert.ok(g.water(p));a.update(20);assert.ok(g.harvest(p));
  assert.ok(g.care(r));a.update(60);assert.ok(g.complete(r));assert.equal(g.sell(1),24);return;
 }
 if(id===14){assert.ok(a.jungle.inspect(JUNGLE_CLUES[i].id));return;}
 crop(({3:'berry',4:'orchard',5:'pumpkin',13:'tropical'})[id],i);
}
const flags=['','','','berry','orchard','pumpkin','chicken','duck','rabbit','sheep','pig','dairy','horse','tropical','jungle','finale'];
reload();
for(let id=1;id<=14;id++){
 const spec=getFarmProgression(id),goal=Object.fromEntries(spec.objectives.map(o=>[o.key,o.target]));
 for(const o of spec.objectives)assert.ok(!evaluateExpansion(id,{...goal,[o.key]:o.target-1},spec.cost).eligible);
 assert.ok(!evaluateExpansion(id,goal,spec.cost-1).eligible);
 assert.ok(!evaluateExpansion(id,goal,spec.cost,false).eligible);
 assert.ok(!evaluateExpansion(id,goal,spec.cost,true,true).eligible);
 assert.ok(evaluateExpansion(id,goal,spec.cost).eligible);
 assert.equal(w.prepareExpansion(id+2),null);
 if(id===13){
  // Check single-crop routes too. Return to the same wallet for each trial.
  const entry=a.exportSave();
  for(const fruit of ['banana','pineapple']){
   const index=a.tropicalGameplay.snapshot().findIndex(p=>p.cropType===fruit);
   assert.ok(index>=0);
   for(let n=0;!farmProgress(a,id).objectiveComplete;n++){
    assert.ok(n<20);crop('tropical',index);check();
   }
   assert.ok(farmProgress(a,id).eligible);
   assert.equal(extra,0);
   console.log(fruit,'only, gate surplus',a.snapshot().coins-spec.cost);
   assert.ok(a.restoreSave(entry));
  }
 }
 let i=0;
 while(!farmProgress(a,id).objectiveComplete){
  assert.ok(i<100);produce(id,i++);check();if(i===1)reload();
 }
 const balance=a.snapshot().coins,need=Math.max(0,spec.cost-balance);
 assert.equal(need,0,'Gate requires extra farming at '+id);
 assert.equal(extra,0,'Supplies require extra farming at '+id);
 const status=farmProgress(a,id);assert.ok(status.eligible);
 const staged=w.prepareExpansion(id+1),before=a.exportSave();
 assert.ok(staged);assert.ok(a.spendExpansion(spec.cost));
 assert.ok(a.restoreSave(before));assert.deepEqual(a.exportSave(),before);
 assert.ok(a.spendExpansion(spec.cost));fees+=spec.cost;
 const saved=packStarter(a.exportSave({[flags[id+1]+'Unlocked']:true}),id+1);
 assert.ok(store.save(payload(saved,[...w.getLoadedFarmIds(),id+1])),store.getLastError());
 assert.ok(w.commitExpansion(staged,false));assert.equal(w.prepareExpansion(id+1),null);
 a=make();assert.ok(a.restoreSave(store.load().data.farming));reload();
 console.log(id,i,balance,need,spec.cost,a.snapshot().coins);
}
assert.equal(fees,5575);
assert.equal(a.snapshot().coins,519);
const damaged=a.exportSave();
damaged.inventory.totalEarned--;damaged.inventory.totalSpent--;
assert.ok(!validateAdventureFarming(payload(damaged),ids));
assert.ok(!store.save(payload(damaged)));
const saved=a.exportSave();reload();memory.setItem(keys.primary,'{');
assert.ok(store.load().recovered);assert.deepEqual(store.load().data.farming,saved);
for(let n=0;!a.finale.earned;n++){
 assert.ok(n<50);
 if(a.finale.wait)a.update(8);
 else {
  if(!a.snapshot().water)a.refillWater();
  assert.ok(a.finale.act(a.finale.pending()[0]));
 }
 reload();
}
assert.ok(farmProgress(a,15).objectiveComplete);assert.ok(!farmProgress(a,15).eligible);
assert.ok(!a.finale.harvest());assert.equal(a.sellGoldenCarrots(1),0);
assert.ok(store.clear());assert.equal(store.load(),null);
console.log('PASS',JSON.stringify({fees,extra,...a.snapshot()}));
