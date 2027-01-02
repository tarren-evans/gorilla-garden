import assert from 'node:assert/strict';
import {Scene} from 'three';
import {marketRows} from '../src/gameplay/market.js';
import {createFarmingState,VEGETABLE_PLOTS} from '../src/gameplay/farming.js';
import {createWorldRuntime} from '../src/world/runtime.js';
import {getItemIcon} from '../src/ui/item-icons.js';

const owned=Array.from({length:13},(_,i)=>i+1);
const state=createFarmingState(['bed'],15,Math.random,VEGETABLE_PLOTS,true,...Array(11).fill(()=>true));
const rows=(mode,id=1)=>marketRows(state,owned,mode,id);
assert.deepEqual(marketRows(state,[1],'store',1).map(r=>r.item),['carrotSeed']);
assert.equal(rows('store').find(r=>r.item==='horseFeed').run(5),0);
state.developerTick({credits:true});
const deals=rows('jefe');
assert.equal(deals.length,17);
for(const deal of deals){
 assert.ok(getItemIcon(deal.item),deal.item);
 const regular=rows('store').find(r=>r.item===deal.item);
 assert.equal(deal.action,'buy');
 assert.equal(deal.run(-1),0);
 for(const q of [1,5]){
  assert(deal.cost(q)<regular.cost(q));
  const old=state.snapshot();
  assert.equal(deal.run(q),deal.cost(q),deal.item);
  assert.equal(old.coins-state.snapshot().coins,deal.cost(q));
  assert.equal(state.snapshot().totalSpent-old.totalSpent,deal.cost(q));
 }
 assert.equal(rows('store').find(r=>r.item===deal.item).held,regular.held+6);
}
const stock=state.snapshot().seeds;
assert(state.plant('bed'));assert(state.waterPlot('bed'));state.update(50);assert(state.harvest('bed'));
assert.equal(state.snapshot().seeds,stock);
assert(!state.harvest('bed'));
const carrot=rows('crate',8).find(r=>r.item==='carrot');
assert.equal(carrot.run(),10);
assert.equal(carrot.run(),0);
for(const [key,plot] of [['pumpkin',0],['tropical',1],['tropical',5],['orchard',0],['berry',0]]){
 const engine=state[key+'Gameplay'],p=engine.snapshot()[plot];
 const id=p.cropType,read=()=>state[key+'Stock'](id);
 const seeds=read().seeds;
 state.refillWater();assert(engine.plant(p.id));assert(engine.water(p.id));state.update(200);assert(engine.harvest(p.id));
 assert.equal(read().seeds,seeds-(['banana','apple','pear','strawberry','blueberry'].includes(id)?1:0),id);
 const sale=rows('store').find(r=>r.item===id);
 const local=rows('crate',sale.farm);
 assert(local.every(r=>r.action==='sell'));
 assert.equal(local.find(r=>r.item===id).run(),sale.value);
 assert.equal(read().produce,0);
}
const world=createWorldRuntime(new Scene());
world.dogs.search(['Rue','Ziggy','Fiona','Kona']);
assert.equal(world.dogs.hint(),'Find Oakland by the left doghouse!');
console.log('PASS General Store, all 17 discounted supplies, seed returns, crate sales and dog hints');
