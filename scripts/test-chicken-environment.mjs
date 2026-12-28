import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createChickenFarm } from '../src/world/chicken-farm.js';
import { chickenPathTiles } from '../src/world/chicken-yard.js';
const scene=new THREE.Scene();
const farm=createChickenFarm(scene);
assert.equal(farm.id,6);assert.equal(farm.garden.plots.length,0);
assert.equal(farm.residents.size,6);assert.equal(farm.nests.size,6);
assert.equal(farm.paths.children.length,chickenPathTiles(farm.layout).length);
assert.equal(farm.garden.group.position.x,farm.tile.x);assert.equal(farm.garden.group.position.z,farm.tile.z);
const structures=[farm.coop,farm.shop,farm.feeder.group,farm.waterStation.group];
for(const g of structures){
    const expected=farm.obstacles.find(o=>o.id===g.name);
    assert.ok(expected,g.name);
    // Box3 updates its target but not stale ancestor transforms. Resolve the farm world matrix first.
    g.updateWorldMatrix(true,true);
    const b=new THREE.Box3().setFromObject(g,true);
    assert.ok(b.min.x>=expected.minX-1e-6&&b.max.x<=expected.maxX+1e-6,g.name+' X '+b.min.x+' '+b.max.x);
    assert.ok(b.min.z>=expected.minZ-1e-6&&b.max.z<=expected.maxZ+1e-6,g.name+' Z '+b.min.z+' '+b.max.z);
}
for(const [id,r] of farm.residents){
    assert.equal(r.model.root.userData.residentId,id);
    assert.ok(farm.nests.has(r.site.nestId));
    assert.equal(farm.nests.get(r.site.nestId).residentId,id);
    assert.equal(farm.nests.get(r.site.nestId).egg.visible,false);
}
assert.equal(farm.setNestReady('becki',true),true);
assert.equal(farm.nests.get('chicken-nest-1').egg.visible,true);
for(const n of [...farm.nests.values()].slice(1))assert.equal(n.egg.visible,false);
assert.equal(farm.setNestReady('becki',true),true);
assert.equal(farm.setNestReady('becki',false),true);
assert.equal(farm.setNestReady('bad',true),false);assert.equal(farm.setNestReady('becki',1),false);
const before=farm.residents.get('becki').group.position.clone();
assert.equal(farm.updateChickenVisuals(.2),true);
assert.notDeepEqual(farm.residents.get('becki').group.position.toArray(),before.toArray());
const after=farm.residents.get('becki').group.position.clone();
assert.equal(farm.updateChickenVisuals(NaN),false);
assert.deepEqual(farm.residents.get('becki').group.position.toArray(),after.toArray());
const other=createChickenFarm(new THREE.Group());
assert.notEqual(other.residents.get('becki').model.root,farm.residents.get('becki').model.root);
assert.equal(other.setNestReady('becki',true),true);
assert.equal(farm.nests.get('chicken-nest-1').egg.visible,false);
console.log('Chicken environment: shared garden fencing, six residents and individual nests, bounded coop/shop/feeder/water, egg visibility and instance isolation PASS');
