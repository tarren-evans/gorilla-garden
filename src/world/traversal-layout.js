import { getFarmTile } from './registry.js';
import { CONNECTION_SETTINGS } from './connections.js';
import { GATE_POST } from './fence-layout.js';

// Preserve the accepted farm interior limit and overlap the approach by .1.
export function traversalLayout(connection) {
    const a = getFarmTile(connection.from), b = getFarmTile(connection.to);
    const radius = CONNECTION_SETTINGS.playerRadius;
    const interior = 10.8;
    const approach = 1.3;
    const cross = connection.width / 2 - radius - GATE_POST.capWidth / 2;
    if (cross <= 0) throw new RangeError('Insufficient traversal clearance');
    const farm = t => ({minX:t.x-interior,maxX:t.x+interior,minZ:t.z-interior,maxZ:t.z+interior});
    const g = connection.bounds;
    const corridor = connection.axis === 'x' ? {
        minX:g.minX-approach,maxX:g.maxX+approach,minZ:connection.z-cross,maxZ:connection.z+cross
    } : {minX:connection.x-cross,maxX:connection.x+cross,minZ:g.minZ-approach,maxZ:g.maxZ+approach};
    // Fully open panel extends toward destination, beside the negative local Z post.
    // Conservative envelope includes hinge and latch; no per-frame mesh queries.
    const forward = {east:[1,0],west:[-1,0],north:[0,-1],south:[0,1]}[connection.direction];
    const [dx,dz] = forward;
    const side = -connection.width/2 + .40;
    const corners = [-.10, connection.width-.46].flatMap(u => [side-.10,side+.10].map(v => ({
        x:connection.fromGate.x+dx*u-dz*v,
        z:connection.fromGate.z+dz*u+dx*v
    })));
    const panel = {id:`${connection.id}-open-panel`,minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z))};
    const regions = [farm(a),farm(b),corridor].map(Object.freeze);
    const bounds = {minX:Math.min(a.x,b.x)-11.5,maxX:Math.max(a.x,b.x)+11.5,minZ:Math.min(a.z,b.z)-11.5,maxZ:Math.max(a.z,b.z)+11.5};
    return Object.freeze({regions:Object.freeze(regions),bounds:Object.freeze(bounds),panel:Object.freeze(panel)});
}
