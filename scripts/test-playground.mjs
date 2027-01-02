import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {createRoute} from '../src/world/quest-trail.js';

const scene=new Scene();
const w=createWorldRuntime(scene),nav=w.navigation,play=w.playground,p=w.player.position;
const route=createRoute(nav);
for(const [kind,x,z] of [['jump',55,-62],['swing',64,-68],['rock',55,-68.4],['sand',65,-59.5]]){
 assert(!nav.isBlocked(x,z),kind);
 for(const side of [-1,1]){
  const path=route({x:60+side*5.5,z:-47},{x,z,range:.75},180);
  assert(path.length&&Math.hypot(path.at(-1).x-x,path.at(-1).z-z)<.76,kind);
 }
 p.set(x,0,z);w.update(0);
 const start=p.clone();
 assert.equal(play.nearby(),kind);
 assert(play.act());
 if(kind==='sand'){
  const castle=scene.getObjectByName('Sandcastle');
  assert(castle.visible);assert(play.act());assert(!castle.visible);
  assert.equal(castle.parent.children.filter(c=>c.name==='Toy').length,4);
 }else{
  assert(play.riding);assert.deepEqual(play.origin,start);
  w.update(.5);assert(p.y>start.y);
  for(let j=0;j<100;j++)w.update(.05);
  assert(!play.riding);assert.deepEqual(p,start);
  assert(play.act());w.update(.1);assert(play.act());assert.deepEqual(p,start);
 }
}
p.set(6,0,-19);w.update(0);
assert.equal(play.nearby(),'fish');
assert(scene.getObjectByName('Bridge fishing').visible);
assert.equal(play.describe().label,'Pick up rod');assert(play.act());w.update(.5);
assert.equal(play.describe().label,'Cast line');assert(play.act());assert(!play.act());
const rig=scene.getObjectByName('Bridge fishing');
const tip=rig.getObjectByName('Rod tip');
w.update(1);
const slack=tip.position.y;
w.update(1);w.update(.5);
assert(tip.position.y<slack-.3);
const line=rig.children.filter(m=>m.name==='Fishing line');
assert.equal(line.length,16);
const end=(m,sign)=>p.clone().set(0,sign*m.scale.y/2,0).applyQuaternion(m.quaternion).add(m.position);
for(let i=1;i<line.length;i++)assert(end(line[i-1],1).distanceTo(end(line[i],-1))<1e-5);
assert(end(line[3],1).distanceTo(tip.position)<1e-5);
w.update(30);assert.equal(play.describe().label,'Reel in!');
assert(play.act());w.update(.7);assert(scene.getObjectByName('Bridge fishing').getObjectByName('Leaping salmon').visible);
w.update(.6);assert(rig.getObjectByName('Landing net').visible);
const salmon=rig.getObjectByName('Leaping salmon');
const held=salmon.position.clone();
w.update(.76);assert(salmon.position.x>held.x&&salmon.position.y>held.y);
w.update(.87);assert(!salmon.visible);
w.update(.9);assert(!play.fishingView);assert.equal(play.describe().label,'Pick up rod');
assert(play.act());p.z=-15;w.update(.1);p.z=-19;w.update(.1);assert.equal(play.describe().label,'Pick up rod');
p.set(60,0,-72);
const visited=new Set();
for(let i=0;i<450;i++){
 w.update(.08);
 for(const n of ['Rue','Fiona','Ziggy','Kona','Oakland']){
  const q=scene.getObjectByName(n).position;
  assert(!nav.isBlocked(q.x,q.z),n);
  if(q.z<-63)visited.add(n);
 }
}
assert.deepEqual(visited,new Set(['Rue','Fiona','Ziggy','Kona']));
console.log('PASS backyard routes, dog visits, rides, sandbox, fishing and release');
