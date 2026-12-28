import { getFarmTile } from './registry.js';
import { farmFenceOpenings } from './fence-layout.js';
import { getFarmDefinition } from '../data/farms.js';
import { getLevelConfig } from '../data/levels.js';

// Six generous crop sites and a winding, unobstructed walking route.
export function pumpkinFarmLayout() {
    const tile=getFarmTile(5), definition=getFarmDefinition(5), baseline=getLevelConfig(1);
    const level={...baseline,id:5,name:definition.name,
        world:{...baseline.world,plotRows:2,plotColumns:3,plotSpacing:6.2,plotOffsetZ:0},
        stations:{water:{x:-9.7,z:-7.5},shop:{x:0,z:-6.2}}};
    const plots=Array.from({length:6},(_,i)=>({
        id:'farm-5-plot-'+(i+1),cropType:definition.crops[Math.floor(i/3)],
        x:(i%3-1)*level.world.plotSpacing,z:(Math.floor(i/3)-.5)*level.world.plotSpacing
    }));
    const footprint=(id,x,z,w,d)=>({
        id,minX:tile.x+x-w/2,maxX:tile.x+x+w/2,minZ:tile.z+z-d/2,maxZ:tile.z+z+d/2
    });
    const obstacles=[
        ...plots.map(p=>footprint(p.id,p.x,p.z,3.8,3.8)),
        footprint('farm-5-storage-shed',0,-8.8,4.8,4),
        footprint('farm-5-water',-9.7,-7.5,1.4,1.4)
    ];
    // Main west approach terminates inside the field; branches run between beds.
    // Southern approach is reserved for Farm 06, but its gate stays closed.
    const paths=[
        footprint('pumpkin-main-path',-.6,0,22.8,1.6),
        footprint('pumpkin-shop-west',-3.1,-3.3,1.4,5),
        footprint('pumpkin-shop-east',3.1,-3.3,1.4,5),
        footprint('pumpkin-south-turn',3.1,4.05,1.4,6.5),
        footprint('pumpkin-south-cross',1.55,8,4.5,1.4),
        footprint('pumpkin-future-approach',0,9.75,1.4,2.1)
    ];
    return {tile,definition,level,plots,obstacles,paths,
        openings:farmFenceOpenings(5,[4],{south:0})};
}
