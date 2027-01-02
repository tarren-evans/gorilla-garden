import * as THREE from 'three';
import { createTropicalVisual } from './tropical-visuals.js';

// Farm 13 uses the actual garden bed, widened for large crops without
// changing its soil height, timber rim height, materials or geometry cache.
export const TROPICAL_BED_SCALE=3.6/2.7;
export function prepareTropicalBed(plot) {
    const original=[...plot.group.children];
    if(original.length!==5 || !original.every(m=>m.isMesh)){
        throw new Error('Expected unmodified shared garden plot');
    }
    const bed=new THREE.Group();
    bed.name=plot.id+'-bed';
    for(const mesh of original)bed.add(mesh);
    bed.scale.set(TROPICAL_BED_SCALE,1,TROPICAL_BED_SCALE);
    plot.group.add(bed);
    const visual=createTropicalVisual(plot,{bedScale:TROPICAL_BED_SCALE});
    return {bed,visual};
}
