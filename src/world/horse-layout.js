import {getFarmTile} from './registry.js';
import {getFarmDefinition} from '../data/farms.js';
import {getLevelConfig} from '../data/levels.js';
import {farmFenceOpenings} from './fence-layout.js';
import {HORSE_RESIDENTS} from '../data/horse-residents.js';
export function horseFarmLayout({tropicalPreview=false}={}){
 const tile=getFarmTile(12),definition=getFarmDefinition(12),base=getLevelConfig(1);
 const stations={shop:{x:8,z:-7.8},shelter:{x:-4.4,z:-7.8},feeder:{x:-8.6,z:6.8},water:{x:8.6,z:6.8}};
 const level={...base,id:12,name:definition.name,world:{...base.world,plotRows:0,plotColumns:0,spawnX:9,spawnZ:0},stations};
 const structures=[
  {id:'horse-shop',...stations.shop,width:4,depth:3.4},
  {id:'horse-shelter',...stations.shelter,width:12.6,depth:3.6},
  {id:'horse-feeder',...stations.feeder,width:2,depth:1.4},
  {id:'horse-water',...stations.water,width:2,depth:1.4},
  {id:'horse-hay-west',x:-10.6,z:3.8,width:1.2,depth:1.1},
  {id:'horse-hay-east',x:10.6,z:3.8,width:1.2,depth:1.1},
 ];
 const obstacles=structures.map(({id,x,z,width,depth})=>({id,minX:tile.x+x-width/2,maxX:tile.x+x+width/2,minZ:tile.z+z-depth/2,maxZ:tile.z+z+depth/2}));
 const sites=[[-6,-2.4],[-.5,-2.4],[5,-2.4],[-6,3.1],[-.5,3.1],[5,3.1]];
 const residents=HORSE_RESIDENTS.map((r,i)=>({id:r.id,name:r.name,x:sites[i][0],z:sites[i][1]}));
 return {tile,definition,level,structures,obstacles,residents,approaches:{shop:{x:8,z:-5.5},shelter:{x:-4.4,z:-5.4},feeder:{x:-8.6,z:5.2},water:{x:8.6,z:5.2}},openings:farmFenceOpenings(12,tropicalPreview?[11,13]:[11])};
}
export function horseRoute(site,index,seconds){
 if(!Number.isFinite(seconds)||seconds<0||!Number.isInteger(index)||index<0)throw new RangeError('Invalid horse route');
 const elapsed=seconds+index*2.1,phase=elapsed%12,motion=Math.floor(elapsed/12)*7+Math.min(phase,7),a=motion*.58+index;
 return {x:site.x+.88*Math.sin(a),z:site.z+.73*Math.cos(a),yaw:Math.atan2(.88*Math.cos(a),-.73*Math.sin(a)),pose:phase<7?'walk':index%2===Math.floor(elapsed/12)%2?'graze':'idle'};
}

// One horse at a time travels to its own resting place in the shelter.
export const HORSE_REST=Object.freeze({period:240,pasture:200,arrive:215,wake:225,scale:.88});
export function horseRestPlace(index){
 if(!Number.isInteger(index)||index<0||index>=HORSE_RESIDENTS.length)throw new RangeError('Invalid horse rest place');
 return {x:-4.4+(index-2.5)*2,z:-7.8};
}
export function horseRestPose(index){
 const p=horseRestPlace(index);return {...p,yaw:Math.PI,ground:.42,scale:HORSE_REST.scale,pose:'rest',resting:true};
}
function travel(points,t){
 const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.z-points[i].z));
 const total=lengths.reduce((a,b)=>a+b,0);
 let distance=Math.max(0,Math.min(1,t))*total,i=0;
 while(i<lengths.length-1&&distance>lengths[i]){distance-=lengths[i];i++;}
 const a=points[i],b=points[i+1],u=lengths[i]?Math.min(1,distance/lengths[i]):1;
 return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,yaw:Math.atan2(b.x-a.x,b.z-a.z)};
}
export function horseRestRoute(site,index,seconds){
 if(!site||!Number.isFinite(seconds)||seconds<0||!Number.isInteger(index)||index<0||index>=HORSE_RESIDENTS.length)throw new RangeError('Invalid horse rest route');
 const phase=(seconds+index*40+202)%HORSE_REST.period,{pasture,arrive,wake,period,scale}=HORSE_REST;
 if(phase<pasture)return {...horseRoute(site,index,phase),ground:.10,scale:1,resting:false};
 if(phase>=arrive&&phase<wake){
  const settle=Math.min(1,(phase-arrive)*1.5,(wake-phase)*1.5);
  return {...horseRestPose(index),settle,resting:settle===1};
 }
 const entering=phase<arrive,endpoint=horseRoute(site,index,entering?pasture:0),stall=horseRestPlace(index),lane=-5.05;
 const gap=site.x+2.55;
 const points=[endpoint,...(site.z>0?[{x:gap,z:endpoint.z},{x:gap,z:lane}]:[{x:endpoint.x,z:lane}]),{x:stall.x,z:lane},{x:stall.x,z:stall.z}];
 const p=travel(entering?points:[...points].reverse(),entering?(phase-pasture)/(arrive-pasture):(phase-wake)/(period-wake));
 const entry=Math.abs(p.x-stall.x)<.001;
 const shrink=entry?Math.max(0,Math.min(1,(-p.z-5.05)/.85)):0;
 const floor=entry?Math.max(0,Math.min(1,(-p.z-5.7)/.5)):0;
 const pad=entry?Math.max(0,Math.min(1,(-p.z-6.9)/.6)):0;
 return {...p,ground:.10+.18*floor+.14*pad,scale:1-(1-scale)*shrink,pose:entry?'walk':'trot',resting:false};
}
