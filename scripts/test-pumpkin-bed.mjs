import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createGarden } from '../src/world/garden.js';
import { getLevelConfig } from '../src/data/levels.js';
import { getGardenMaterial } from '../src/world/materials.js';
import { preparePumpkinBed } from '../src/world/pumpkin-bed.js';

const baseline=getLevelConfig(1);
const garden=createGarden(new THREE.Group(),{...baseline,world:{
    ...baseline.world,plotRows:1,plotColumns:2,plotSpacing:4.8,plotOffsetZ:0
}});
const expectedSoil=getGardenMaterial(0x80502e,'soil'),wood=getGardenMaterial(0xe0ad69,'wood');
const bounds=m=>new THREE.Box3().setFromObject(m);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6, a+' != '+b);
for(const [i,plot] of garden.plots.entries()){
    const {bed,visual}=preparePumpkinBed({...plot,id:'bed-'+i,cropType:i?'corn':'pumpkin'});
    garden.group.updateMatrixWorld(true);
    assert.equal(bed.children.length,5);
    assert.equal(bed.children[0].material,expectedSoil);
    assert.ok(bed.children.slice(1).every(m=>m.material===wood));
    const soil=bounds(bed.children[0]), rim=bounds(bed.children[1]), b=bounds(bed);
    close(soil.max.y,.41);close(rim.max.y,.46);
    close(b.max.x-b.min.x,3.6);close(b.max.z-b.min.z,3.6);
    assert.ok(soil.max.y<rim.max.y);
    assert.equal(visual.wet.visible,false);
    visual.update({stage:'mature'});
    assert.equal(visual.wet.visible,true);
    const wet=bounds(visual.wet);
    assert.ok(wet.min.y>soil.max.y&&wet.max.y<rim.max.y);
    assert.ok(wet.min.x>=soil.min.x&&wet.max.x<=soil.max.x&&wet.min.z>=soil.min.z&&wet.max.z<=soil.max.z);
    visual.update({stage:'empty'});
    assert.equal(visual.wet.visible,false);assert.equal(visual.plant.visible,false);assert.equal(bed.visible,true);
    assert.throws(()=>preparePumpkinBed(plot),/Expected unmodified/);
}
console.log('Pumpkin Patch beds: shared soil and timber, wider footprint, recessed dry and wet soil, complete harvest reset PASS');
