import { waterReserved } from './countryside-water-layout.js';
import { ruralReserved, ruralRoad } from './countryside-rural-layout.js';
import { WORLD_BOUNDS as b } from './registry.js';
import { countrysideGrid, countrysideHeight } from './countryside-layout.js';
import { countrysideSurface } from './countryside-surface.js';

// Leave broad open areas for future decorative farms and water.
export function vegetationLayout() {
    const g=countrysideGrid(), result=[];
    let seed=144;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    for(let x=g.minX+5;x<g.maxX-5;x+=5) for(let z=g.minZ+5;z<g.maxZ-5;z+=5) {
        const px=x+(random()-.5)*2, pz=z+(random()-.5)*2;
        const d=Math.hypot(Math.max(b.minX-px,0,px-b.maxX),Math.max(b.minZ-pz,0,pz-b.maxZ));
        const s=countrysideSurface(px,pz);
        if(d<22 || s.road>0 || s.dirt>.55) continue;
        const woodland=Math.sin(px*.075+pz*.035)*Math.cos(pz*.085-px*.025);
        if(woodland<.05 || random()>.55) continue;
        const roll=random(), kind=roll<.38?'deciduous':roll<.65?'pine':roll<.9?'bush':'flowers';
        const point={x:px,z:pz,y:countrysideHeight(px,pz),kind,scale:.75+random()*.65,angle:random()*Math.PI*2};
        if(!ruralReserved(px,pz,3) && !ruralRoad(px,pz) && !waterReserved(px,pz,5)) result.push(point);
    }
    return result;
}
