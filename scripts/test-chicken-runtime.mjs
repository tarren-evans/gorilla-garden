import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {resolveDeveloperMode,createMemoryStorage} from '../src/data/developer-mode.js';
function unlock(w,id,animate=false){
    const p=w.prepareExpansion(id);assert.ok(p,'prepare '+id);
    assert.equal(w.commitExpansion(p,animate),true);
    assert.equal(w.commitExpansion(p,animate),false);
}
const normal=createWorldRuntime(new THREE.Scene());
for(const id of [2,3,4,5])unlock(normal,id);
assert.ok(normal.prepareExpansion(6));
assert.equal(normal.getFarmStatus(6).unlocked,false);
assert.equal(normal.navigation.isBlocked(120,15),true);
const dev=createWorldRuntime(new THREE.Scene(),{chickenPreview:true});
for(const id of [2,3,4,5])unlock(dev,id);
assert.equal(dev.navigation.isBlocked(120,15),true);
assert.equal(dev.getFarmStatus(6).loaded,false);
unlock(dev,6,true);
assert.equal(dev.navigation.isBlocked(120,15),true);
for(let i=0;i<14;i++)dev.update(.10);
assert.deepEqual(dev.getLoadedFarmIds(),[1,2,3,4,5,6]);
const f=dev.getLoadedFarm(6);assert.equal(f.residents.size,6);
assert.equal(dev.navigation.isBlocked(f.tile.x,f.tile.z),false);
for(const o of f.obstacles)assert.equal(dev.navigation.isBlocked((o.minX+o.maxX)/2,(o.minZ+o.maxZ)/2),true,o.id);
for(const [from,to] of [[10.5,19.5],[19.5,10.5]]){
    const position=dev.navigation.move(120,from,0,to-from);
    assert.ok(Math.abs(position.z-to)<.01,'Bidirectional traverse '+from);
}
assert.ok(dev.prepareExpansion(7));assert.equal(dev.getFarmStatus(7).unlocked,false);
assert.equal(dev.navigation.isBlocked(105,30),true);
const initial=f.residents.get('becki').group.position.toArray();
dev.player.position.set(120,.1,0);dev.update(.2);
assert.deepEqual(f.residents.get('becki').group.position.toArray(),initial,'Unvisited flock animates');
dev.player.position.set(120,.1,30);dev.update(.2);
assert.notDeepEqual(f.residents.get('becki').group.position.toArray(),initial,'Visited flock did not animate');
assert.equal(normal.getLoadedFarm(6),null);
unlock(normal,6);assert.equal(normal.getFarmStatus(6).unlocked,true);
assert.equal(normal.getLoadedFarm(6).residents.size,6);
const isolated=createWorldRuntime(new THREE.Scene(),{testExpansion:true,chickenPreview:true});
unlock(isolated,3);assert.equal(isolated.prepareExpansion(4),null);assert.equal(isolated.prepareExpansion(6),null);
assert.equal(resolveDeveloperMode({hostname:'127.0.0.1',search:'?dev=1'},true),true);
assert.equal(resolveDeveloperMode({hostname:'127.0.0.1',search:'?dev=1'},false),false);
assert.equal(resolveDeveloperMode({hostname:'example.com',search:'?dev=1'},true),false);
const storage=createMemoryStorage(),other=createMemoryStorage();
storage.setItem('chicken-preview','6');assert.equal(other.getItem('chicken-preview'),null);
console.log('Chicken runtime: owned Farm 06, gated north/south traversal, solid station footprints, Farm 07 prepared but locked, animation suspension and sandbox isolation PASS');
