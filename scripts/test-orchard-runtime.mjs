import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorldRuntime } from '../src/world/runtime.js';
import { getFarmTile } from '../src/world/registry.js';
import { resolveDeveloperMode, createMemoryStorage } from '../src/data/developer-mode.js';

function unlock(world,id,animate=false) {
    const prepared=world.prepareExpansion(id);
    assert.ok(prepared,'prepare '+id);
    assert.equal(world.commitExpansion(prepared,animate),true);
    assert.equal(world.commitExpansion(prepared,animate),false);
}
const normal=createWorldRuntime(new THREE.Scene());
assert.equal(normal.prepareExpansion(4),null);
unlock(normal,2);unlock(normal,3);
assert.ok(normal.prepareExpansion(4));
assert.equal(normal.commitExpansion({id:4}),false);
assert.equal(normal.getFarmStatus(4).unlocked,false);
assert.deepEqual(normal.getLoadedFarmIds(),[1,2,3]);
assert.equal(normal.navigation.isBlocked(90,0),true);
const preview=createWorldRuntime(new THREE.Scene(),{orchardPreview:true});
assert.equal(preview.prepareExpansion(4),null);
unlock(preview,2);unlock(preview,3);
assert.equal(preview.navigation.isBlocked(90,0),true);
unlock(preview,4,true);
assert.equal(preview.navigation.isBlocked(90,0),true,'gate must finish opening');
for(let i=0;i<14;i++)preview.update(.1);
assert.deepEqual(preview.getLoadedFarmIds(),[1,2,3,4]);
assert.equal(preview.getFarmStatus(4).unlocked,true);
const farm=preview.getLoadedFarm(4);
assert.equal(farm.visuals.size,6);
for(const v of farm.visuals.values())assert.equal(v.parts.ripe.visible,false);
assert.equal(preview.navigation.isBlocked(farm.tile.x,0),false);
for(const p of farm.garden.plots)assert.equal(preview.navigation.isBlocked(farm.tile.x+p.x,farm.tile.z+p.z),true);
for(const [from,to] of [[70.5,79.5],[79.5,70.5]]){
    const result=preview.navigation.move(from,0,to-from,0);
    assert.ok(Math.abs(result.x-to)<.01,'bidirectional gate traversal');
}
assert.ok(preview.prepareExpansion(5));
assert.equal(preview.getFarmStatus(5).unlocked,false);
assert.equal(preview.navigation.isBlocked(getFarmTile(5).x,0),true);
assert.equal(normal.getLoadedFarm(4),null);
unlock(normal,4,false);
assert.equal(normal.getFarmStatus(4).unlocked,true);
assert.equal(normal.navigation.isBlocked(getFarmTile(4).x,0),false);
assert.ok(normal.prepareExpansion(5));
assert.equal(normal.getFarmStatus(5).unlocked,false);
const isolated=createWorldRuntime(new THREE.Scene(),{testExpansion:true});
unlock(isolated,3);
assert.equal(isolated.prepareExpansion(4),null);
assert.equal(resolveDeveloperMode({hostname:'127.0.0.1',search:'?dev=1'},true),true);
assert.equal(resolveDeveloperMode({hostname:'127.0.0.1',search:'?dev=1'},false),false);
assert.equal(resolveDeveloperMode({hostname:'example.com',search:'?dev=1'},true),false);
const devStorage=createMemoryStorage(), independent=createMemoryStorage();
devStorage.setItem('adventure','preview');
assert.equal(independent.getItem('adventure'),null);
console.log('Orchard runtime: normal owned activation, deferred opening, isolated vegetable test, bidirectional traversal, solid trees, Farm 05 locked and memory isolation PASS');
