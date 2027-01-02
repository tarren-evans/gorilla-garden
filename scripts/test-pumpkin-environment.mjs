import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPumpkinFarm } from '../src/world/pumpkin-farm.js';
import { createOrchardFarm } from '../src/world/orchard-farm.js';
import { pumpkinFarmLayout } from '../src/world/pumpkin-layout.js';
import { overlappingFootprints } from '../src/world/connection-geometry.js';
import { getGardenMaterial } from '../src/world/materials.js';

const scene=new THREE.Scene(),farm=createPumpkinFarm(scene),layout=pumpkinFarmLayout();
assert.equal(farm.id,5);assert.equal(farm.visuals.size,6);assert.equal(farm.beds.size,6);
assert.deepEqual(farm.garden.plots.map(p=>p.cropType),['pumpkin','pumpkin','pumpkin','corn','corn','corn']);
scene.updateMatrixWorld(true);
const contained=(mesh,o)=>{
    const b=new THREE.Box3().setFromObject(mesh);
    assert.ok(b.min.x>=o.minX-1e-6&&b.max.x<=o.maxX+1e-6&&b.min.z>=o.minZ-1e-6&&b.max.z<=o.maxZ+1e-6,o.id);
};
for(const [id,bed] of farm.beds){
    contained(bed,layout.obstacles.find(o=>o.id===id));
    assert.equal(bed.children[0].material,getGardenMaterial(0x80502e,'soil'));
}
contained(farm.shop,layout.obstacles.find(o=>o.id==='farm-5-storage-shed'));
contained(farm.waterStation,layout.obstacles.find(o=>o.id==='farm-5-water'));
assert.equal(farm.garden.group.getObjectByName('Pumpkin Patch gravel corridors'),undefined);
farm.updatePumpkinVisuals({getPlot:()=>({stage:'mature'})});
for(const v of farm.visuals.values())assert.equal(v.parts.ripe.visible,true);
farm.updatePumpkinVisuals({getPlot:()=>({stage:'empty'})});
for(const v of farm.visuals.values())assert.equal(v.plant.visible,false);
const normal=createOrchardFarm(new THREE.Group()),preview=createOrchardFarm(new THREE.Group(),{pumpkinEnabled:true});
assert.equal(normal.garden.group.getObjectByName('orchard-east-preview-path'),undefined);
const east=preview.garden.group.getObjectByName('orchard-east-preview-path');
assert.equal(east,undefined);
assert.equal(preview.garden.group.getObjectByName('Orchard gravel corridors'),undefined);
console.log('Pumpkin environment: shared beds, shop, crops and clear grass PASS');
