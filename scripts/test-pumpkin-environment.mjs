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
assert.equal(farm.paths.children.length,layout.paths.length);
for(const mesh of farm.paths.children){
    const path=layout.paths.find(p=>p.id===mesh.name);
    contained(mesh,path);
    assert.equal(overlappingFootprints(path,layout.obstacles).length,0);
}
farm.updatePumpkinVisuals({getPlot:()=>({stage:'mature'})});
for(const v of farm.visuals.values())assert.equal(v.parts.ripe.visible,true);
farm.updatePumpkinVisuals({getPlot:()=>({stage:'empty'})});
for(const v of farm.visuals.values())assert.equal(v.plant.visible,false);
const normal=createOrchardFarm(new THREE.Group()),preview=createOrchardFarm(new THREE.Group(),{pumpkinEnabled:true});
assert.equal(normal.garden.group.getObjectByName('orchard-east-preview-path'),undefined);
const east=preview.garden.group.getObjectByName('orchard-east-preview-path');
assert.ok(east);
preview.garden.group.updateMatrixWorld(true);
const b=new THREE.Box3().setFromObject(east);
assert.ok(Math.abs(b.min.x-(preview.tile.x+9.8))<1e-6);
assert.ok(Math.abs(b.max.x-(preview.tile.x+12))<1e-6);
assert.equal(overlappingFootprints({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z},preview.obstacles).length,0);
console.log('Pumpkin environment: six shared beds, bounded shed/water, continuous gravel, orchard east approach and stage switching PASS');
