import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {connectionGeometry,overlappingFootprints} from '../src/world/connection-geometry.js';
import {getConnectionBetween} from '../src/world/connections.js';
const unlock=(w,id,animate=false)=>{const p=w.prepareExpansion(id);assert.ok(p,'prepare '+id);assert.equal(w.commitExpansion(p,animate),true);assert.equal(w.commitExpansion(p,animate),false);};
const normal=createWorldRuntime(new THREE.Scene());
for(let id=2;id<=8;id++)unlock(normal,id);
assert.equal(normal.prepareExpansion(9),null);assert.equal(normal.prepareExpansion(10),null);
const dev=createWorldRuntime(new THREE.Scene(),{sheepPreview:true,pigPreview:true});
for(let id=2;id<=9;id++){assert.equal(dev.prepareExpansion(10),null);unlock(dev,id);}
assert.equal(dev.getLoadedFarm(9).layout.openings.west,2);
assert.equal(dev.navigation.isBlocked(15,30),true);assert.equal(dev.navigation.isBlocked(0,15),true);
const corridor=connectionGeometry(getConnectionBetween(1,10)).corridor;
assert.equal(overlappingFootprints(corridor,dev.firstFarm.collisions.obstacles).length,0,'Farm 01 shortcut clearance');
unlock(dev,10,true);
assert.equal(dev.navigation.isBlocked(15,30),true);assert.equal(dev.navigation.isBlocked(0,15),true);
for(let i=0;i<20;i++)dev.update(.1);
assert.deepEqual(dev.getLoadedFarmIds(),[1,2,3,4,5,6,7,8,9,10]);
const farm=dev.getLoadedFarm(10);assert.equal(farm.residents.size,6);assert.deepEqual(farm.layout.openings,{east:2,north:2});
for(const o of farm.obstacles)assert.equal(dev.navigation.isBlocked((o.minX+o.maxX)/2,(o.minZ+o.maxZ)/2),true,o.id);
assert.equal(dev.navigation.isBlocked(farm.tile.x+farm.layout.mud.x,farm.tile.z+farm.layout.mud.z),false,'mud is walkable');
for(const [from,to] of [[19.5,10.5],[10.5,19.5]]){
 const p=dev.navigation.move(from,30,to-from,0);assert.ok(Math.abs(p.x-to)<.01,'Sheep-Pig bidirectional');
}
for(const [from,to] of [[10.5,19.5],[19.5,10.5]]){
 const p=dev.navigation.move(0,from,0,to-from);assert.ok(Math.abs(p.z-to)<.01,'Garden-Pig bidirectional');
}
for(const p of Object.values(farm.layout.approaches))assert.equal(dev.navigation.isBlocked(farm.tile.x+p.x,farm.tile.z+p.z),false);
assert.equal(dev.prepareExpansion(11),null);assert.equal(dev.navigation.isBlocked(0,45),true);
assert.equal(normal.getLoadedFarm(10),null);assert.equal(normal.getFarmStatus(10).unlocked,false);
const pig=farm.residents.get('poppy'),before=pig.group.position.toArray();
dev.player.position.set(30,.1,30);dev.update(.2);assert.deepEqual(pig.group.position.toArray(),before);
dev.player.position.set(0,.1,30);dev.update(.2);assert.notDeepEqual(pig.group.position.toArray(),before);
const isolated=createWorldRuntime(new THREE.Scene(),{testExpansion:true,sheepPreview:true,pigPreview:true});
unlock(isolated,3);assert.equal(isolated.prepareExpansion(9),null);assert.equal(isolated.prepareExpansion(10),null);
console.log('Pig runtime: developer gating, gated two-way Farm 01 and Farm 09 traversal, Farm 11 closed and isolation PASS');
