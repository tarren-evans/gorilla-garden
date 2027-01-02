import {getFarmTile} from './registry.js';
import {getFarmDefinition} from '../data/farms.js';
import {getLevelConfig} from '../data/levels.js';
import {farmFenceOpenings} from './fence-layout.js';
import {RABBIT_RESIDENTS} from '../data/rabbit-residents.js';
export function rabbitFarmLayout({berryShortcut=false,sheepPreview=false,tropicalShortcut=false}={}){
 const tile=getFarmTile(8),definition=getFarmDefinition(8),base=getLevelConfig(1);
 const stations={shop:{x:-7.5,z:8},hutch:{x:7.5,z:8},feeder:{x:-9,z:3.5},water:{x:9,z:3.5}};
 const level={...base,id:8,name:definition.name,world:{...base.world,plotRows:2,plotColumns:2,spawnX:9,spawnZ:0},stations};
 const structures=[
  {id:'rabbit-shop',...stations.shop,width:4.2,depth:3.2,facing:'north'},
  {id:'rabbit-hutch',...stations.hutch,width:6,depth:3.2,facing:'north'},
  {id:'rabbit-feeder',...stations.feeder,width:1.8,depth:1.4},
  {id:'rabbit-water',...stations.water,width:1.8,depth:1.4}
 ];
 const beds=[[-5.7,-8.9],[5.7,-8.9],[-5.7,-4.5],[5.7,-4.5]].map(([x,z],i)=>({id:'rabbit-carrot-bed-'+(i+1),x,z,width:3.2,depth:2.4,crop:'carrot'}));
 const footprint=({id,x,z,width,depth})=>({id,minX:tile.x+x-width/2,maxX:tile.x+x+width/2,minZ:tile.z+z-depth/2,maxZ:tile.z+z+depth/2});
 const obstacles=[...structures,...beds].map(footprint);
 const sites=[[-5,3],[-2.8,3],[2.8,3],[5,3],[-3,7],[3,7]];
 const residents=RABBIT_RESIDENTS.map((r,i)=>({id:r.id,name:r.name,x:sites[i][0],z:sites[i][1],stallId:'rabbit-stall-'+(i+1)}));
 const stalls=residents.map((r,i)=>({id:r.stallId,residentId:r.id,x:stations.hutch.x+(i-2.5)*.84,z:7.8}));
 const approaches={shop:{x:-7.5,z:5.7},hutch:{x:7.5,z:5.7},feeder:{x:-9,z:1.9},water:{x:9,z:1.9},...Object.fromEntries(beds.map(b=>[b.id,{x:b.x,z:b.z+2.2}]))};
 return {tile,definition,level,structures,beds,obstacles,residents,stalls,approaches,openings:farmFenceOpenings(8,[7,...(berryShortcut?[3]:[]),...(sheepPreview?[9]:[]),...(tropicalShortcut?[13]:[])])};
}
export function rabbitRoute(site,index,seconds){
 if(!Number.isFinite(seconds)||seconds<0||!Number.isInteger(index)||index<0)throw new RangeError('Invalid rabbit route');
 const phase=(seconds+index*.63)%4;
 const active=Math.floor((seconds+index*.63)/4)*2.6+Math.min(phase,2.6);
 const a=active*.85+index*1.1;
 return {x:site.x+.32*Math.sin(a),z:site.z+.26*Math.cos(a),yaw:Math.atan2(.32*Math.cos(a),-.26*Math.sin(a)),pose:phase<2.6?'hop':'idle'};
}

// Staggered rest schedules with continuous approach and return through the front of the hutch.
export function rabbitRestRoute(site,index,seconds,stall){
 if(!Number.isFinite(seconds)||seconds<0||!Number.isInteger(index)||index<0||!stall)throw new RangeError('Invalid rabbit rest route');
 const phase=(seconds+index*14)%84;
 if(phase<60)return {...rabbitRoute(site,index,phase),ground:.10,scale:1,resting:false};
 const start=rabbitRoute(site,index,60),end=rabbitRoute(site,index,0);
 const enter=[start,{x:site.x,z:5.2},{x:stall.x,z:5.2},{x:stall.x,z:stall.z}];
 const exit=[{x:stall.x,z:stall.z},{x:stall.x,z:5.2},{x:site.x,z:5.2},end];
 if(phase>=66&&phase<75)return {x:stall.x,z:stall.z,yaw:Math.PI,pose:'sleep',ground:.475,scale:.72,resting:true};
 const points=phase<66?enter:exit,t=phase<66?(phase-60)/6:(phase-75)/9;
 const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.z-points[i].z));
 let d=t*lengths.reduce((a,b)=>a+b,0),segment=0;
 while(segment<lengths.length-1&&d>lengths[segment]){d-=lengths[segment];segment++;}
 const a=points[segment],b=points[segment+1],u=lengths[segment]?Math.min(1,d/lengths[segment]):1;
 const x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u;
 const lift=Math.abs(x-stall.x)<.01?Math.max(0,Math.min(1,(z-5.65)/1.0)):0;
 return {x,z,yaw:Math.atan2(b.x-a.x,b.z-a.z),pose:lift>0?'settle':'hop',ground:.10+.375*lift,scale:1-.28*(Math.abs(x-stall.x)<.01?Math.max(0,Math.min(1,(z-5.2)/1.05)):0),resting:false};
}
