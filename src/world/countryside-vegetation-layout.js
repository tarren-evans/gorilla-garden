import {yardDistance,bridgeX} from './homestead-layout.js';
import { waterReserved,nearRiverZ } from './countryside-water-layout.js';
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
        if(yardDistance(px,pz)<3.3 || d<22 || s.road>0 || s.dirt>.55) continue;
        const woodland=Math.sin(px*.075+pz*.035)*Math.cos(pz*.085-px*.025);
        if(woodland<-.12 || random()>.66) continue;
        const roll=random(), kind=roll<.38?'deciduous':roll<.65?'pine':roll<.9?'bush':'flowers';
        const point={x:px,z:pz,y:countrysideHeight(px,pz),kind,scale:.75+random()*.65,angle:random()*Math.PI*2};
        if(!ruralReserved(px,pz,3) && !ruralRoad(px,pz) && !waterReserved(px,pz,5)) result.push(point);
    }
    return result;
}

// Short bankside plants and loose thickets between the fences and the road.
export function vergeLayout(){
    const points=[];
    let seed=812;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    function clump(x,z,bank){
        if(bank && Math.abs(x-bridgeX)<3.6)return;
        if(ruralReserved(x,z,1)||ruralRoad(x,z)||countrysideSurface(x,z).road>0)return;
        const y=countrysideHeight(x,z), scale=.65+random()*.6;
        const flower=[0xffcb42,0xff8274,0xfff4cb,0xc39aff][Math.floor(random()*4)];
        for(let j=-1;j<=1;j++){
            const px=x+j*.46*scale, pz=z+random()*.34-.17;
            const h=(bank?.29:.56)*scale*(1-.26*Math.abs(j));
            points.push([px,y+h*.32,pz,h*1.4,h,h*1.15,[0x518437,0x77a537,0x387345][j+1],0]);
            if(bank || j===0)for(let k=-1;k<=1;k++){
                points.push([px+k*.12,y+h,pz,.07,h*1.42,.066,0x91b644,-k*.32]);
            }
            if(random()<.65)for(let k=-1;k<=1;k++){
                points.push([px+k*h*.66,y+h*(k===0?1.32:1.11),pz+h*.35,.09,.085,.09,flower,0]);
            }
        }
    }
    for(let x=b.minX+1;x<b.maxX;x+=1.6+random()*4){
        for(const sign of [-1,1])if(random()<.77)clump(x,nearRiverZ(x)+sign*(3.12+.58*random()),true);
    }
    for(let z=b.minZ;z<b.maxZ;z+=2+random()*5){
        clump(b.minX-4-random()*4,z,false);
        clump(b.maxX+4+random()*4,z,false);
    }
    for(let x=b.minX;x<b.maxX;x+=2+random()*5)clump(x,b.maxZ+4+random()*4,false);
    return points;
}
