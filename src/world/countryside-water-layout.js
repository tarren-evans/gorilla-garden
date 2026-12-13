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
export function waterReserved(x,z,pad=0) { return waterDistance(x,z)<pad; }
export function waterTerrain(x,z,h) {
 const d=waterDistance(x,z);
 const t=Math.max(0,Math.min(1,(d+2)/7));
 return (waterY-.8)*(1-t)+h*t;
}

// A shallow, close river along the northern edge of the playable world.
export const nearRiverY=-1.05 + datumShift;
export function nearRiverZ(x) { return b.minZ-6-.45*Math.sin((x-b.minX)*.12); }
export function nearRiverDistance(x,z) {
 const end=Math.max(b.minX-x,0,x-b.maxX);
 return Math.hypot(end,z-nearRiverZ(x))-1.65;
}
export function nearRiverTerrain(x,z,h) {
 const t=Math.max(0,Math.min(1,(nearRiverDistance(x,z)+.5)/1.5));
 return (-1.65 + datumShift)*(1-t)+h*t;
}
