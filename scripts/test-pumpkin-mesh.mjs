import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPumpkinVisual } from '../src/world/pumpkin-visuals.js';
import { PUMPKIN_CROP_DEFINITIONS as crops } from '../src/data/pumpkin-crops.js';
for(const crop of Object.values(crops)){
    const group=new THREE.Group(),v=createPumpkinVisual({id:crop.id,group,cropType:crop.id});
    const second=createPumpkinVisual({id:crop.id+'-other',group:new THREE.Group(),cropType:crop.id});
    assert.equal(v.plant.visible,false);assert.equal(v.seed.visible,false);assert.equal(v.wet.visible,false);
    assert.equal(v.update({stage:'planted'}),true);assert.equal(v.seed.visible,true);assert.equal(v.plant.visible,false);
    assert.equal(v.update({stage:'sprout'}),true);assert.equal(v.seed.visible,false);assert.equal(v.wet.visible,true);
    assert.equal(v.plant.scale.x,.35);assert.equal(v.parts.ripe.visible,false);
    v.update({stage:'growing'});assert.equal(v.parts.unripe.visible,true);assert.equal(v.parts.flowers.visible,true);
    v.update({stage:'mature'});assert.equal(v.parts.ripe.visible,true);assert.equal(v.parts.unripe.visible,false);
    assert.equal(v.parts.ripe.children.filter(m=>m.name.startsWith('produce-')).length,crop.yieldPerHarvest);
    assert.equal(v.parts.unripe.children.filter(m=>m.name.startsWith('produce-')).length,crop.yieldPerHarvest);
    assert.equal(v.update({stage:'mature'}),false);
    group.updateMatrixWorld(true);
    const b=new THREE.Box3().setFromObject(v.root);
    assert.ok(b.min.x>=-1.9&&b.max.x<=1.9&&b.min.z>=-1.9&&b.max.z<=1.9,JSON.stringify(b));
    assert.ok(b.min.y>=.40&&b.max.y<=3);
    assert.equal(second.plant.visible,false);
    v.update({stage:'empty'});assert.equal(v.plant.visible,false);assert.equal(v.wet.visible,false);assert.equal(v.seed.visible,false);
    assert.equal(v.parts.ripe.visible,false);
}
assert.throws(()=>createPumpkinVisual({cropType:'apple'}),/Invalid Pumpkin Patch crop/);
console.log('Pumpkin and corn 3D models: bounded geometry, exact mature yield, idempotence, instance isolation and harvest reset PASS');
