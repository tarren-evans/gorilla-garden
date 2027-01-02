import { WORLD_BOUNDS as b } from './registry.js';
export const ruralSites = Object.freeze([
 {x:b.minX-36,z:b.minZ+18,axis:'x',kind:'barn'},
 {x:b.maxX+36,z:b.maxZ-18,axis:'x',kind:'house'},
 {x:b.minX+114,z:b.minZ-36,axis:'z',kind:'orchard'},
 {x:b.maxX-42,z:b.maxZ+36,axis:'z',kind:'barn'}
].map(Object.freeze));
export function ruralReserved(x,z,pad=0) {
 return ruralSites.some(s=>Math.abs(x-s.x)<19+pad && Math.abs(z-s.z)<19+pad);
}
export function ruralRoad(x,z) {
 return ruralSites.some(s=>s.axis==='x' ? Math.abs(z-s.z)<1.5 && Math.abs(x-s.x)<24 : Math.abs(x-s.x)<1.5 && Math.abs(z-s.z)<24);
}
