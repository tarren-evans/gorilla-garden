import assert from 'node:assert/strict';
import { FARM_CONNECTIONS } from '../src/world/connections.js';
import { getFarmTile } from '../src/world/registry.js';
import { traversalLayout } from '../src/world/traversal-layout.js';
for (const c of FARM_CONNECTIONS) {
    const l = traversalLayout(c), a = getFarmTile(c.from), b = getFarmTile(c.to);
    const inside = (x,z) => l.regions.some(r=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ);
    for(let i=0;i<=300;i++) assert(inside(a.x+(b.x-a.x)*i/300,a.z+(b.z-a.z)*i/300),c.id);
    assert(!inside(c.x+(c.axis==='z'?1.5:0),c.z+(c.axis==='x'?1.5:0)));
    const p=l.panel;
    assert(p.minX<p.maxX&&p.minZ<p.maxZ);
    const distance=c.axis==='x'?Math.max(p.minZ-c.z,c.z-p.maxZ):Math.max(p.minX-c.x,c.x-p.maxX);
    assert(distance>.45);
}
console.log('22 traversal layouts: continuous centerline, rail clearance and open-panel envelopes PASS');
