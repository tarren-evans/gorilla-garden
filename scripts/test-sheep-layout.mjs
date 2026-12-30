import assert from 'node:assert/strict';
import {sheepFarmLayout,sheepRoute} from '../src/world/sheep-layout.js';
import {getFarmConnections,CONNECTION_SETTINGS} from '../src/world/connections.js';
import {connectionGeometry,overlappingFootprints} from '../src/world/connection-geometry.js';
import {getFarmProgression} from '../src/data/progression.js';
const l=sheepFarmLayout(),{tile,obstacles,residents,stalls,approaches}=l;
assert.equal(tile.id,9);assert.equal(l.definition.name,'Sheep Meadow');assert.deepEqual(l.openings,{east:2});
assert.deepEqual(sheepFarmLayout({vegetableShortcut:true}).openings,{east:2});
assert.equal(residents.length,6);assert.equal(new Set(residents.map(r=>r.id)).size,6);assert.equal(new Set(stalls.map(s=>s.id)).size,6);
const area=(x,z,r=CONNECTION_SETTINGS.playerRadius)=>({minX:tile.x+x-r,maxX:tile.x+x+r,minZ:tile.z+z-r,maxZ:tile.z+z+r});
for(const c of getFarmConnections(9))assert.equal(overlappingFootprints(connectionGeometry(c).corridor,obstacles).length,0,c.id);
for(const [i,o] of obstacles.entries()){
 assert.ok(o.minX>tile.x-12&&o.maxX<tile.x+12&&o.minZ>tile.z-12&&o.maxZ<tile.z+12,o.id);
 assert.equal(overlappingFootprints(o,obstacles.slice(i+1)).length,0,o.id);
}
const clear=(x,z)=>assert.equal(overlappingFootprints(area(x,z),obstacles).length,0,`${x},${z}`);
for(const p of Object.values(approaches)){
 for(const entrance of [[11.5,0],[0,-11.5],[-11.5,0],[0,11.5]]){
 const points=[entrance,[0,0],[0,p.z],[p.x,p.z]];
 for(let j=1;j<points.length;j++){const [x,z]=points[j-1],[xx,zz]=points[j],steps=Math.max(1,Math.ceil(Math.hypot(xx-x,zz-z)/.15));for(let i=0;i<=steps;i++)clear(x+(xx-x)*i/steps,z+(zz-z)*i/steps);}
 }
}
for(let t=0;t<120;t+=.12)for(const [i,r] of residents.entries()){
 const p=sheepRoute(r,i,t);assert.equal(overlappingFootprints(area(p.x,p.z,1.1),obstacles).length,0,r.id);assert.deepEqual(p,sheepRoute(r,i,t));
 for(const [j,o] of residents.entries())if(j>i){const q=sheepRoute(o,j,t);assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>2.2);}
 const next=sheepRoute(r,i,t+.001);assert.ok(Math.hypot(next.x-p.x,next.z-p.z)<.002);
}
const h=obstacles.find(o=>o.id==='sheep-shelter');
for(const s of stalls){assert.ok(tile.x+s.x-.49>h.minX&&tile.x+s.x+.49<h.maxX);assert.ok(tile.z+s.z>h.minZ&&tile.z+s.z<h.maxZ);}
const entry=getFarmProgression(8),exit=getFarmProgression(9);
assert.equal(entry.nextFarmId,9);assert.equal(entry.cost,700);assert.deepEqual(entry.objectives.map(o=>[o.key,o.target]),[['carrots',20],['rabbitCare',10]]);
assert.equal(exit.nextFarmId,10);assert.equal(exit.cost,850);assert.deepEqual(exit.objectives.map(o=>[o.key,o.target]),[['wool',25]]);
console.log('Sheep Meadow: all four reserved connections, six bounded roaming routes, shelter sockets, clear care approaches and unchanged progression PASS');
