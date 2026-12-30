import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {connectionGeometry,overlappingFootprints} from '../src/world/connection-geometry.js';
import {getConnectionBetween} from '../src/world/connections.js';
const unlock=(w,id,animate=false)=>{const p=w.prepareExpansion(id);assert.ok(p,'prepare '+id);assert.equal(w.commitExpansion(p,animate),true);assert.equal(w.commitExpansion(p,animate),false);};
const normal=createWorldRuntime(new THREE.Scene());
for(let id=2;id<=8;id++)unlock(normal,id);
assert.equal(normal.prepareExpansion(9),null);assert.equal(normal.navigation.isBlocked(45,30),true);assert.equal(normal.navigation.isBlocked(30,15),true);
const dev=createWorldRuntime(new THREE.Scene(),{sheepPreview:true});
for(let id=2;id<=8;id++){assert.equal(dev.prepareExpansion(9),null);unlock(dev,id);}
assert.equal(dev.getLoadedFarm(8).layout.openings.west,2);
assert.equal(dev.navigation.isBlocked(45,30),true);assert.equal(dev.navigation.isBlocked(30,15),true);
const geometry=connectionGeometry(getConnectionBetween(2,9));
assert.equal(overlappingFootprints(geometry.corridor,dev.getLoadedFarm(2).obstacles).length,0);
unlock(dev,9,true);
assert.equal(dev.navigation.isBlocked(45,30),true);assert.equal(dev.navigation.isBlocked(30,15),true);
for(let i=0;i<20;i++)dev.update(.1);
assert.deepEqual(dev.getLoadedFarmIds(),[1,2,3,4,5,6,7,8,9]);
const farm=dev.getLoadedFarm(9);assert.equal(farm.residents.size,6);assert.deepEqual(farm.layout.openings,{east:2});
for(const o of farm.obstacles)assert.equal(dev.navigation.isBlocked((o.minX+o.maxX)/2,(o.minZ+o.maxZ)/2),true,o.id);
for(const [from,to] of [[49.5,40.5],[40.5,49.5]]){
 const p=dev.navigation.move(from,30,to-from,0);assert.ok(Math.abs(p.x-to)<.01,'Rabbit-Sheep bidirectional');
}
assert.equal(dev.navigation.isBlocked(30,15),true,'Farm 02 shortcut remains closed');
for(const p of Object.values(farm.layout.approaches))assert.equal(dev.navigation.isBlocked(farm.tile.x+p.x,farm.tile.z+p.z),false);
assert.equal(dev.prepareExpansion(10),null);assert.equal(dev.navigation.isBlocked(15,30),true);assert.equal(dev.navigation.isBlocked(30,45),true);
assert.equal(normal.getLoadedFarm(9),null);assert.equal(normal.getFarmStatus(9).unlocked,false);
farm.updateSheepVisuals(0,'walk');
const first=farm.residents.get('cloud'),before=first.group.position.toArray();
dev.player.position.set(60,.1,30);dev.update(.2);assert.deepEqual(first.group.position.toArray(),before);
dev.player.position.set(30,.1,30);dev.update(.2);assert.notDeepEqual(first.group.position.toArray(),before);
const isolated=createWorldRuntime(new THREE.Scene(),{testExpansion:true,sheepPreview:true});unlock(isolated,3);assert.equal(isolated.prepareExpansion(4),null);assert.equal(isolated.prepareExpansion(9),null);
console.log('Sheep runtime: developer-only ownership, delayed Rabbit gate and closed Farm 02 shortcut, solid stations, Farm 10 closed and normal isolation PASS');
