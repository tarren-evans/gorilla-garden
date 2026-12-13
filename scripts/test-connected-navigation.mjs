import assert from 'node:assert/strict';
import { FARM_CONNECTIONS } from '../src/world/connections.js';
import { getFarmTile } from '../src/world/registry.js';
import { createConnectedNavigation } from '../src/world/navigation.js';
for(const c of FARM_CONNECTIONS){
 const a=getFarmTile(c.from), b=getFarmTile(c.to);
 const n=createConnectedNavigation({collisions:{obstacles:[]}},{obstacles:[]},c);
 let r=n.move(a.x,a.z,b.x-a.x,b.z-a.z);
 assert(Math.hypot(r.x-b.x,r.z-b.z)<.001,c.id);
 r=n.move(b.x,b.z,a.x-b.x,a.z-b.z);
 assert(Math.hypot(r.x-a.x,r.z-a.z)<.001,c.id);
 r=n.move(c.x,c.z,c.axis==='z'?10:0,c.axis==='x'?10:0);
 assert(Math.hypot(r.x-c.x,r.z-c.z)<=1.35+.001);
 const panel=n.obstacles.find(o=>o.id.endsWith('-open-panel'));
 assert(n.isBlocked((panel.minX+panel.maxX)/2,(panel.minZ+panel.maxZ)/2));
}
console.log('22 bidirectional navigation simulations, rail blocking and open-panel collision PASS');
