import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
const unlock=(w,id,animate=false)=>{const p=w.prepareExpansion(id);assert.ok(p,'prepare '+id);assert.equal(w.commitExpansion(p,animate),true);assert.equal(w.commitExpansion(p,animate),false);};
const normal=createWorldRuntime(new THREE.Scene());
for(let id=2;id<=7;id++)unlock(normal,id);
assert.ok(normal.prepareExpansion(8));assert.equal(normal.navigation.isBlocked(75,30),true);assert.equal(normal.navigation.isBlocked(60,15),true);
const dev=createWorldRuntime(new THREE.Scene(),{rabbitPreview:true});
for(let id=2;id<=7;id++){
 assert.equal(dev.prepareExpansion(8),null);
 unlock(dev,id);
}
assert.equal(dev.navigation.isBlocked(75,30),true);assert.equal(dev.navigation.isBlocked(60,15),true);
assert.equal(dev.getLoadedFarm(7).layout.openings.west,2);
unlock(dev,8,true);
assert.equal(dev.navigation.isBlocked(75,30),true);assert.equal(dev.navigation.isBlocked(60,15),true);
for(let i=0;i<20;i++)dev.update(.1);
assert.deepEqual(dev.getLoadedFarmIds(),[1,2,3,4,5,6,7,8]);
const farm=dev.getLoadedFarm(8);assert.equal(farm.residents.size,6);assert.equal(farm.beds.size,4);assert.deepEqual(farm.layout.openings,{east:2,north:2});
for(const o of farm.obstacles)assert.equal(dev.navigation.isBlocked((o.minX+o.maxX)/2,(o.minZ+o.maxZ)/2),true,o.id);
for(const [from,to] of [[79.5,70.5],[70.5,79.5]]){
 const p=dev.navigation.move(from,30,to-from,0);assert.ok(Math.abs(p.x-to)<.01,'Duck-Rabbit bidirectional');
}
for(const [from,to] of [[10.5,19.5],[19.5,10.5]]){
 const p=dev.navigation.move(60,from,0,to-from);assert.ok(Math.abs(p.z-to)<.01,'Berry-Rabbit bidirectional');
}
for(const p of Object.values(farm.layout.approaches))assert.equal(dev.navigation.isBlocked(farm.tile.x+p.x,farm.tile.z+p.z),false);
assert.equal(dev.prepareExpansion(9),null);assert.equal(dev.navigation.isBlocked(45,30),true);
assert.equal(normal.getFarmStatus(8).unlocked,false);
assert.equal(normal.getLoadedFarm(8),null);
unlock(normal,8,true);
assert.equal(normal.navigation.isBlocked(75,30),true);assert.equal(normal.navigation.isBlocked(60,15),true);
for(let i=0;i<20;i++)normal.update(.1);
assert.equal(normal.navigation.isBlocked(75,30),false);assert.equal(normal.navigation.isBlocked(60,15),false);
assert.equal(normal.getLoadedFarm(8).residents.size,6);assert.equal(normal.prepareExpansion(9),null);
assert.equal(normal.navigation.isBlocked(45,30),true);
const first=farm.residents.get('clover'),before=first.group.position.toArray();
dev.player.position.set(90,.1,30);dev.update(.2);assert.deepEqual(first.group.position.toArray(),before);
dev.player.position.set(60,.1,30);dev.update(.2);assert.notDeepEqual(first.group.position.toArray(),before);
farm.updateRabbitVisuals(0,'sleep');
for(const r of farm.residents.values()){
 assert.equal(r.resting,true);const s=farm.layout.stalls.find(s=>s.id===r.site.stallId);
 assert.equal(r.group.position.x,s.x);assert.equal(r.group.position.z,s.z);
 assert.equal(r.model.root.getObjectByName('eye').visible,false);
 r.model.root.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(r.model.root,true);
 assert.ok(b.min.x>=farm.tile.x+s.x-.37&&b.max.x<=farm.tile.x+s.x+.37,'sleeping model fits stall '+s.id);
}
farm.updateRabbitVisuals(0,'idle');assert.ok([...farm.residents.values()].every(r=>!r.resting));
const isolated=createWorldRuntime(new THREE.Scene(),{testExpansion:true,rabbitPreview:true});unlock(isolated,3);assert.equal(isolated.prepareExpansion(4),null);assert.equal(isolated.prepareExpansion(8),null);
console.log('Rabbit runtime: normal and developer ownership, two gated bidirectional links, no progression bypass, solid beds and sleep pose fit PASS');
