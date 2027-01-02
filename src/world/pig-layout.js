import {getFarmTile} from './registry.js';
import {getFarmDefinition} from '../data/farms.js';
import {getLevelConfig} from '../data/levels.js';
import {farmFenceOpenings} from './fence-layout.js';
import {PIG_RESIDENTS} from '../data/pig-residents.js';
export function pigFarmLayout({farm1Shortcut=false,dairyPreview=false}={}){
 const tile=getFarmTile(10),definition=getFarmDefinition(10),base=getLevelConfig(1);
 const stations={shop:{x:7.8,z:-7.8},shelter:{x:-7.7,z:-7.8},feeder:{x:-8.6,z:6.8},water:{x:8.6,z:6.8}};
 const level={...base,id:10,name:definition.name,world:{...base.world,plotRows:0,plotColumns:0,spawnX:9,spawnZ:0},stations};
 const structures=[
  {id:'pig-shop',...stations.shop,width:4,depth:3.4},
  {id:'pig-shelter',...stations.shelter,width:6.2,depth:3.6},
  {id:'pig-feeder',...stations.feeder,width:2,depth:1.4},
  {id:'pig-water',...stations.water,width:2,depth:1.4},
  {id:'pig-hay-west',x:-9.1,z:-4.1,width:1.2,depth:1.1},
  {id:'pig-hay-east',x:9.1,z:-4.1,width:1.2,depth:1.1},
  {id:'pig-pit-sign',x:-7.45,z:1.85,width:2,depth:.5}
 ];
 const obstacles=structures.map(({id,x,z,width,depth})=>({id,minX:tile.x+x-width/2,maxX:tile.x+x+width/2,minZ:tile.z+z-depth/2,maxZ:tile.z+z+depth/2}));
 const sites=[[-5,-2.8],[0,-3.8],[5,-2.8],[-5,3.5],[0,4.5],[5,3.5]];
 const residents=PIG_RESIDENTS.map((r,i)=>({id:r.id,name:r.name,x:sites[i][0],z:sites[i][1]}));
 return {tile,definition,level,structures,obstacles,residents,approaches:{shop:{x:7.8,z:-5.5},shelter:{x:-7.7,z:-5.4},feeder:{x:-8.6,z:5.2},water:{x:8.6,z:5.2}},mud:{x:0,z:.4,width:13.693,depth:8.216},openings:farmFenceOpenings(10,[9,...(farm1Shortcut?[1]:[]),...(dairyPreview?[11]:[])])};
}
export function pigRoute(site,index,seconds){
 if(!Number.isFinite(seconds)||seconds<0||!Number.isInteger(index)||index<0)throw new RangeError('Invalid pig route');
 const elapsed=seconds+index*2.1,phase=elapsed%12,motion=Math.floor(elapsed/12)*7+Math.min(phase,7),a=motion*.45+index;
 return {x:site.x+.42*Math.sin(a),z:site.z+.38*Math.cos(a),yaw:Math.atan2(.42*Math.cos(a),-.38*Math.sin(a)),pose:phase<7?'walk':'idle'};
}

// One pig at a time travels to its own resting place in the shelter.
export const PIG_REST=Object.freeze({period:240,pasture:200,arrive:215,wake:225,scale:.70});
export function pigRestPlace(index){
 if(!Number.isInteger(index)||index<0||index>=PIG_RESIDENTS.length)throw new RangeError('Invalid pig rest place');
 return {x:-7.7+(index-2.5)*.86,z:-7.8};
}
export function pigRestPose(index){
 const p=pigRestPlace(index);return {...p,yaw:Math.PI,ground:.42,scale:PIG_REST.scale,pose:'rest',resting:true};
}
function travel(points,t){
 const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.z-points[i].z));
 const total=lengths.reduce((a,b)=>a+b,0);
 let distance=Math.max(0,Math.min(1,t))*total,i=0;
 while(i<lengths.length-1&&distance>lengths[i]){distance-=lengths[i];i++;}
 const a=points[i],b=points[i+1],u=lengths[i]?Math.min(1,distance/lengths[i]):1;
 return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,yaw:Math.atan2(b.x-a.x,b.z-a.z)};
}
export function pigRestRoute(site,index,seconds){
 if(!site||!Number.isFinite(seconds)||seconds<0||!Number.isInteger(index)||index<0||index>=PIG_RESIDENTS.length)throw new RangeError('Invalid pig rest route');
 const phase=(seconds+index*40+202)%PIG_REST.period,{pasture,arrive,wake,period,scale}=PIG_REST;
 if(phase<pasture)return {...pigRoute(site,index,phase),ground:.10,scale:1,resting:false};
 if(phase>=arrive&&phase<wake)return pigRestPose(index);
 const entering=phase<arrive,endpoint=pigRoute(site,index,entering?pasture:0),stall=pigRestPlace(index),lane=-5.45;
 const gap=site.x<0?-3.05:site.x>0?7.05:2.8;
 const points=[endpoint,...(site.z>0?[{x:gap,z:endpoint.z},{x:gap,z:lane}]:[{x:endpoint.x,z:lane}]),{x:stall.x,z:lane},{x:stall.x,z:stall.z}];
 const p=travel(entering?points:[...points].reverse(),entering?(phase-pasture)/(arrive-pasture):(phase-wake)/(period-wake));
 const entry=Math.abs(p.x-stall.x)<.001;
 const shrink=entry?Math.max(0,Math.min(1,(-p.z-5.45)/.65)):0;
 const floor=entry?Math.max(0,Math.min(1,(-p.z-5.7)/.5)):0;
 const pad=entry?Math.max(0,Math.min(1,(-p.z-6.9)/.6)):0;
 return {...p,ground:.10+.18*floor+.14*pad,scale:1-(1-scale)*shrink,pose:'walk',resting:false};
}
