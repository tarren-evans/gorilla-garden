import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createOrchardFarm } from '../src/world/orchard-farm.js';
const scene=new THREE.Scene();
const f=createOrchardFarm(scene);
assert.equal(f.id,4);assert.equal(f.visuals.size,6);
assert.deepEqual(f.garden.plots.map(p=>p.cropType),['apple','apple','apple','pear','pear','pear']);
assert.equal(f.garden.group.position.x,f.tile.x);
scene.updateMatrixWorld(true);
for(const [id,group] of [['farm-4-fruit-stand',f.shop],['farm-4-water',f.waterStation]]) {
    const b=new THREE.Box3().setFromObject(group),o=f.obstacles.find(p=>p.id===id);
    assert.ok(b.min.x>=o.minX-1e-6 && b.max.x<=o.maxX+1e-6 && b.min.z>=o.minZ-1e-6 && b.max.z<=o.maxZ+1e-6,id);
}
f.updateOrchardVisuals({getPlot:()=>({stage:'mature',established:false})});
for(const v of f.visuals.values())assert.equal(v.parts.ripe.visible,true);
console.log('Orchard environment: real construction, six coordinated trees, station footprint bounds and visual update PASS');
