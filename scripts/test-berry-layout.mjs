import assert from 'node:assert/strict';
import { berryFarmLayout } from '../src/world/berry-layout.js';
import { getFarmConnections } from '../src/world/connections.js';
import { connectionGeometry, overlappingFootprints } from '../src/world/connection-geometry.js';
import { BERRY_CROP_DEFINITIONS as berries } from '../src/data/berry-crops.js';
const l=berryFarmLayout();
assert.equal(l.plots.length,8);assert.equal(new Set(l.plots.map(p=>p.id)).size,8);
for(const id of Object.keys(berries)) assert.equal(l.plots.filter(p=>p.cropType===id).length,4);
assert.deepEqual(l.openings,{south:0,west:2});
for(const c of getFarmConnections(3)) assert.equal(overlappingFootprints(connectionGeometry(c).corridor,l.obstacles).length,0);
for(const [i,a] of l.obstacles.entries()) {
    assert.ok(a.minX>l.tile.x-12 && a.maxX<l.tile.x+12 && a.minZ>l.tile.z-12 && a.maxZ<l.tile.z+12);
    const padded={minX:a.minX-.9,maxX:a.maxX+.9,minZ:a.minZ-.9,maxZ:a.maxZ+.9};
    assert.equal(overlappingFootprints(padded,l.obstacles.slice(i+1)).length,0);
}
assert.equal(l.plots.reduce((sum,p)=>sum+berries[p.cropType].seedCost,0),220);
assert.equal(l.plots.reduce((sum,p)=>sum+berries[p.cropType].yieldPerHarvest*berries[p.cropType].saleValue,0),256);
console.log('Berry layout: eight plots, all planned approaches clear, walking clearance and approved economy PASS');
