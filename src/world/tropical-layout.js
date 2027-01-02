import { getFarmTile } from './registry.js';
import { farmFenceOpenings } from './fence-layout.js';
import { getFarmDefinition } from '../data/farms.js';
import { getLevelConfig } from '../data/levels.js';

// Six generous crop sites and a winding, unobstructed walking route.
export function tropicalFarmLayout({rabbitShortcut=false,junglePreview=false}={}) {
    const tile=getFarmTile(13), definition=getFarmDefinition(13), baseline=getLevelConfig(1);
    const level={...baseline,id:13,name:definition.name,
        world:{...baseline.world,plotRows:2,plotColumns:3,plotSpacing:6.2,plotOffsetZ:0},
        stations:{water:{x:-9.7,z:-7.5},shop:{x:0,z:6.6}}};
    const plots=Array.from({length:6},(_,i)=>({
        id:'farm-13-plot-'+(i+1),cropType:definition.crops[Math.floor(i/3)],
        x:(i%3-1)*level.world.plotSpacing,z:(Math.floor(i/3)-.5)*level.world.plotSpacing
    }));
    // Keep the original crop IDs and clear the north entrance down to the crossroads.
    Object.assign(plots[1],{x:-3.6,z:-8.35});
    const footprint=(id,x,z,w,d)=>({
        id,minX:tile.x+x-w/2,maxX:tile.x+x+w/2,minZ:tile.z+z-d/2,maxZ:tile.z+z+d/2
    });
    const obstacles=[
        ...plots.map(p=>footprint(p.id,p.x,p.z,3.8,3.8)),
        footprint('farm-13-storage-shed',0,9.4,4.8,4),
        ...[[-10,9],[10,9],[10,-9],[-5,10]].map(([x,z],i)=>footprint('palm-'+i,x,z,1,1)),
        footprint('farm-13-water',-9.7,-7.5,1.4,1.4)
    ];
    return {tile,definition,level,plots,obstacles,
        openings:farmFenceOpenings(13,[12,...(rabbitShortcut?[8]:[]),...(junglePreview?[14]:[])],{south:0})};
}
