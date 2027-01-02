import { getFarmTile } from './registry.js';
import { getFarmDefinition } from '../data/farms.js';
import { getLevelConfig } from '../data/levels.js';
import { farmFenceOpenings } from './fence-layout.js';
import { CHICKEN_RESIDENTS } from '../data/chicken-residents.js';

// Local object positions are converted to world footprints for the common collision system.
export function chickenFarmLayout({duckPreview=false,finalePreview=false}={}) {
    const tile=getFarmTile(6), definition=getFarmDefinition(6), baseline=getLevelConfig(1);
    const stations={shop:{x:-6.7,z:-7},water:{x:8.5,z:8.5},feeder:{x:-8.5,z:8.5},nests:{x:6.4,z:-2.2}};
    const level={...baseline,id:6,name:definition.name,
        world:{...baseline.world,plotRows:0,plotColumns:0,spawnX:0,spawnZ:-9},
        stations};
    const footprint=(id,x,z,w,d)=>({id,minX:tile.x+x-w/2,maxX:tile.x+x+w/2,minZ:tile.z+z-d/2,maxZ:tile.z+z+d/2});
    const structures=[
        {id:'chicken-coop',x:6.4,z:-6.1,width:7.2,depth:5.2},
        {id:'chicken-shop',x:-6.7,z:-7.0,width:4.2,depth:3.2},
        {id:'chicken-feeder',x:stations.feeder.x,z:stations.feeder.z,width:1.8,depth:1.4},
        {id:'chicken-water',x:stations.water.x,z:stations.water.z,width:1.8,depth:1.4}
    ];
    const obstacles=structures.map(s=>footprint(s.id,s.x,s.z,s.width,s.depth));
    const paths=[
        footprint('chicken-north-approach',0,-5.4,2.4,13.2),
        footprint('chicken-west-approach',-6,0,12,2.4),
        footprint('chicken-south-reserved',0,6,2.4,12),
        footprint('chicken-service-east',3.2,0,6.4,2.4),
        footprint('chicken-nest-approach',6.4,-2.0,6.8,1.2),
        footprint('chicken-nest-link',6.4,-.9,1.4,1.0),
        footprint('chicken-shop-approach',-6.7,-2.1,1.6,4.2),
        footprint('chicken-yard-cross',0,6,17,1.6)
    ];
    const sites=[[-8,3.4],[-5.1,3.4],[-4.2,8.1],[4.2,8.1],[5.1,3.4],[8,3.4]];
    const residents=CHICKEN_RESIDENTS.map((chicken,i)=>({
        id:chicken.id,name:chicken.name,x:sites[i][0],z:sites[i][1],nestId:'chicken-nest-'+(i+1)
    }));
    // Nests are planned sockets inside the coop, with one shared accessible collection counter.
    const nests=residents.map((r,i)=>({id:r.nestId,residentId:r.id,x:3.65+i*1.1,z:-4.25}));
    const approaches={
        shop:{x:stations.shop.x,z:-4.6},water:{x:stations.water.x,z:6.9},
        feeder:{x:stations.feeder.x,z:6.9},nests:{x:stations.nests.x,z:stations.nests.z}
    };
    return {tile,definition,level,structures,obstacles,paths,residents,nests,approaches,
        openings:farmFenceOpenings(6,finalePreview?[5,7,15]:duckPreview?[5,7]:[5],{west:0,south:0})};
}
