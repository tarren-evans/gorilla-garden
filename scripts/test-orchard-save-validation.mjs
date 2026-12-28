import assert from 'node:assert/strict';
import { validateRenewableSave,createRenewableFarm } from '../src/gameplay/renewable-farm.js';
import { ORCHARD_CROP_DEFINITIONS as crops } from '../src/data/orchard-crops.js';
import { orchardFarmLayout } from '../src/world/orchard-layout.js';
import { evaluateExpansion } from '../src/data/progression.js';
import { renewableExpansionMarkup } from '../src/ui/farm-shop.js';
const plots=orchardFarmLayout().plots, apple=plots[0].id, pear=plots[3].id;
const stock=()=>Object.fromEntries(Object.keys(crops).map(id=>[id,{seeds:0,produce:0,harvested:0,sold:0}]));
const inventory=stock(), ledger={coins:200,water:5,totalSpent:0,totalEarned:0};
let unlocked=true;
const f=createRenewableFarm({crops,plots,inventory,resources:ledger,isUnlocked:()=>unlocked});
const saved=()=>structuredClone({inventory,plots:f.snapshot()});
const validate=(data,unlocked=true)=>validateRenewableSave(data,{crops,plots,unlocked});
assert.equal(validate(undefined,false),true);
assert.equal(validate(undefined),false);
const empty=saved(); assert.equal(validate(empty),true); assert.equal(validate(empty,false),false);
assert.equal(f.transact('apple','buy'),40);
assert.equal(f.transact('pear','buy'),55);
assert.equal(f.interact(apple),'plant'); assert.equal(f.interact(pear),'plant');
assert.equal(f.interact(apple),'water'); f.advance(120);
assert.equal(f.interact(apple),'harvest');
assert.equal(f.interact(apple),'water'); f.advance(15);
const good=saved(); assert.equal(validate(good),true);
const mutations=[
 s=>s.plots.pop(), s=>s.plots[1]=s.plots[0], s=>s.plots[0].cropType='pear',
 s=>s.plots[0].cropId='pear', s=>s.plots[0].elapsed=-1,
 s=>s.plots[0].stage='mature', s=>s.plots[0].established='yes',
 s=>s.plots[0].established=false, s=>s.inventory.apple.seeds=100,
 s=>s.inventory.apple.produce=5, s=>s.inventory.apple.harvested=3,
 s=>{s.inventory.apple.harvested=0;s.inventory.apple.produce=0;},
 s=>s.inventory.banana={seeds:0,produce:0,harvested:0,sold:0},
 s=>delete s.inventory.pear
];
for(const mutate of mutations){const bad=structuredClone(good);mutate(bad);assert.equal(validate(bad),false);assert.equal(f.restore(bad),false);assert.deepEqual(saved(),good);}
const otherInventory=stock(), otherLedger={...ledger};
const other=createRenewableFarm({crops,plots,inventory:otherInventory,resources:otherLedger,isUnlocked:()=>true});
assert.equal(other.restore(good),true); assert.deepEqual(other.snapshot(),good.plots);
other.advance(45); assert.equal(other.getPlot(apple).stage,'mature'); assert.equal(other.getPlot(pear).stage,'planted');
assert.equal(other.harvest(apple),true); assert.equal(otherInventory.apple.harvested,8);
assert.deepEqual(saved(),good);
unlocked=false;assert.equal(f.restore(good),false);assert.equal(f.restore(undefined),true);assert.deepEqual(saved(),empty);
for(const [berries,coins,eligible] of [[14,175,false],[15,174,false],[15,175,true]]){
 const status=evaluateExpansion(3,{berries},coins);
 assert.equal(status.eligible,eligible);
 const markup=renewableExpansionMarkup(status);
 assert.match(markup,/Fruit Orchard/);
 assert.equal(/data-orchard-unlock disabled/.test(markup),!eligible);
}
assert.match(renewableExpansionMarkup(evaluateExpansion(3,{berries:20},300,true,true)),/Already Unlocked/);
const future=renewableExpansionMarkup(evaluateExpansion(4,{fruit:20},250),true);
assert.match(future,/Ready to unlock/); assert.match(future,/data-pumpkin-unlock/); assert.doesNotMatch(future,/data-orchard-unlock/);
console.log('Orchard save schema and shop progression: strict validation, atomic restore, offline-ready stages, purchase boundaries, Farm 05 unlock offer PASS');
