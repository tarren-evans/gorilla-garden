import assert from 'node:assert/strict';
import {Scene,Group} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {brambleRunner} from '../src/world/bramble-runner.js';
const world=createWorldRuntime(new Scene(),{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true,tropicalPreview:true,junglePreview:true,finalePreview:true});
for(let i=2;i<=15;i++)assert(world.commitExpansion(world.prepareExpansion(i),false));
const nav=world.navigation,actor=new Group(),runner=brambleRunner(nav,actor),q=actor.position;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function nearest(x,z){
 for(let r=0;r<6;r+=.5)for(let i=0;i<16;i++){
  const t={x:x+r*Math.cos(i*Math.PI/8),z:z+r*Math.sin(i*Math.PI/8)};
  if(!nav.isBlocked(t.x,t.z))return t;
 }
 throw Error('no open approach');
}
let trials=0,worst=0;
const failed=[];
function run(a,b,label,dt){
 runner.reset();q.set(a.x,.1,a.z);actor.rotation.y=0;
 let idle=0;
 for(let i=0;i<30/dt;i++){
  const d=dist(q,b),direct=d<18&&runner.clear(q,b);
  if(d<1.22&&direct){trials++;return;}
  const yaw=actor.rotation.y;
  const moved=runner.advance(dt,b,5,direct);
  assert(!nav.isBlocked(q.x,q.z),label);
  assert(moved<=5*dt+.00001);
  assert(Math.abs(actor.rotation.y-yaw)<=Math.PI*(1-Math.exp(-10*dt))+.00001);
  idle=moved?0:idle+dt;worst=Math.max(worst,idle);
  if(idle>2)break;
 }
 failed.push([label,q.x,q.z,b.x,b.z]);
}
for(const road of world.openRoads()){
 for(const sign of [-1,1]){
  const a=world.tiles[road.from-1],b=world.tiles[road.to-1];
  const x=road.axis==='x',offset=sign*8;
  const from=nearest(a.x+(x?0:offset),a.z+(x?offset:0));
  const to=nearest(b.x-(x?0:offset),b.z-(x?offset:0));
  run(from,to,a.id+' to '+b.id,1/60);
  run(to,from,b.id+' to '+a.id,1/30);
 }
}
run({x:6,z:-12},{x:60,z:-47},'porch',1/60);
run({x:60,z:-47},{x:6,z:-12},'dawn',1/60);
console.log({roads:world.openRoads().length,trials,worst,failures:failed.length},failed.slice(0,8));
assert.equal(failed.length,0);
assert.equal(trials,world.openRoads().length*4+2);
assert(worst<.5,'route search stalled');
assert(world.openRoads().length>=18);
