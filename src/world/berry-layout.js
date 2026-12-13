import { getFarmTile } from './registry.js';
import { farmFenceOpenings } from './fence-layout.js';
import { getLevelConfig } from '../data/levels.js';
import { getFarmDefinition } from '../data/farms.js';

export function berryFarmLayout() {
    const tile = getFarmTile(3);
    const baseline = getLevelConfig(1);
    const definition = getFarmDefinition(3);
    const level = { ...baseline, id: 3, name: definition.name,
        world: { ...baseline.world, plotRows: 2, plotColumns: 4, plotSpacing: 4.4, plotOffsetZ: 3 },
        stations: { ...baseline.stations, water: {x:-9,z:-4}, shop:{x:0,z:-6.1} } };
    const plots = Array.from({length:8}, (_,i)=>({id:`farm-3-plot-${i+1}`, cropType:i<4?'strawberry':'blueberry', x:(i%4-1.5)*4.4,z:(Math.floor(i/4)-.5)*4.4+3}));
    const footprint = (id,x,z,w,d)=>({id,minX:tile.x+x-w/2,maxX:tile.x+x+w/2,minZ:tile.z+z-d/2,maxZ:tile.z+z+d/2});
    const obstacles = [...plots.map(p=>footprint(p.id,p.x,p.z,2.7,2.7)),footprint('farm-3-shop',0,-8.6,4.8,4),footprint('farm-3-water',-9,-4,1.4,1.4)];
    return {tile,definition,level,plots,obstacles,openings:farmFenceOpenings(3,[2],{south:0})};
}
