import assert from 'node:assert/strict';
import { BERRY_CROP_DEFINITIONS as berries } from '../src/data/berry-crops.js';
import { getCropDefinition, getFarmCrops } from '../src/data/crops.js';
import { createRenewablePlot, plantRenewable, waterRenewable, advanceRenewable, harvestRenewable } from '../src/gameplay/renewable-crop.js';
assert.deepEqual(Object.keys(berries), ['strawberry', 'blueberry']);
assert.equal(Object.isFrozen(berries), true);
for (const [id, expected] of Object.entries({strawberry:[20,60,30,3,8],blueberry:[35,90,45,4,10]})) {
    const c = berries[id];
    assert.deepEqual([c.seedCost,c.growthSeconds,c.regrowthSeconds,c.yieldPerHarvest,c.saleValue], expected);
    assert.equal(c.id,id); assert.equal(c.seedId,id); assert.equal(c.farmId,3);
    assert.equal(c.renewable,true); assert.equal(c.waterPerCycle,1);
    assert.equal(c.rareVariant,null); assert.equal(c.rareChance,0);
    assert.equal(Object.isFrozen(c),true); assert.equal(getCropDefinition(id),null);
    const p = createRenewablePlot(id); let stock=0;
    assert.equal(plantRenewable(p,c,1),true);
    for (const duration of [c.growthSeconds,c.regrowthSeconds,c.regrowthSeconds]) {
        advanceRenewable(p,c,86400); assert.equal(p.elapsed,0);
        assert.equal(waterRenewable(p,1),true);
        advanceRenewable(p,c,duration-1); assert.notEqual(p.stage,'mature');
        advanceRenewable(p,c,86400); assert.equal(p.stage,'mature');
        assert.equal(harvestRenewable(p,()=>{stock+=c.yieldPerHarvest;return true;}),true);
        assert.equal(p.established,true); assert.equal(p.cropId,id);
        assert.equal(harvestRenewable(p,()=>true),false);
    }
    assert.equal(stock,c.yieldPerHarvest*3);
    assert.equal(stock*c.saleValue, id==='strawberry'?72:120);
}
assert.equal(getFarmCrops(3).length,0);
console.log('Berry definitions: approved balance, immutable content, initial and repeat cycles, yield simulation and active registry isolation PASS');
