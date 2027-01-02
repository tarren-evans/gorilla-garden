import { WORLD_BOUNDS as b } from './registry.js';
import { CONNECTION_SETTINGS } from './connections.js';
// Translate water and channel beds with the countryside datum.
const datumShift = CONNECTION_SETTINGS.groundHeight - CONNECTION_SETTINGS.terrainClearance + 0.95;
export const ponds=Object.freeze([
 Object.freeze({x:b.minX-48,z:b.minZ-45,rx:13,rz:9}),
 Object.freeze({x:b.maxX+35,z:b.maxZ+52,rx:15,rz:11})
]);
export const waterY=0.1 + datumShift;
export function streamX(z) { return b.maxX+73+2*Math.sin((z-b.minZ)*.065); }
export function waterDistance(x,z) {
 const pond=Math.min(...ponds.map(p=> (Math.hypot((x-p.x)/p.rx,(z-p.z)/p.rz)-1)*Math.min(p.rx,p.rz)));
 const stream=Math.abs(x-streamX(z))-3.5;
 return Math.min(pond,stream);
}
export function waterReserved(x,z,pad=0) { return Math.min(waterDistance(x,z),headDistance(x,z))<pad; }
export function waterTerrain(x,z,h) {
 const high=headDistance(x,z);
 if(high<5 && x<=springX){
  const bank=Math.max(headY+.8,h);
  const bed=Math.min(.25,headY-1);
  const rim=Math.max(0,Math.min(1,(high+1.5)/2.7));
  return bed+(bank-bed)*rim+(h-bank)*Math.max(0,(high-1.2)/3.8);
 }
 const d=waterDistance(x,z);
 const t=Math.max(0,Math.min(1,(d+2)/7));
 return (waterY-.8)*(1-t)+h*t;
}

// A shallow, close river along the northern edge of the playable world.
export const nearRiverY=-1.05 + datumShift;
export function nearRiverZ(x) { return b.minZ-6-.45*Math.sin((x-b.minX)*.12); }
export const springX=b.minX-3, outletX=b.maxX+3;
export function nearRiverDistance(x,z) {
 const end=Math.max(springX-x,0,x-outletX);
 return Math.hypot(end,z-nearRiverZ(x))-1.65;
}
export function nearRiverTerrain(x,z,h) {
 const t=Math.max(0,Math.min(1,(nearRiverDistance(x,z)+.5)/1.5));
 return (-1.65 + datumShift)*(1-t)+h*t;
}

export const headY=2.595;
const bends=[[ponds[0].x,ponds[0].z],[-49,-52],[-46,-44],[-47,-37],[-43,-33],[-32,-32],[-28,-29],[-28,-24],[-24,-20],[springX,nearRiverZ(springX)]];
export function headDistance(x,z){
 if(x>springX+6||z>-10)return Infinity;
 const lake=ponds[0];
 let d=(Math.hypot((x-lake.x)/lake.rx,(z-lake.z)/lake.rz)-1)*lake.rz;
 for(let i=1;i<bends.length;i++){
  const [a,b]=bends[i-1],u=bends[i][0]-a,v=bends[i][1]-b;
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
  d=Math.min(d,Math.hypot(x-a-t*u,z-b-t*v)-2.24);
 }
 return d;
}
