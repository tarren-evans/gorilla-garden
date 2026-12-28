import assert from 'node:assert/strict';
import { chickenFarmLayout } from '../src/world/chicken-layout.js';
import { getFarmConnections, CONNECTION_SETTINGS } from '../src/world/connections.js';
import { connectionGeometry, overlappingFootprints } from '../src/world/connection-geometry.js';
import { evaluateExpansion,getFarmProgression } from '../src/data/progression.js';
import { CHICKEN_RESIDENTS,getChickenResident } from '../src/data/chicken-residents.js';
const layout=chickenFarmLayout(), {tile,obstacles,paths,residents,nests,approaches}=layout;
assert.equal(tile.id,6);
assert.equal(layout.definition.name,'Chicken Farm');
assert.deepEqual(layout.openings,{west:0,south:0,north:2});
assert.deepEqual(residents.map(r=>r.name),['Becki','Barb','Pecker','Ryder','HeiHei','Wynonna']);
assert.equal(new Set(CHICKEN_RESIDENTS.map(r=>r.appearance.pattern)).size,6);
assert.equal(new Set(CHICKEN_RESIDENTS.map(r=>r.appearance.combShape)).size,6);
for(const r of CHICKEN_RESIDENTS){
    assert.equal(r.reference,r.name+'.webp');
    assert.equal(r.permanent,true);
    assert.equal(getChickenResident(r.id),r);
    assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.appearance));
    assert.equal(Object.hasOwn(r,'personality'),false);
    assert.equal(Object.hasOwn(r,'eggColor'),false);
}
assert.equal(getChickenResident('unknown'),null);
const radius=CONNECTION_SETTINGS.playerRadius;
const area=(x,z,r=radius)=>({minX:tile.x+x-r,maxX:tile.x+x+r,minZ:tile.z+z-r,maxZ:tile.z+z+r});
for(const c of getFarmConnections(6))assert.equal(overlappingFootprints(connectionGeometry(c).corridor,obstacles).length,0,c.id);
for(const [i,o] of obstacles.entries()){
    assert.ok(o.minX>tile.x-12&&o.maxX<tile.x+12&&o.minZ>tile.z-12&&o.maxZ<tile.z+12,o.id);
    assert.equal(overlappingFootprints({minX:o.minX-2*radius,maxX:o.maxX+2*radius,minZ:o.minZ-2*radius,maxZ:o.maxZ+2*radius},obstacles.slice(i+1)).length,0,o.id);
}
for(const p of paths){
    assert.equal(overlappingFootprints(p,obstacles).length,0,p.id);
    assert.ok(p.minX>=tile.x-12&&p.maxX<=tile.x+12&&p.minZ>=tile.z-12&&p.maxZ<=tile.z+12,p.id);
}
for(const [id,p] of Object.entries(approaches))assert.equal(overlappingFootprints(area(p.x,p.z),obstacles).length,0,id);
const coop=obstacles.find(o=>o.id==='chicken-coop');
assert.equal(new Set(nests.map(n=>n.id)).size,6);
for(const [i,r] of residents.entries()){
    assert.equal(overlappingFootprints(area(r.x,r.z,.65),obstacles).length,0,r.id);
    assert.ok(Math.abs(r.x)<10.5&&Math.abs(r.z)<10.5);
    for(const other of residents.slice(i+1))assert.ok(Math.hypot(r.x-other.x,r.z-other.z)>1.3);
    const nest=nests.find(n=>n.id===r.nestId);
    assert.equal(nest.residentId,r.id);
    assert.ok(tile.x+nest.x>coop.minX&&tile.x+nest.x<coop.maxX&&tile.z+nest.z>coop.minZ&&tile.z+nest.z<coop.maxZ);
}
// Continuous centerline samples from north entry to each service position.
for(const route of [
    [[0,-11.5],[0,0],[-6.7,0],[-6.7,-4.6]],
    [[0,-11.5],[0,0],[6.4,0],[6.4,-2.2]],
    [[0,-11.5],[0,6],[-8.5,6],[-8.5,6.9]],
    [[0,-11.5],[0,6],[8.5,6],[8.5,6.9]],
    [[-11.5,0],[0,0],[0,-11.5]],
    [[0,11.5],[0,0]]
])for(let j=1;j<route.length;j++){
    const [x,z]=route[j-1],[xx,zz]=route[j];
    const steps=Math.ceil(Math.hypot(xx-x,zz-z)/.2);
    for(let i=0;i<=steps;i++)assert.equal(overlappingFootprints(area(x+(xx-x)*i/steps,z+(zz-z)*i/steps),obstacles).length,0);
}
assert.equal(getFarmProgression(5).nextFarmId,6);
assert.equal(evaluateExpansion(5,{largeCrops:14},350).eligible,false);
assert.equal(evaluateExpansion(5,{largeCrops:15},349).eligible,false);
assert.equal(evaluateExpansion(5,{largeCrops:15},350).eligible,true);
assert.equal(getFarmProgression(6).nextFarmId,7);
assert.equal(getFarmProgression(6).cost,450);
assert.equal(getFarmProgression(6).objectives[0].target,20);
const another=chickenFarmLayout();layout.residents[0].x=99;assert.notEqual(another.residents[0].x,99);
console.log('Chicken Farm: six photo-matched permanent residents, unique nests, unobstructed care approaches, gated adjacency and unchanged progression PASS');
