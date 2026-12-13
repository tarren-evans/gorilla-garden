import assert from 'node:assert/strict';
import {createFarmingState, validateFarmingSave, validateVegetableSave} from '../src/gameplay/farming.js';
import {plantCrop, waterCrop, advanceCrop, harvestCrop, interactWithCrop} from '../src/gameplay/crop-engine.js';
const beds=Object.fromEntries(Array.from({length:6},(_,i)=>['farm-2-plot-'+(i+1),i<3?'tomato':'lettuce']));
let count=0;
for(const [crop,duration,roll] of [['carrot',20,.9],['goldenCarrot',60,0],['lettuce',30,.9],['tomato',45,.9]]) {
 const state=createFarmingState(['a'],3,()=>roll,beds);
 const veg=crop==='lettuce'||crop==='tomato';
 const id=veg?Object.keys(beds).find(k=>beds[k]===crop):'a';
 const plot=()=>veg?state.vegetableSnapshot().plots.find(p=>p.id===id):state.getPlot(id);
 const plant=()=>veg?state.plantVegetable(id):state.plant(id);
 const water=()=>veg?state.waterVegetable(id):state.waterPlot(id);
 const harvest=()=>veg?state.harvestVegetable(id):state.harvest(id);
 if(veg) assert.equal(state.buyVegetableSeeds(crop),true);
 assert.equal(water(),false); assert.equal(harvest(),false);
 assert.equal(plant(),true); assert.equal(plant(),false);
 state.update(86400); assert.equal(plot().stage,'planted');
 assert.equal(water(),true); assert.equal(water(),false);
 state.update(NaN); state.update(-1); assert.equal(plot().elapsed,0);
 state.update(duration/2-.25); assert.equal(plot().stage,'sprout');
 state.update(.25); assert.equal(plot().stage,'growing');
 const save=state.exportSave();
 assert.equal(validateFarmingSave(save,['a']),true); assert.equal(validateVegetableSave(save.vegetables),true);
 const restored=createFarmingState(['a'],3,()=>roll,beds);
 assert.equal(restored.restoreSave(save,duration/2),true);
 assert.equal(veg?restored.vegetableSnapshot().plots.find(p=>p.id===id).stage:restored.getPlot(id).stage,'mature');
 state.update(duration); assert.equal(plot().elapsed,duration); assert.equal(harvest(),true); assert.equal(harvest(),false); assert.equal(plot().stage,'empty');
 if(veg) {assert.equal(state.vegetableSnapshot().inventory[crop].produce,1); assert.equal(state.sellVegetables(crop),crop==='lettuce'?18:25);}
 else {assert.equal(state.snapshot().harvested,1); assert.equal(crop==='carrot'?state.sellCarrots(1):state.sellGoldenCarrots(1),crop==='carrot'?10:100);}
 assert.equal(validateFarmingSave(state.exportSave(),['a']),true); assert.equal(validateVegetableSave(state.exportSave().vegetables),true);
 count++; console.log(crop+' lifecycle, offline restore, sale and conservation: PASS');
}
const p={stage:'empty',elapsed:0}; assert.equal(plantCrop(p,0),false); assert.equal(plantCrop(p,1),true); assert.equal(waterCrop(p,0),false); assert.equal(waterCrop(p,1),true); advanceCrop(p,12,12); assert.equal(harvestCrop(p,()=>false),false); assert.equal(p.stage,'mature'); assert.equal(harvestCrop(p,()=>true),true); count++;
console.log('STEP 12.1 regression scenarios: '+count+'/5 PASS');
for (const [stage, expected] of [['empty','plant'],['planted','water'],['mature','harvest'],['sprout',null],['growing',null]]) {
 const calls=[];
 const actions=Object.fromEntries(['plant','water','harvest'].map(action=>[action,id=>{calls.push([action,id]);return true;}]));
 assert.equal(interactWithCrop({id:'bed',stage},actions),expected);
 assert.deepEqual(calls,expected?[[expected,'bed']]:[]);
}
assert.equal(interactWithCrop(null,{}),null);
assert.equal(interactWithCrop({id:'bed',stage:'empty'},{plant:()=>false}),null);
console.log('Shared interaction dispatch: 7/7 PASS');
const ledger = createFarmingState(['a'],3,()=>.9,{'farm-2-plot-1':'tomato'});
assert.equal(ledger.buySeeds(2),false);
assert.equal(ledger.buySeeds(5),true);
assert.equal(ledger.snapshot().coins,17);
assert.equal(ledger.buyVegetableSeeds('lettuce',2),true);
assert.equal(ledger.snapshot().coins,9);
assert.equal(ledger.buyVegetableSeeds('tomato',2),false);
assert.equal(ledger.buyVegetableSeeds('goldenCarrot'),false);
assert.equal(ledger.sellVegetables('tomato',1),0);
assert.equal(ledger.sellCarrots(-1),0);
assert.equal(ledger.snapshot().coins,9);
assert.equal(ledger.snapshot().totalSpent,16);
console.log('Shared transaction guards and pricing: 11/11 PASS');
