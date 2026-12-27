import assert from 'node:assert/strict';
import { orchardFarmLayout } from '../src/world/orchard-layout.js';
import { getFarmConnections } from '../src/world/connections.js';
import { connectionGeometry, overlappingFootprints } from '../src/world/connection-geometry.js';
import { evaluateExpansion, getFarmProgression } from '../src/data/progression.js';

const l = orchardFarmLayout();
assert.equal(l.definition.name, 'Fruit Orchard');
assert.deepEqual(l.definition.crops, ['apple','pear']);
assert.equal(l.tile.id, 4);
assert.equal(l.plots.length, 6);
assert.equal(new Set(l.plots.map(p => p.id)).size, 6);
for (const crop of l.definition.crops) assert.equal(l.plots.filter(p => p.cropType === crop).length, 3);
assert.deepEqual(l.openings, {south:0, west:2});
for (const c of getFarmConnections(4)) {
    assert.equal(overlappingFootprints(connectionGeometry(c).corridor,l.obstacles).length,0,c.id);
}
for (const [i,a] of l.obstacles.entries()) {
    assert.ok(a.minX > l.tile.x-12 && a.maxX < l.tile.x+12 && a.minZ > l.tile.z-12 && a.maxZ < l.tile.z+12,a.id);
    const padded = {minX:a.minX-.9,maxX:a.maxX+.9,minZ:a.minZ-.9,maxZ:a.maxZ+.9};
    assert.equal(overlappingFootprints(padded,l.obstacles.slice(i+1)).length,0,a.id);
}
const p = getFarmProgression(3);
assert.equal(p.nextFarmId,4);
assert.equal(p.cost,175);
assert.equal(p.objectives[0].target,15);
assert.equal(evaluateExpansion(3,{berries:14},175).eligible,false);
assert.equal(evaluateExpansion(3,{berries:15},174).eligible,false);
assert.equal(evaluateExpansion(3,{berries:15},175).eligible,true);
assert.equal(evaluateExpansion(3,{berries:15},175,true,true).eligible,false);
assert.equal(evaluateExpansion(3,{berries:15},175,false,false).eligible,false);
console.log('Fruit Orchard: six tree sites, unique crop assignments, gated approaches, obstacle clearance and existing unlock policy PASS');
