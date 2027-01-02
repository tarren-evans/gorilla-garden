import {earnCarrotCredits} from './carrot-funding.mjs';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {createFarmingState,validateAdventureFarming} from '../src/gameplay/farming.js';
import {evaluateExpansion} from '../src/data/progression.js';
import {horseShopMarkup} from '../src/ui/horse-shop.js';
import {createTropicalShopServices,tropicalShopMarkup} from '../src/ui/tropical-shop.js';
import {localSupply} from '../src/ui/inventory-bag.js';
import {TROPICAL_COLLECTION_CATALOG} from '../src/data/tropical-collections.js';
import {createAdventureStore,getSaveKeys} from '../src/data/adventure-save.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';
const w=createWorldRuntime(new Scene(),{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true,tropicalPreview:true});
const owned=()=>w.getLoadedFarmIds();
for(let id=2;id<=12;id++){
 assert.equal(w.prepareExpansion(13),null);
 assert.ok(w.commitExpansion(w.prepareExpansion(id),false));
}
assert.ok(w.navigation.isBlocked(45,60));
let count=0;
for(let id=6;id<=12;id++){
 const farm=w.getLoadedFarm(id);
 assert.ok(farm.residents.size);
 for(const r of farm.residents.values()){
  const tag=r.group.getObjectByName('collar-tag');
  assert.equal(tag.userData.name,r.site.name);
  assert.equal(tag.parent.name,'collar');
  assert.equal(r.group.getObjectByName('resident-name'),undefined);
  count++;
 }
}
assert.ok(localSupply(13,'bananaSeed')&&localSupply(13,'pineapple')&&localSupply(13,'water'));
assert.ok(!localSupply(13,'milk')&&!localSupply(11,'banana')&&localSupply(11,'milk'));
const plots=['bed'],make=()=>createFarmingState(plots,3,()=>0,{},false,...Array.from({length:11},(_,i)=>()=>owned().includes(i+3)));
const a=make(),memory=createMemoryStorage();
let fail=false;
const store=createAdventureStore({storage:{...memory,setItem(k,v){if(fail&&k===getSaveKeys().primary)throw Error('full');memory.setItem(k,v)}},now:()=>1000,validate:data=>validateAdventureFarming(data,plots)});
const payload=(farming,unlockedFarms=owned())=>({unlockedFarms,farming,collections:{unseen:[]},player:{x:30,z:60},camera:{mode:'overhead',yaw:0,pitch:0}});
earnCarrotCredits(a,'bed',1200);
assert.equal(a.tropicalGameplay.transact('banana','buy'),0);
for(let i=0;i<35;i++){
 a.refillWater();a.horseGameplay.transact('buyFeed',1);assert.ok(a.horseGameplay.care('sunny'));a.update(120);
 for(let j=1;j<=3;j++)assert.equal(a.horseGameplay.brush('sunny'),j);
 a.horseGameplay.transact('sellProduce',1);
}
for(const [horseCare,coins,eligible] of [[34,850,false],[35,849,false],[35,850,true]]){
 const status=evaluateExpansion(12,{horseCare},coins,true,false);
 assert.equal(status.eligible,eligible);
 assert.equal(horseShopMarkup(a.horseStock(),a.snapshot(),status).includes('data-tropical-unlock disabled'),!eligible);
}
const legacy=a.exportSave();
assert.ok(store.save(payload(legacy)));
const prepared=w.prepareExpansion(13);
for(fail of [true,false]){
 assert.ok(a.spendExpansion(850));
 const candidate=a.exportSave({tropicalUnlocked:true});
 assert.equal(validateAdventureFarming(payload(candidate),plots),false);
 assert.equal(store.save(payload(candidate,[...owned(),13])),!fail);
 if(fail){assert.ok(a.restoreSave(legacy));assert.deepEqual(a.exportSave(),legacy);assert.deepEqual(store.load().data.farming,legacy);}
}
assert.ok(w.commitExpansion(prepared,true));
for(let i=0;i<20;i++)w.update(.1);
assert.equal(w.prepareExpansion(14),null);
assert.ok(!w.navigation.isBlocked(60,45));
for(const [x,end] of [[40,50],[50,40]])assert.ok(Math.abs(w.navigation.move(x,60,end-x,0).x-end)<.01);
const farm=w.getLoadedFarm(13),g=a.tropicalGameplay;
const service=createTropicalShopServices(g,()=>true);
assert.ok(service.nearby(60,66.6));assert.ok(!service.nearby(60,53.8));assert.equal(service.transact('buy','banana',0,0),0);
assert.ok(!w.navigation.isBlocked(60,66.6));assert.ok(!w.navigation.isBlocked(50.3,54.5));
const coins=a.snapshot().coins;
assert.match(tropicalShopMarkup(service.offers()),/Pineapple/);
for(const p of farm.garden.plots){
 assert.ok(!w.navigation.isBlocked(60+p.x,60+p.z-Math.sign(p.z)*2.5));
 assert.equal(service.transact('buy',p.cropType,60,66.6),p.cropType==='banana'?80:50);
 assert.equal(g.interact(p.id),'plant');a.refillWater();assert.equal(g.interact(p.id),'water');
}
a.update(135);
farm.updateTropicalVisuals(g);
for(const p of farm.garden.plots){
 const tree=p.cropType==='banana';
 assert.equal(g.getPlot(p.id).stage,tree?'growing':'mature');
 const visual=farm.visuals.get(p.id);
 assert.ok(visual.fruit.visible);assert.equal(visual.skins.length,tree?4:2);
}
a.update(15);
for(const p of farm.garden.plots){
 assert.equal(g.interact(p.id),'harvest');
 assert.equal(g.harvest(p.id),false);
 assert.equal(g.getPlot(p.id).stage,p.cropType==='banana'?'planted':'empty');
}
farm.updateTropicalVisuals(g);
for(const p of farm.garden.plots){
 const v=farm.visuals.get(p.id);
 assert.equal(v.plant.visible,p.cropType==='banana');assert.ok(!v.fruit.visible);
}
a.refillWater();const tree=farm.garden.plots[0].id;assert.ok(g.water(tree));a.update(74);
assert.ok(store.save(payload(a.exportSave())));
const b=make();assert.ok(b.restoreSave(store.load().data.farming));assert.ok(!b.tropicalGameplay.harvest(tree));b.update(1);
assert.ok(b.tropicalGameplay.harvest(tree));
assert.equal(b.tropicalGameplay.transact('banana','sell',16),320);
assert.equal(b.tropicalGameplay.transact('pineapple','sell',6),240);
assert.equal(b.snapshot().coins,coins+170);
assert.deepEqual(b.tropicalCounts(),{'crop:banana':16,'crop:pineapple':6});
for(const id of ['banana','pineapple'])assert.ok(TROPICAL_COLLECTION_CATALOG.some(e=>e.key==='crop:'+id&&e.implemented));
const corrupt=b.exportSave();corrupt.tropical.inventory.banana.produce++;
assert.ok(!validateAdventureFarming(payload(corrupt),plots));
console.log('PASS tropical gate, rollback, all beds, fruit, sales, regrowth, local supplies and',count,'collars');
