import assert from 'node:assert/strict';
import {rabbitFarmLayout,rabbitRestRoute} from '../src/world/rabbit-layout.js';
const l=rabbitFarmLayout({berryShortcut:true});
for(const [i,r] of l.residents.entries()){
 const stall=l.stalls.find(s=>s.id===r.stallId);
 let rest=0,walk=0,last=null;
 for(let t=0;t<168;t+=.025){
  const p=rabbitRestRoute(r,i,t,stall);assert.deepEqual(p,rabbitRestRoute(r,i,t,stall));
  if(last)assert.ok(Math.hypot(p.x-last.x,p.z-last.z)<.16,r.id+' discontinuity');last=p;
  if(p.resting){rest++;assert.equal(p.pose,'sleep');assert.equal(p.x,stall.x);assert.equal(p.z,stall.z);assert.equal(p.scale,.72);}
  else walk++;
  assert.ok(p.x>-11&&p.x<11&&p.z>-11&&p.z<11);
  if(p.z>6.5&&p.x>4.5){assert.ok(Math.abs(p.x-stall.x)<.01);assert.ok(p.scale<=.73);}
 }
 assert.ok(rest>0&&walk>rest,r.id);
}
for(let t=0;t<84;t+=.1)assert.ok(l.residents.filter((r,i)=>rabbitRestRoute(r,i,t,l.stalls[i]).resting).length<6);
console.log('Rabbit resting: staggered permanent residents, continuous hutch approach and return, bounded sleeping position PASS');
