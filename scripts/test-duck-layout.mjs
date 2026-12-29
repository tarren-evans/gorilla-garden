import assert from 'node:assert/strict';
import {duckFarmLayout,duckRoute} from '../src/world/duck-layout.js';
import {getFarmConnections,CONNECTION_SETTINGS} from '../src/world/connections.js';
import {connectionGeometry,overlappingFootprints} from '../src/world/connection-geometry.js';
import {getFarmProgression,evaluateExpansion} from '../src/data/progression.js';
import {DUCK_RESIDENTS,getDuckResident} from '../src/data/duck-residents.js';
const l=duckFarmLayout(),{tile,obstacles,residents,nests,approaches}=l;
assert.equal(tile.id,7);assert.equal(l.definition.name,'Duck Pond');assert.deepEqual(l.openings,{east:2});
assert.equal(residents.length,6);assert.equal(new Set(residents.map(r=>r.id)).size,6);assert.equal(new Set(nests.map(n=>n.id)).size,6);
for(const r of DUCK_RESIDENTS){assert.equal(getDuckResident(r.id),r);assert.ok(r.permanent&&Object.isFrozen(r)&&Object.isFrozen(r.appearance));}
assert.equal(getDuckResident('unknown'),null);
const area=(x,z,r=CONNECTION_SETTINGS.playerRadius)=>({minX:tile.x+x-r,maxX:tile.x+x+r,minZ:tile.z+z-r,maxZ:tile.z+z+r});
for(const c of getFarmConnections(7))assert.equal(overlappingFootprints(connectionGeometry(c).corridor,obstacles).length,0,c.id);
for(const [i,o] of obstacles.entries()){assert.ok(o.minX>tile.x-12&&o.maxX<tile.x+12&&o.minZ>tile.z-12&&o.maxZ<tile.z+12,o.id);
const interior={minX:o.minX+1e-7,maxX:o.maxX-1e-7,minZ:o.minZ+1e-7,maxZ:o.maxZ-1e-7};
assert.equal(overlappingFootprints(interior,obstacles.slice(i+1)).length,0,o.id);}
const clear=(x,z)=>assert.equal(overlappingFootprints(area(x,z),obstacles).length,0,`${x},${z}`);
for(const p of Object.values(approaches))clear(p.x,p.z);
for(const route of [[[11.5,0],[0,0],[-8.1,0],[-8.1,1.4]],[[11.5,0],[8.1,0],[8.1,1.4]],[[11.5,0],[-5.3,0],[-5.3,4.9],[-7.8,4.9]],[[11.5,0],[5.3,0],[5.3,4.8],[7.7,4.8]],[[11.5,0],[-11.5,0]],[[0,0],[0,11.5]]]) {
for(let j=1;j<route.length;j++){const [x,z]=route[j-1],[xx,zz]=route[j],steps=Math.ceil(Math.hypot(xx-x,zz-z)/.2);for(let i=0;i<=steps;i++)clear(x+(xx-x)*i/steps,z+(zz-z)*i/steps);}}
const pond=obstacles.find(o=>o.id==='duck-pond-center'),shelter=obstacles.find(o=>o.id==='duck-shelter');
for(const [i,r] of residents.entries()){
const nest=nests.find(n=>n.residentId===r.id);assert.equal(nest.id,r.nestId);
assert.ok(tile.x+nest.x>shelter.minX&&tile.x+nest.x<shelter.maxX&&tile.z+nest.z>shelter.minZ&&tile.z+nest.z<shelter.maxZ);
for(let t=0;t<20;t+=.1){const d=duckRoute(r,i,t,false),s=duckRoute(r,i,t,true),b=area(s.x,s.z,.55);
assert.equal(overlappingFootprints(area(d.x,d.z,.83),obstacles).length,0,r.id);
assert.ok(b.minX>=pond.minX&&b.maxX<=pond.maxX&&b.minZ>=pond.minZ&&b.maxZ<=pond.maxZ,r.id);
assert.deepEqual(d,duckRoute(r,i,t,false));
for(const [j,other] of residents.entries())if(j>i){const o=duckRoute(other,j,t,true);assert.ok(Math.hypot(s.x-o.x,s.z-o.z)>1.1);}}
}
const rule=getFarmProgression(6);assert.equal(rule.nextFarmId,7);assert.equal(rule.cost,450);assert.equal(rule.objectives[0].target,20);
const l2=duckFarmLayout();l.residents[0].land.x=99;assert.notEqual(l2.residents[0].land.x,99);
console.log('Duck Pond: six permanent residents, separate land/swim routes, six nests, dry care access and protected gates PASS');
