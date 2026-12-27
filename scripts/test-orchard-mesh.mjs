import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createOrchardVisual } from '../src/world/orchard-visuals.js';
import { ORCHARD_CROP_DEFINITIONS as crops } from '../src/data/orchard-crops.js';
for (const crop of Object.values(crops)) {
    const group=new THREE.Group();
    const v=createOrchardVisual({id:crop.id,group,cropType:crop.id});
    assert.equal(v.tree.visible,false);
    assert.ok(v.update({stage:'mature',established:false}));
    assert.equal(v.parts.ripe.children.length,crop.yieldPerHarvest);
    assert.equal(v.parts.ripe.visible,true);
    assert.equal(v.update({stage:'mature',established:false}),false);
    group.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(v.root);
    assert.ok(bounds.min.x>=-1.8 && bounds.max.x<=1.8 && bounds.min.z>=-1.8 && bounds.max.z<=1.8,JSON.stringify(bounds));
    assert.ok(bounds.max.y>3 && bounds.max.y<4.6);
    v.update({stage:'planted',established:true});
    assert.equal(v.tree.visible,true); assert.equal(v.tree.scale.x,1); assert.equal(v.parts.ripe.visible,false);
}
console.log('Orchard 3D models: bounded canopy/fruit geometry, exact fruit counts and idempotent visual changes PASS');
