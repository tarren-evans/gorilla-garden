import {getFarmTile} from './registry.js';
import {getFarmDefinition} from '../data/farms.js';
import {getLevelConfig} from '../data/levels.js';
import {farmFenceOpenings} from './fence-layout.js';
import {DUCK_RESIDENTS} from '../data/duck-residents.js';

// North half is reserved for water; south half for living and care stations.
// Local coordinates; obstacles are world-space, matching the existing navigation contract.
export function duckFarmLayout({rabbitPreview=false}={}){
    const tile=getFarmTile(7),definition=getFarmDefinition(7),base=getLevelConfig(1);
    const pond={x:-.5,z:-4.9,width:11.4,depth:7.2}; // north bank stops before the reserved gate corridor
    const stations={shop:{x:-7.8,z:7},nests:{x:7.7,z:7},feeder:{x:-8.1,z:3},water:{x:8.1,z:3}};
    const level={...base,id:7,name:definition.name,world:{...base.world,plotRows:0,plotColumns:0,spawnX:9,spawnZ:0},stations};
    const structures=[
        {id:'duck-shop',...stations.shop,width:4.1,depth:3.2,facing:'north'},
        {id:'duck-shelter',...stations.nests,width:6.1,depth:3.4,facing:'north'},
        {id:'duck-feeder',...stations.feeder,width:1.8,depth:1.4},
        {id:'duck-water',...stations.water,width:1.8,depth:1.4}
    ];
    const footprint=({id,x,z,width,depth})=>({id,minX:tile.x+x-width/2,maxX:tile.x+x+width/2,minZ:tile.z+z-depth/2,maxZ:tile.z+z+depth/2});
    // Three touching shoreline sections make a gently beveled pond with no invisible rectangular corners.
    const pondSections=[
        {id:'duck-pond-north',x:pond.x,z:pond.z-2.95,width:9.4,depth:1.3},
        {id:'duck-pond-center',x:pond.x,z:pond.z,width:11.4,depth:4.6},
        {id:'duck-pond-south',x:pond.x,z:pond.z+2.95,width:9.4,depth:1.3}
    ];
    const obstacles=[...structures,...pondSections].map(footprint);
    const land=[[-4.1,3],[-.5,3],[3.1,3],[-4.1,7],[-.5,7],[3.1,7]];
    const swim=[[-4.1,-6.2],[-.5,-6.2],[3.1,-6.2],[-4.1,-3.6],[-.5,-3.6],[3.1,-3.6]];
    const residents=DUCK_RESIDENTS.map((d,i)=>({id:d.id,name:d.name,land:{x:land[i][0],z:land[i][1]},swim:{x:swim[i][0],z:swim[i][1]},nestId:'duck-nest-'+(i+1)}));
    const nests=residents.map((d,i)=>({id:d.nestId,residentId:d.id,x:stations.nests.x+(i-2.5)*.86,z:6.1}));
    const approaches={shop:{x:-7.8,z:4.9},nests:{x:7.7,z:4.8},feeder:{x:-8.1,z:1.4},water:{x:8.1,z:1.4},shore:{x:-.5,z:.1}};
    // No interior gravel added in this stage. Reserve dry walking and future gate access.
    return {tile,definition,level,pond,pondSections,structures,obstacles,residents,nests,approaches,
        openings:farmFenceOpenings(7,rabbitPreview?[6,8]:[6])};
}
// Pure animation anchors; actual swimming transitions can be integrated with the farm runtime later.
export function duckRoute(site,index,seconds,swimming){
    if(!Number.isFinite(seconds)||seconds<0||!Number.isInteger(index)||index<0)throw new RangeError('Invalid duck route');
    const p=swimming?site.swim:site.land,angle=(seconds*(swimming?.55:.8)+index*1.24)%(Math.PI*2);
    const rx=swimming?.62:.33,rz=swimming?.38:.24;
    return {x:p.x+Math.sin(angle)*rx,z:p.z+Math.cos(angle)*rz,yaw:Math.atan2(Math.cos(angle)*rx,-Math.sin(angle)*rz),pose:swimming?'swim':'walk'};
}
