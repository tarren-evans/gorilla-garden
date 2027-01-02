import {createRoute} from '../src/world/quest-trail.js';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {family,makeDog} from '../src/world/dog-model.js';
import {lane,homeX,homeZ,elevation} from '../src/world/homestead-layout.js';

// The two minis should carry a level back past the rear legs, with
// sufficient coat around the hip, without extra meshes or a tail.
for(const spec of family.filter(d=>['Kona','Ziggy'].includes(d.name))){
 const {dog,animate}=makeDog(new Scene(),spec);
 const body=dog.getObjectByName('collar').parent;
 const geo=body.children[0].geometry;
 const pos=geo.attributes.position;
 let top=-Infinity,width=0;
 for(let i=0;i<pos.count;i++){
  if(Math.abs(pos.getZ(i)+.49)>.055)continue;
  top=Math.max(top,pos.getY(i));
  width=Math.max(width,Math.abs(pos.getX(i)));
 }
 assert.ok(top>.88&&width>.29,spec.name+' rounded hips');
 for(let i=1;i<=60;i++){
  animate(i/60,3.5/60,1/60,false);
  assert.ok(!dog.getObjectByName('Tail'));
  assert.equal(body.children[0].geometry,geo);
 }
}
const scene=new Scene(),world=createWorldRuntime(scene),p=world.player.position;
const {dogs,navigation:nav}=world;
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
assert.deepEqual(family.map(d=>d.name),['Rue','Ziggy','Fiona','Kona','Oakland']);
assert.equal(dogs.walking,undefined);
for(const spec of family){
 const dog=scene.getObjectByName(spec.name);
 assert.equal(dog.getObjectByName('collar-tag').userData.name,spec.name);
 assert.equal(!!dog.getObjectByName('Tail'),!['Kona','Ziggy'].includes(spec.name));
 const home=dog.position.clone();
 p.set(homeX,0,homeZ+8);
 for(let i=0;i<183;i++)world.update(.05);
 if(spec.rests)assert.ok(distance(home,dog.position)<.01);
 else assert.ok(distance(home,dog.position)>.05,spec.name+' wanders');
 p.copy(dog.position);
 assert.equal(dogs.nearest(),spec.name);
 dogs.toggle(spec.name);
 assert.equal(dogs.walking,spec.name);
 function walk(x,z){
  const steps=Math.ceil(Math.hypot(x-p.x,z-p.z)/.166);
  for(let i=steps;i>0;i--){
   const before=dog.position.clone();
   p.x+=(x-p.x)/i;p.z+=(z-p.z)/i;
   world.update(.05);
   assert.ok(!nav.isBlocked(p.x,p.z));
   assert.ok(!nav.isBlocked(dog.position.x,dog.position.z));
   assert.ok(distance(p,dog.position)<3,spec.name+' keeps up');
   assert.ok(distance(before,dog.position)<.26,'continuous motion');
   assert.ok(Math.abs(dog.position.y-.105-elevation(dog.position.x,dog.position.z))<.001);
  }
 }
 // Dogs can now be behind the house. Walk around it to the front gate.
 for(const q of createRoute(nav)(p,{x:homeX,z:homeZ+7,range:.7},160))walk(q.x,q.z);
 walk(homeX,homeZ+7);
 for(const q of lane.slice().reverse())walk(q.x,q.z);
 walk(6,-10);
 dogs.toggle(spec.name);
 assert.equal(dogs.walking,undefined);
 for(let i=0;i<560;i++){
  const before=dog.position.clone();
  world.update(.05);
  assert.ok(distance(before,dog.position)<.194,'no recall jumps');
  assert.ok(!nav.isBlocked(dog.position.x,dog.position.z));
 }
 assert.ok(distance({x:homeX+spec.x,z:homeZ+spec.z},dog.position)<2.8,'back home');
}
dogs.restore('unknown');
assert.equal(dogs.walking,undefined);
dogs.restore('Fiona');
assert.equal(dogs.walking,'Fiona');
assert.ok(distance(scene.getObjectByName('Fiona').position,p)>1);
console.log('PASS five collars, tails, roaming, following, hill, bridge, return and restore');
