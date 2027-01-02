import {cornerFlowers} from './wildflowers.js';
import {sellingCrate} from './selling-crate.js';
import * as THREE from 'three';
import { createGarden } from './garden.js';
import { getGardenMaterial } from './materials.js';
import { berryFarmLayout } from './berry-layout.js';
import { farmFenceOpenings } from './fence-layout.js';
import { createBerryVisual } from './berry-visuals.js';

// Staged construction factory; runtime activation is deliberately separate.
export function createBerryFarm(parent, {orchardPreview=false,rabbitPreview=false} = {}) {
    const layout = berryFarmLayout();
    const {tile,definition,level,openings,obstacles} = layout;
    const garden = createGarden(parent,level,orchardPreview === true ? farmFenceOpenings(3,rabbitPreview?[2,4,8]:[2,4],{south:0}) : openings);
    garden.group.name = 'Farm 03 - Berry Garden';
    garden.group.position.set(tile.x,0,tile.z);
    const cache = new Map();
    function box(w,h,d,color,role,x,y,z) {
        const key = `${w}:${h}:${d}`;
        if (!cache.has(key)) cache.set(key,new THREE.BoxGeometry(w,h,d));
        const mesh = new THREE.Mesh(cache.get(key),getGardenMaterial(color,role));
        mesh.position.set(x,y,z); garden.group.add(mesh); return mesh;
    }
    for (const [i,plot] of garden.plots.entries()) {
        const spec = layout.plots[i];
        plot.id=spec.id; plot.cropType=spec.cropType; plot.group.name=spec.id;
    }
    const shop=sellingCrate(garden.group,3,{x:0,z:-8.6});
    box(1.25,.22,1.25,0x98683d,'wood',-9,.21,-4);
    box(1.1,.85,1.1,0xb77b42,'wood',-9,.75,-4);
    for(const y of [.43,1.02]) box(1.17,.12,1.17,0x805332,'wood',-9,y,-4);
    box(.88,.035,.88,0x59caff,'water',-9,1.19,-4);
    for(const side of [-1,1]) {box(.12,.17,1.15,0xe0ad69,'wood',-9+side*.53,1.24,-4);box(1.15,.17,.12,0xe0ad69,'wood',-9,1.24,-4+side*.53);}
    cornerFlowers(garden.group,-8,9,[0xf595c6,0xffeee7,0xcda1ff]);
    const visuals = new Map(garden.plots.map(plot => [plot.id,createBerryVisual(plot)]));
    return {shop,visuals, updateBerryVisuals(gameplay) { for (const [id,visual] of visuals) visual.update(gameplay.getPlot(id)); },id:3,tile,definition,level,garden,obstacles,berryPlots:Object.freeze(Object.fromEntries(garden.plots.map(p=>[p.id,p.cropType])))};
}
