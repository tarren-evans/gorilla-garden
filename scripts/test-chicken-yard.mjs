import assert from 'node:assert/strict';
import { chickenFarmLayout } from '../src/world/chicken-layout.js';
import { overlappingFootprints } from '../src/world/connection-geometry.js';
import { chickenPathTiles,chickenYardPose } from '../src/world/chicken-yard.js';
const layout=chickenFarmLayout(),{tile,obstacles,residents}=layout;
const slabs=chickenPathTiles(layout);
assert.ok(slabs.length>0&&slabs.length<60);
for(const [i,slab] of slabs.entries()){
    assert.equal(overlappingFootprints(slab,obstacles).length,0,slab.id);
    assert.equal(overlappingFootprints(slab,slabs.slice(i+1)).length,0,slab.id);
    assert.ok(slab.maxX>slab.minX&&slab.maxZ>slab.minZ);
}
const contains=(r,x,z)=>x>r.minX+1e-8&&x<r.maxX-1e-8&&z>r.minZ+1e-8&&z<r.maxZ-1e-8;
// Verify that every sample is covered by the same union as the approved plan.
for(let x=-11.94;x<12;x+=.19)for(let z=-11.94;z<12;z+=.19){
    const wx=tile.x+x,wz=tile.z+z;
    // Internal tile boundaries may be covered by two adjacent closed faces, not overlapping area.
    const onEdge=slabs.some(s=>[s.minX,s.maxX].some(v=>Math.abs(v-wx)<1e-8)||[s.minZ,s.maxZ].some(v=>Math.abs(v-wz)<1e-8));
    if(!onEdge)assert.equal(slabs.some(s=>contains(s,wx,wz)),layout.paths.some(s=>contains(s,wx,wz)));
}
const area=(p,r)=>({minX:tile.x+p.x-r,maxX:tile.x+p.x+r,minZ:tile.z+p.z-r,maxZ:tile.z+p.z+r});
const poses=new Set();
for(let t=0;t<24;t+=.13){
    const flock=residents.map((r,i)=>chickenYardPose(r,i,t));
    for(const [i,p] of flock.entries()){
        poses.add(p.pose);
        assert.equal(overlappingFootprints(area(p,.83),obstacles).length,0,residents[i].id);
        assert.ok(Math.abs(p.x)+.83<11.5&&Math.abs(p.z)+.83<11.5);
        for(const other of flock.slice(i+1))assert.ok(Math.hypot(p.x-other.x,p.z-other.z)>1.45,'Resident separation');
        assert.deepEqual(p,chickenYardPose(residents[i],i,t));
    }
}
assert.deepEqual([...poses].sort(),['idle','peck','walk']);
assert.throws(()=>chickenYardPose(residents[0],0,-1),RangeError);
console.log('Chicken yard: exact non-overlapping gravel union, six bounded separated roaming routes, deterministic shared behavior PASS');
