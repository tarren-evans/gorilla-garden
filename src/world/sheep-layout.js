import {getFarmTile} from './registry.js';
import {getFarmDefinition} from '../data/farms.js';
import {getLevelConfig} from '../data/levels.js';
import {farmFenceOpenings} from './fence-layout.js';
import {SHEEP_RESIDENTS} from '../data/sheep-residents.js';
export function sheepFarmLayout({pigPreview=false}={}){
 const tile=getFarmTile(9),definition=getFarmDefinition(9),base=getLevelConfig(1);
 const stations={shop:{x:7.6,z:-8},shelter:{x:-7.6,z:-8},feeder:{x:-8.2,z:7.4},water:{x:8.2,z:7.4}};
 const level={...base,id:9,name:definition.name,world:{...base.world,plotRows:0,plotColumns:0,spawnX:9,spawnZ:0},stations};
 const structures=[
  {id:'sheep-shop',...stations.shop,width:4.4,depth:3.4,facing:'south'},
  {id:'sheep-shelter',...stations.shelter,width:7.4,depth:3.8,facing:'south'},
  {id:'sheep-feeder',...stations.feeder,width:2.6,depth:1.4},
  {id:'sheep-water',...stations.water,width:2.6,depth:1.4}
 ];
 const obstacles=structures.map(({id,x,z,width,depth})=>({id,minX:tile.x+x-width/2,maxX:tile.x+x+width/2,minZ:tile.z+z-depth/2,maxZ:tile.z+z+depth/2}));
 const sites=[[-5,-2],[0,-2],[5,-2],[-5,3.8],[0,3.8],[5,3.8]];
 const residents=SHEEP_RESIDENTS.map((r,i)=>({id:r.id,name:r.name,x:sites[i][0],z:sites[i][1],stallId:'sheep-stall-'+(i+1)}));
 const stalls=residents.map((r,i)=>({id:r.stallId,residentId:r.id,x:stations.shelter.x+(i-2.5)*1.08,z:-8.2}));
 const approaches={shop:{x:7.6,z:-5.6},shelter:{x:-7.6,z:-5.4},feeder:{x:-8.2,z:5.8},water:{x:8.2,z:5.8}};
 return {tile,definition,level,structures,obstacles,residents,stalls,approaches,openings:farmFenceOpenings(9,pigPreview?[8,10]:[8])};
}
// Continuous bounded routes with staggered grazing pauses, no random wall-clock state.
export function sheepRoute(site,index,seconds){
 if(!Number.isFinite(seconds)||seconds<0||!Number.isInteger(index)||index<0)throw new RangeError('Invalid sheep route');
 const phase=(seconds+index*2.1)%12;
 const elapsed=seconds+index*2.1;
 const motion=Math.floor(elapsed/12)*7+Math.min(phase,7);
 const a=motion*.85+index*.9;
 return {x:site.x+.62*Math.sin(a),z:site.z+.52*Math.cos(a),yaw:Math.atan2(.62*Math.cos(a),-.52*Math.sin(a)),pose:phase<7?'walk':phase<11?'graze':'idle'};
}

// Farm 09 has ONLY the Rabbit Garden link until Farm 10 is built.
// Farm 10 is the planned intersection: Farm 01 (north), Farm 09 (east), Farm 11 (south).
export const SHEEP_REST=Object.freeze({period:240,pasture:200,arrive:215,wake:225,scale:.70});
function travel(points,t){
 const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.z-points[i].z));
 const total=lengths.reduce((a,b)=>a+b,0);
 let distance=Math.max(0,Math.min(1,t))*total,i=0;
 while(i<lengths.length-1&&distance>lengths[i]){distance-=lengths[i];i++;}
 const a=points[i],b=points[i+1],u=lengths[i]?Math.min(1,distance/lengths[i]):1;
 return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,yaw:Math.atan2(b.x-a.x,b.z-a.z)};
}
export function sheepRestPose(stall){
 return {x:stall.x,z:stall.z,yaw:Math.PI,ground:.47,scale:SHEEP_REST.scale,pose:'rest',resting:true};
}
export function sheepRestRoute(site,index,seconds,stall){
 if(!Number.isFinite(seconds)||seconds<0||!Number.isInteger(index)||index<0||!stall)throw new RangeError('Invalid sheep rest route');
 const phase=(seconds+index*40+202)%SHEEP_REST.period;
 const {pasture,arrive,wake,period,scale}=SHEEP_REST;
 if(phase<pasture)return {...sheepRoute(site,index,phase),ground:.10,scale:1,resting:false};
 if(phase>=arrive&&phase<wake)return sheepRestPose(stall);
 const entering=phase<arrive,endpoint=sheepRoute(site,index,entering?pasture:0);
 const lane=-4.95;
 // Southern sheep use the gap between pasture sites, rather than cross the north row.
 const gap=site.x<0?site.x-2.45:site.x+2.45;
 const points=[endpoint,...(site.z>0?[{x:gap,z:endpoint.z},{x:gap,z:lane}]:[{x:endpoint.x,z:lane}]),{x:stall.x,z:lane},{x:stall.x,z:stall.z}];
 const p=travel(entering?points:[...points].reverse(),entering?(phase-pasture)/(arrive-pasture):(phase-wake)/(period-wake));
 const inEntry=Math.abs(p.x-stall.x)<.001,shrink=inEntry?Math.max(0,Math.min(1,(-p.z-4.95)/1.15)):0;
 const floor=inEntry?Math.max(0,Math.min(1,(-p.z-5.70)/.65)):0;
 const pad=inEntry?Math.max(0,Math.min(1,(-p.z-6.95)/.65)):0;
 return {...p,ground:.10+.18*floor+.19*pad,scale:1-(1-scale)*shrink,pose:'walk',resting:false};
}
// Low decorative flowers, deterministic and deliberately excluded from station and gate clearances.
export function sheepFlowerSites(layout=sheepFarmLayout()){
 const centers=[[-10,-3.7],[10,-3.7],[-10,3.7],[10,3.7],[-5,9.5],[5,9.5],[-2.9,8.9],[2.9,8.9],[-2.5,2.5],[2.5,2.5],[-2.5,-2.4],[2.5,-2.4]];
 const sites=[];
 for(const [j,[x,z]] of centers.entries())for(let i=0;i<10;i++){
  const a=i*2.399963+j*.83,r=.72*Math.sqrt((i+.5)/10),xx=x+r*Math.cos(a),zz=z+r*Math.sin(a);
  if(Math.abs(xx)>11.3||Math.abs(zz)>11.3||(Math.abs(xx)>9.7&&Math.abs(zz)<2.4)||(Math.abs(zz)>9.7&&Math.abs(xx)<2.4))continue;
  if(layout.obstacles.some(o=>layout.tile.x+xx>o.minX-.35&&layout.tile.x+xx<o.maxX+.35&&layout.tile.z+zz>o.minZ-.35&&layout.tile.z+zz<o.maxZ+.35))continue;
  if(Object.values(layout.approaches).some(p=>Math.hypot(xx-p.x,zz-p.z)<.95))continue;
  sites.push({x:xx,z:zz,height:.19+.08*((i+j*3)%5)/4,color:(i+j)%4});
 }
 return sites;
}
