import assert from 'node:assert/strict';
import {Group,Box3} from 'three';
import {farmerProfile} from '../src/data/farmer-profile.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';
import {dressGardener, applyFarmerStyle} from '../src/world/gardener.js';
import {createPlayerAnimation} from '../src/player/animation.js';
import {createFirstPersonLimbs} from '../src/player/first-person-limbs.js';
import {getSaveKeys} from '../src/data/adventure-save.js';

const storage=createMemoryStorage();
storage.setItem(getSaveKeys().primary,'keep');
const profile=farmerProfile(storage);
assert.deepEqual(profile.current,{style:'classic',names:{classic:'John',daisy:'Joanne'}});
assert.ok(profile.save({style:'daisy',names:{classic:' Ash ',daisy:' Zoë 🌻 '}}));
assert.deepEqual(farmerProfile(storage).current,{style:'daisy',names:{classic:'Ash',daisy:'Zoë 🌻'}});
assert.equal(storage.getItem(getSaveKeys().primary),'keep');
assert.equal(farmerProfile(createMemoryStorage()).current.style,'classic');
assert.equal(farmerProfile({getItem:()=>'{'}).current.style,'classic');
const unavailable=farmerProfile(null);
assert.equal(unavailable.save({style:'daisy',names:{classic:1,daisy:'Bee'}}),false);
assert.equal(unavailable.current.names.daisy,'Bee');
profile.save({style:'unknown',names:{classic:' ',daisy:'a'.repeat(20)}});
assert.deepEqual(profile.current,{style:'classic',names:{classic:'John',daisy:'a'.repeat(18)}});

const player=new Group(),avatar=new Group();
player.add(avatar);
dressGardener(avatar);
createPlayerAnimation(player,avatar);
createFirstPersonLimbs(player,avatar);
const other=avatar.clone(true);
const sleeve=root=>root.getObjectByName('Sleeve').material;
const original=sleeve(avatar);
for(const style of ['daisy','classic']){
 applyFarmerStyle(player,style);
 const shirt=avatar.getObjectByName('Sunflower shirt');
 const caps=shirt.children.filter(child=>child.name==='Shoulder cap');
 assert.equal(caps.length,2);
 for(const cap of caps){
  const arm=avatar.getObjectByName(cap.position.x<0?'Left Shoulder':'Right Shoulder');
  const sleeve=arm.getObjectByName('Sleeve');
  assert.equal(cap.material,sleeve.material);
  for(const z of [0,1.93,2.26,2.59]){
   arm.rotation.z=z;avatar.updateMatrixWorld(true);
   assert.ok(new Box3().setFromObject(cap).intersectsBox(new Box3().setFromObject(sleeve)));
  }
  arm.rotation.z=0;
 }
 assert.equal(avatar.getObjectByName('Fringe').scale.y,style==='daisy'?.32:1);
 assert.equal(avatar.getObjectByName('Freckles').scale.x,style==='daisy'?1.46:1);
 assert.equal(avatar.getObjectByName('Flower braids').visible,style==='daisy');
 assert.equal(avatar.getObjectByName('Hat daisy').visible,style==='daisy');
 assert.equal(sleeve(avatar)===original,style==='classic');
 assert.equal(sleeve(player.getObjectByName('First Person Limbs')),sleeve(avatar));
 assert.equal(sleeve(other),original);
}
console.log('PASS farmer variants, camera rigs, names, persistence and isolation');
