import assert from 'node:assert/strict';
import {pigFarmLayout,pigRoute} from '../src/world/pig-layout.js';
import {getFarmTile} from '../src/world/registry.js';
import {getFarmConnections,CONNECTION_SETTINGS} from '../src/world/connections.js';
import {connectionGeometry,overlappingFootprints} from '../src/world/connection-geometry.js';
import {getFarmProgression} from '../src/data/progression.js';
const l=pigFarmLayout(),{tile,obstacles,residents,approaches}=l;
assert.equal(l.definition.name,'Pig Farm');assert.deepEqual(l.openings,{east:2});assert.deepEqual(pigFarmLayout({farm1Shortcut:true}).openings,{east:2,north:2});
assert.deepEqual(getFarmTile(10).neighbors,{north:1,south:11,east:9});
assert.ok(Math.abs(l.mud.width*l.mud.depth/(8.66*5.196)-2.5)<.01);
assert.equal(l.structures.filter(o=>o.id.startsWith('pig-hay-')).length,2);
assert.equal(residents.length,6);assert.equal(new Set(residents.map(r=>r.id)).size,6);
for(const c of getFarmConnections(10))assert.equal(overlappingFootprints(connectionGeometry(c).corridor,obstacles).length,0,c.id);
const area=(x,z,r=CONNECTION_SETTINGS.playerRadius)=>({minX:tile.x+x-r,maxX:tile.x+x+r,minZ:tile.z+z-r,maxZ:tile.z+z+r});
for(const [i,o] of obstacles.entries()){assert.ok(o.minX>tile.x-12&&o.maxX<tile.x+12&&o.minZ>tile.z-12&&o.maxZ<tile.z+12,o.id);assert.equal(overlappingFootprints(o,obstacles.slice(i+1)).length,0);}
for(const p of Object.values(approaches))for(const entrance of [[11.5,0],[0,-11.5],[0,11.5]]){
 const pts=[entrance,[0,0],[0,p.z],[p.x,p.z]];
 for(let j=1;j<pts.length;j++){const [x,z]=pts[j-1],[xx,zz]=pts[j],steps=Math.ceil(Math.hypot(xx-x,zz-z)/.15);for(let i=0;i<=steps;i++)assert.equal(overlappingFootprints(area(x+(xx-x)*i/steps,z+(zz-z)*i/steps),obstacles).length,0);}
}
for(let t=0;t<72;t+=.1)for(const [i,r] of residents.entries()){
 const p=pigRoute(r,i,t);assert.deepEqual(p,pigRoute(r,i,t));assert.equal(overlappingFootprints(area(p.x,p.z,.8),obstacles).length,0);
 for(const [j,o] of residents.entries())if(j>i){const q=pigRoute(o,j,t);assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>1.9);}
}
assert.equal(getFarmProgression(9).cost,300);assert.equal(getFarmProgression(9).objectives[0].target,25);
assert.equal(getFarmProgression(10).nextFarmId,11);
console.log('Pig Farm: six residents, three planned connections, clear station access and unchanged progression PASS');
