import assert from 'node:assert/strict';
import { orchardVisualState as visual } from '../src/gameplay/orchard-visual-state.js';
import { createRenewableFarm } from '../src/gameplay/renewable-farm.js';
import { ORCHARD_CROP_DEFINITIONS as crops } from '../src/data/orchard-crops.js';
import { orchardFarmLayout } from '../src/world/orchard-layout.js';
for (const crop of Object.values(crops)) {
    const plots=orchardFarmLayout().plots, id=plots.find(p=>p.cropType===crop.id).id;
    const inventory=Object.fromEntries(Object.keys(crops).map(id=>[id,{seeds:1,produce:0,harvested:0,sold:0}]));
    const g=createRenewableFarm({crops,plots,inventory,resources:{coins:0,totalSpent:0,totalEarned:0,water:5},isUnlocked:()=>true});
    const v=()=>visual(g.getPlot(id));
    assert.equal(v().tree,false);
    assert.ok(g.plant(id)); assert.equal(v().tree,true); assert.equal(v().scale,.24); assert.equal(v().wet,false);
    assert.ok(g.water(id)); assert.equal(v().scale,.42); assert.equal(v().wet,true);
    g.advance(crop.growthSeconds/2); assert.equal(v().scale,.75); assert.equal(v().flowers,true);
    g.advance(crop.growthSeconds/2); assert.equal(v().scale,1); assert.equal(v().ripe,true);
    assert.ok(g.harvest(id)); assert.equal(v().scale,1); assert.equal(v().tree,true); assert.equal(v().ripe,false); assert.equal(v().wet,false);
    assert.ok(g.water(id)); assert.equal(v().flowers,true); assert.equal(v().scale,1);
    g.advance(crop.regrowthSeconds/2); assert.equal(v().unripe,true); assert.equal(v().ripe,false);
    g.advance(crop.regrowthSeconds/2); assert.equal(v().ripe,true);
    assert.ok(g.harvest(id)); assert.equal(v().tree,true);
}
console.log('Orchard visual lifecycle: saplings, growing trees, blossoms, ripe fruit, retained trees and repeat cycles PASS');
