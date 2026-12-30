import assert from 'node:assert/strict';
import {pigFarmLayout,pigRestRoute,pigRestPose,pigRestPlace} from '../src/world/pig-layout.js';
const l=pigFarmLayout(),{residents,obstacles,tile}=l;
assert.ok(Math.abs(l.mud.width*l.mud.depth/(8.66*5.196)-2.5)<.01);
const sign=obstacles.find(o=>o.id==='pig-pit-sign');assert.ok(sign);
for(const [i,site] of residents.entries()){
 const p=pigRestPlace(i),shelter=obstacles.find(o=>o.id==='pig-shelter');
 assert.ok(tile.x+p.x-.4>shelter.minX&&tile.x+p.x+.4<shelter.maxX);
 assert.ok(tile.z+p.z>shelter.minZ&&tile.z+p.z<shelter.maxZ);
 const offset=i*40+202;
 for(const phase of [215,217,220,224.9]){
  const t=(phase-offset+480)%240;
  assert.deepEqual(pigRestRoute(site,i,t),pigRestPose(i),'rest stays stationary in the shelter');
 }
 for(let t=0;t<240;t+=.05){
  const a=pigRestRoute(site,i,t),b=pigRestRoute(site,i,t+.001);
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.01,'route continuity');
  if(a.resting)assert.deepEqual(a,pigRestPose(i));
  if(!a.resting&&a.pose!=='walk'&&b.pose===a.pose)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-8);
  for(const o of obstacles){
   if(o.id==='pig-shelter')continue;
   const x=tile.x+a.x,z=tile.z+a.z,r=.35*a.scale;
   assert.ok(!(x+r>o.minX&&x-r<o.maxX&&z+r>o.minZ&&z-r<o.maxZ),'route hits '+o.id);
  }
 }
}
for(let t=0;t<240;t+=.1){
 const routes=residents.map((r,i)=>pigRestRoute(r,i,t));
 for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++)
  assert.ok(Math.hypot(routes[i].x-routes[j].x,routes[i].z-routes[j].z)>1.15,'pig separation');
}
console.log('Pig rest: staggered stationary shelter naps, clear journeys, no sliding, THE PIT sign and 2.5x mud area PASS');
