import assert from 'node:assert/strict';
import { FARM_TILES, WORLD_BOUNDS } from '../src/world/registry.js';
import { FARM_CONNECTIONS, CONNECTION_SETTINGS } from '../src/world/connections.js';
import { FARM_TERRAIN_CLEARANCE, COUNTRYSIDE, countrysideHeight, countrysideGrid } from '../src/world/countryside-layout.js';
for (const {bounds:b} of [...FARM_TILES,...FARM_CONNECTIONS]) {
    for (let x=b.minX;x<=b.maxX;x+=.5) for(let z=b.minZ;z<=b.maxZ;z+=.5) assert.equal(countrysideHeight(x,z),COUNTRYSIDE.baseY);
}
assert.ok(FARM_TERRAIN_CLEARANCE > 0 && FARM_TERRAIN_CLEARANCE <= 0.025);
assert.equal(COUNTRYSIDE.baseY, CONNECTION_SETTINGS.groundHeight - FARM_TERRAIN_CLEARANCE);
for(let x=WORLD_BOUNDS.minX;x<=WORLD_BOUNDS.maxX;x+=.5) for(let z=WORLD_BOUNDS.minZ;z<=WORLD_BOUNDS.maxZ;z+=.5) assert.equal(countrysideHeight(x,z),COUNTRYSIDE.baseY);
console.log('Farm terrain datum: all reserved ground within 0.02 units of walkable surface PASS');
const g=countrysideGrid();
assert.ok(g.columns*g.rows*2<50000);
let min=Infinity,max=-Infinity;
for(let x=g.minX;x<=g.maxX;x+=2) for(let z=g.minZ;z<=g.maxZ;z+=2){
    const h=countrysideHeight(x,z); assert.ok(Number.isFinite(h)); assert.equal(h,countrysideHeight(x,z));
    assert.ok(h>=-1.65 && h<=COUNTRYSIDE.baseY+COUNTRYSIDE.maxRise);
    min=Math.min(min,h);max=Math.max(max,h);
}
assert.ok(max-min>5);
assert.equal(countrysideHeight(WORLD_BOUNDS.minX-3,0),COUNTRYSIDE.baseY);
console.log(`Countryside: 15 farms and ${FARM_CONNECTIONS.length} connections flat; ${g.columns*g.rows*2} triangles; deterministic rolling terrain PASS`);

import { countrysideSurface } from '../src/world/countryside-surface.js';
let roads=0, dirt=0;
for(let x=g.minX;x<=g.maxX;x+=1) for(let z=g.minZ;z<=g.maxZ;z+=1){
 const s=countrysideSurface(x,z); assert.deepEqual(s,countrysideSurface(x,z));
 for(const v of Object.values(s)) assert.ok(Number.isFinite(v)&&v>=0&&v<=1);
 if(x>=WORLD_BOUNDS.minX&&x<=WORLD_BOUNDS.maxX&&z>=WORLD_BOUNDS.minZ&&z<=WORLD_BOUNDS.maxZ) {assert.equal(s.road,0);assert.equal(s.dirt,0);}
 if(s.road>.8) roads++; if(s.dirt>.5) dirt++;
}
assert.ok(roads>100&&dirt>100);
console.log(`Countryside surface: ${roads} road and ${dirt} dirt sample points; reserved grid protected PASS`);

import { vegetationLayout,vergeLayout } from '../src/world/countryside-vegetation-layout.js';
const plants=vegetationLayout(); assert.deepEqual(plants,vegetationLayout());
assert.ok(plants.length>50 && plants.length<700);
for(const p of plants) {
 const d=Math.hypot(Math.max(WORLD_BOUNDS.minX-p.x,0,p.x-WORLD_BOUNDS.maxX),Math.max(WORLD_BOUNDS.minZ-p.z,0,p.z-WORLD_BOUNDS.maxZ));
 assert.ok(d>=22); assert.equal(countrysideSurface(p.x,p.z).road,0);
 assert.equal(p.y,countrysideHeight(p.x,p.z));
}
for(const kind of ['deciduous','pine','bush','flowers']) assert.ok(plants.some(p=>p.kind===kind));
console.log(`Countryside vegetation: ${plants.length} deterministic placements; reserved grid and roads protected PASS`);

import { ruralSites,ruralReserved,ruralRoad } from '../src/world/countryside-rural-layout.js';
assert.equal(ruralSites.length,4);
for(const s of ruralSites) { assert.ok(ruralReserved(s.x,s.z)); assert.ok(ruralRoad(s.x,s.z)); assert.ok(!ruralReserved(60,30)); }
for(const p of plants) assert.ok(!ruralReserved(p.x,p.z,3) && !ruralRoad(p.x,p.z));
console.log('Four rural properties; vegetation clearance and reserved grid PASS');

import { ponds,waterY,waterReserved,streamX } from '../src/world/countryside-water-layout.js';
for(const p of ponds) assert.ok(countrysideHeight(p.x,p.z)<waterY);
for(let z=g.minZ;z<=g.maxZ;z+=2) assert.ok(countrysideHeight(streamX(z),z)<waterY);
for(const p of plants) assert.ok(!waterReserved(p.x,p.z,5));
for(let x=g.minX;x<=g.maxX;x++) for(let z=g.minZ;z<=g.maxZ;z++) if(waterReserved(x,z,5)) {assert.ok(!ruralReserved(x,z));assert.equal(countrysideSurface(x,z).road,0);}
console.log('Two ponds and stream; terrain depressions, road/property clearance and vegetation protection PASS');

import {nearRiverZ,nearRiverY,nearRiverDistance} from '../src/world/countryside-water-layout.js';
for(let x=WORLD_BOUNDS.minX;x<=WORLD_BOUNDS.maxX;x+=.5) {
 const z=nearRiverZ(x); assert.ok(countrysideHeight(x,z)<nearRiverY);
 assert.ok(Math.abs(COUNTRYSIDE.baseY-nearRiverY-.1)<1e-9);
 assert.ok(WORLD_BOUNDS.minZ-z<7);
}
for(let x=g.minX;x<=g.maxX;x++) for(let z=g.minZ;z<=g.maxZ;z++) if(nearRiverDistance(x,z)<1) {assert.equal(countrysideSurface(x,z).road,0);assert.ok(!ruralReserved(x,z));}
console.log('Near-farm river: continuous channel, road and property clearance PASS');

import { SKY, cloudLayout, cloudX } from '../src/world/countryside-sky-layout.js';
assert.deepEqual(cloudLayout(),cloudLayout());
assert.equal(cloudLayout().length,18);
for(const c of cloudLayout()) {assert.ok(c.y>=24 && c.y<=36);assert.ok(c.size>0);for(let t=0;t<1000;t+=3) assert.ok(Math.abs(cloudX(c.x,t))<=100);}
assert.ok(SKY.fogNear<SKY.fogFar && SKY.fogFar<150);
console.log('Sky layout: 18 deterministic cloud clusters; bounded drift and fog range PASS');

const verge=vergeLayout();
assert.deepEqual(verge,vergeLayout());
assert.ok(verge.length>100);
for(const [x,,z,w,,d] of verge){
    assert.ok(z+d < -12 || z-d>WORLD_BOUNDS.maxZ || x+w < -12 || x-w>WORLD_BOUNDS.maxX);
    if(z< -12)assert.ok(Math.abs(x-6)>w+1.5);
}
