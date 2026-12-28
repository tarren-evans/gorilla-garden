import * as THREE from 'three';
import { createPumpkinVisual } from './pumpkin-visuals.js';

// Farm 05 uses the actual garden bed, widened for large crops without
// changing its soil height, timber rim height, materials or geometry cache.
export const PUMPKIN_BED_SCALE=3.6/2.7;
export function preparePumpkinBed(plot) {
    const original=[...plot.group.children];
    if(original.length!==5 || !original.every(m=>m.isMesh)){
        throw new Error('Expected unmodified shared garden plot');
    }
    const bed=new THREE.Group();
    bed.name=plot.id+'-bed';
    for(const mesh of original)bed.add(mesh);
    bed.scale.set(PUMPKIN_BED_SCALE,1,PUMPKIN_BED_SCALE);
    plot.group.add(bed);
    const visual=createPumpkinVisual(plot,{bedScale:PUMPKIN_BED_SCALE});
    return {bed,visual};
}
