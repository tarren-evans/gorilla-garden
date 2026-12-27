import assert from 'node:assert/strict';
import { orchardFarmLayout } from '../src/world/orchard-layout.js';
import { overlappingFootprints } from '../src/world/connection-geometry.js';
const l=orchardFarmLayout();
assert.equal(l.paths.length,3);
for(const p of l.paths) {
    assert.equal(overlappingFootprints(p,l.obstacles).length,0,p.id);
    assert.ok(p.minX>=l.tile.x-12 && p.maxX<=l.tile.x+10.8+1e-8 && p.minZ>=l.tile.z-10.8 && p.maxZ<=l.tile.z+10.8,p.id);
}
const main=l.paths[0];
assert.ok(Math.abs(main.minX-(l.tile.x-12))<1e-8);
assert.equal(overlappingFootprints(main,l.paths.slice(1)).length,0);
for(const branch of l.paths.slice(1)) assert.ok(Math.abs(branch.maxZ-main.minZ)<1e-8);
for(const station of ['shop','water']) {
    const s=l.level.stations[station];
    const x=l.tile.x+s.x,z=l.tile.z+s.z+(station==='water'?1.4:0);
    const approach={minX:x-.45,maxX:x+.45,minZ:z-.45,maxZ:z+.45};
    assert.equal(overlappingFootprints(approach,l.obstacles).length,0);
}
console.log('Orchard gravel: three continuous unobstructed corridors, bounded west approach and clear shop interaction PASS');
