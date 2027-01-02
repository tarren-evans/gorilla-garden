import assert from 'node:assert/strict';
import { pumpkinFarmLayout } from '../src/world/pumpkin-layout.js';
import { getFarmConnections } from '../src/world/connections.js';
import { connectionGeometry, overlappingFootprints } from '../src/world/connection-geometry.js';
import { evaluateExpansion, getFarmProgression } from '../src/data/progression.js';
const l=pumpkinFarmLayout();
assert.equal(l.tile.id,5);
assert.equal(l.definition.name,'Pumpkin Patch');
assert.deepEqual(l.definition.crops,['pumpkin','corn']);
assert.deepEqual(l.openings,{south:0,west:2});
assert.equal(l.plots.length,6);
assert.equal(new Set(l.plots.map(p=>p.id)).size,6);
for(const c of l.definition.crops)assert.equal(l.plots.filter(p=>p.cropType===c).length,3);
for(const c of getFarmConnections(5))assert.equal(overlappingFootprints(connectionGeometry(c).corridor,l.obstacles).length,0,c.id);
for(const [i,o] of l.obstacles.entries()){
    assert.ok(o.minX>l.tile.x-12&&o.maxX<l.tile.x+12&&o.minZ>l.tile.z-12&&o.maxZ<l.tile.z+12,o.id);
    assert.equal(overlappingFootprints({minX:o.minX-.9,maxX:o.maxX+.9,minZ:o.minZ-.9,maxZ:o.maxZ+.9},l.obstacles.slice(i+1)).length,0,o.id);
}
for(const p of l.paths){
    assert.equal(overlappingFootprints(p,l.obstacles).length,0,p.id);
    assert.ok(p.minX>=l.tile.x-12-1e-8&&p.maxX<=l.tile.x+10.8+1e-8&&p.minZ>=l.tile.z-10.8-1e-8&&p.maxZ<=l.tile.z+10.8+1e-8,p.id);
}
const [main,shopWest,shopEast,south,turn,future]=l.paths;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
close(main.minX,l.tile.x-12);
close(shopWest.maxZ,main.minZ);close(shopEast.maxZ,main.minZ);
close(south.minZ,main.maxZ);close(south.maxZ,turn.minZ);close(turn.maxZ,future.minZ);
for(const [x,z] of [[l.level.stations.shop.x,l.level.stations.shop.z],[l.level.stations.water.x,l.level.stations.water.z+2]]){
    assert.equal(overlappingFootprints({minX:l.tile.x+x-.45,maxX:l.tile.x+x+.45,minZ:l.tile.z+z-.45,maxZ:l.tile.z+z+.45},l.obstacles).length,0);
}
assert.equal(getFarmProgression(4).nextFarmId,5);
assert.equal(evaluateExpansion(4,{fruit:19},175).eligible,false);
assert.equal(evaluateExpansion(4,{fruit:20},174).eligible,false);
assert.equal(evaluateExpansion(4,{fruit:20},175).eligible,true);
assert.equal(evaluateExpansion(4,{fruit:20},175,true,true).eligible,false);
assert.equal(getFarmProgression(5).nextFarmId,6);
assert.equal(getFarmProgression(5).cost,350);
assert.equal(getFarmProgression(5).objectives[0].target,15);
console.log('Pumpkin Patch: six large beds, west entry, reserved south gate, winding paths, station approaches and unchanged progression PASS');
