import {headDistance} from './countryside-water-layout.js';
import {yardDistance} from './homestead-layout.js';
import { ruralRoad } from './countryside-rural-layout.js';
import { WORLD_BOUNDS as b } from './registry.js';

// Shared decorative road loop; keep every future farm and connection untouched.
export function countrysideSurface(x,z) {
    const dx=Math.max(b.minX-x,0,x-b.maxX), dz=Math.max(b.minZ-z,0,z-b.maxZ);
    const distance=Math.hypot(dx,dz);
    if(headDistance(x,z)<5 || (z<-13 && yardDistance(x,z)<5))return {road:0,dirt:0,variation:.56+.18*Math.sin(x*.7+z*.3)};
    const roadCenter=14+2*Math.sin(x*.055+z*.045);
    const road=Math.abs(distance-roadCenter);
    const patch=Math.sin(x*.19+z*.07)*Math.cos(z*.17-x*.06)+.35*Math.sin(x*.43+z*.31);
    const dirt=distance>6 ? Math.max(0,Math.min(1,(patch-.65)*2.5)) : 0;
    return { road: ruralRoad(x,z) ? 1 : distance>6 ? Math.max(0,Math.min(1,(2.6-road)/.85)) : 0, dirt, variation:.5+.25*Math.sin(x*.12+z*.04)+.2*Math.cos(z*.15-x*.03) };
}
