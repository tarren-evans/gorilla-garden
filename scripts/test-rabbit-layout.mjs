import assert from 'node:assert/strict';
import {rabbitFarmLayout,rabbitRoute} from '../src/world/rabbit-layout.js';
import {getFarmConnections,CONNECTION_SETTINGS} from '../src/world/connections.js';
import {connectionGeometry,overlappingFootprints} from '../src/world/connection-geometry.js';
import {getFarmProgression} from '../src/data/progression.js';
const l=rabbitFarmLayout(),{tile,obstacles,residents,stalls,approaches,beds}=l;
assert.equal(tile.id,8);assert.equal(l.definition.name,'Rabbit Garden');assert.deepEqual(l.openings,{east:2});
assert.equal(beds.length,4);assert.ok(beds.every(b=>b.crop==='carrot'));
assert.equal(residents.length,6);assert.equal(new Set(residents.map(r=>r.id)).size,6);assert.equal(new Set(stalls.map(s=>s.id)).size,6);
const area=(x,z,r=CONNECTION_SETTINGS.playerRadius)=>({minX:tile.x+x-r,maxX:tile.x+x+r,minZ:tile.z+z-r,maxZ:tile.z+z+r});
for(const c of getFarmConnections(8))assert.equal(overlappingFootprints(connectionGeometry(c).corridor,obstacles).length,0,c.id);
for(const [i,o] of obstacles.entries()){
 assert.ok(o.minX>tile.x-12&&o.maxX<tile.x+12&&o.minZ>tile.z-12&&o.maxZ<tile.z+12,o.id);
 assert.equal(overlappingFootprints(o,obstacles.slice(i+1)).length,0,o.id);
}
const clear=(x,z)=>assert.equal(overlappingFootprints(area(x,z),obstacles).length,0,`${x},${z}`);
for(const p of Object.values(approaches)){
 clear(p.x,p.z);
 const points=[[11.5,0],[0,0],[0,p.z],[p.x,p.z]];
 for(let j=1;j<points.length;j++){const [x,z]=points[j-1],[xx,zz]=points[j],steps=Math.max(1,Math.ceil(Math.hypot(xx-x,zz-z)/.15));for(let i=0;i<=steps;i++)clear(x+(xx-x)*i/steps,z+(zz-z)*i/steps);}
}
for(let t=0;t<20;t+=.1)for(const [i,r] of residents.entries()){
 const p=rabbitRoute(r,i,t);
 assert.equal(overlappingFootprints(area(p.x,p.z,.7),obstacles).length,0,r.id);
 assert.deepEqual(p,rabbitRoute(r,i,t));
 for(const [j,o] of residents.entries())if(j>i){const q=rabbitRoute(o,j,t);assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>1.35);}
}
const h=obstacles.find(o=>o.id==='rabbit-hutch');
for(const s of stalls){assert.ok(tile.x+s.x-.37>h.minX&&tile.x+s.x+.37<h.maxX);assert.ok(tile.z+s.z>h.minZ&&tile.z+s.z<h.maxZ);}
const entry=getFarmProgression(7),exit=getFarmProgression(8);
assert.equal(entry.nextFarmId,8);assert.equal(entry.cost,550);assert.equal(entry.objectives[0].target,25);
assert.equal(exit.nextFarmId,9);assert.equal(exit.cost,700);assert.deepEqual(exit.objectives.map(o=>[o.key,o.target]),[['carrots',20],['rabbitCare',10]]);
console.log('Rabbit Garden: four carrot beds, six residents, bounded routes, hutch sockets, clear approaches and preserved progression PASS');
