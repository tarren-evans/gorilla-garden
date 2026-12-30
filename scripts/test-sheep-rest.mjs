import assert from 'node:assert/strict';
import {sheepFarmLayout,sheepRoute,sheepRestRoute,sheepRestPose,sheepFlowerSites,SHEEP_REST} from '../src/world/sheep-layout.js';
import {getFarmTile} from '../src/world/registry.js';
const layout=sheepFarmLayout(),{residents,stalls,tile}=layout;
assert.deepEqual(layout.openings,{east:2});
const expected={north:1,east:9,south:11};
for(const [side,id] of Object.entries(expected))assert.equal(getFarmTile(10).neighbors[side],id);
assert.deepEqual(sheepFlowerSites(layout),sheepFlowerSites(layout));
const flowers=sheepFlowerSites(layout);assert.ok(flowers.length>=80,flowers.length);
for(const f of flowers){
 assert.ok(Math.abs(f.x)<=11.3&&Math.abs(f.z)<=11.3);
 assert.ok(!layout.obstacles.some(o=>tile.x+f.x>o.minX-.35&&tile.x+f.x<o.maxX+.35&&tile.z+f.z>o.minZ-.35&&tile.z+f.z<o.maxZ+.35));
 assert.ok(Object.values(layout.approaches).every(p=>Math.hypot(f.x-p.x,f.z-p.z)>=.95));
}
for(const [i,r] of residents.entries()){
 const stall=stalls[i], offset=i*40+202;
 for(const phase of [215,217,220,224.9]){
  const t=(phase-offset+480)%240,p=sheepRestRoute(r,i,t,stall),expected=sheepRestPose(stall);
  assert.deepEqual(p,expected,'sleeping sheep stays still in own stall');
 }
 for(let t=0;t<240;t+=.05){
  const a=sheepRestRoute(r,i,t,stall),b=sheepRestRoute(r,i,t+.001,stall);
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.01,'continuous travel');
  if(a.resting)assert.deepEqual(a,sheepRestPose(stall));
  if(!a.resting&&a.pose!=='walk'&&b.pose===a.pose)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-8,'no grazing slide');
 }
}
console.log('Sheep sleep: stationary staggered shelter rests, continuous journeys, no grazing slide, flower clearance and Farm 10 intersection PASS');
