import { CONNECTION_SETTINGS, FARM_CONNECTIONS } from './connections.js';
import { getFarmTile } from './registry.js';

// Planning geometry only: no scene or collision state is mutated.
export function connectionGeometry(connection, approachDepth = 2) {
    const { fromGate: a, toGate: b, width, axis } = connection;
    const radius = CONNECTION_SETTINGS.playerRadius;
    if (!Number.isFinite(approachDepth) || approachDepth < radius ||
        !Number.isFinite(width) || width <= 2 * radius || !['x', 'z'].includes(axis)) {
        throw new RangeError('Invalid connection clearance');
    }
    const horizontal = axis === 'x';
    const half = width / 2;
    const rect = (p, q, padding, cross) => Object.freeze(horizontal ? {
        minX: Math.min(p.x, q.x) - padding, maxX: Math.max(p.x, q.x) + padding,
        minZ: p.z - cross, maxZ: p.z + cross
    } : {
        minX: p.x - cross, maxX: p.x + cross,
        minZ: Math.min(p.z, q.z) - padding, maxZ: Math.max(p.z, q.z) + padding
    });
    const bridge = rect(a, b, 0, half);
    const corridor = rect(a, b, approachDepth, half);
    // Reserve full corridor width; centerline travel has radius clearance.
    const centerTravel = rect(a, b, approachDepth - radius, half - radius);
    return Object.freeze({ bridge, corridor, centerTravel, approachDepth,
        gateSpan: Math.hypot(b.x - a.x, b.z - a.z), clearWidth: width - 2 * radius });
}

export function overlappingFootprints(bounds, footprints) {
    const valid = b => b && [b.minX,b.maxX,b.minZ,b.maxZ].every(Number.isFinite) &&
        b.minX < b.maxX && b.minZ < b.maxZ;
    if (!valid(bounds)) throw new RangeError('Invalid corridor bounds');
    return footprints.filter(b => {
        if (!valid(b)) throw new RangeError(`Invalid footprint: ${b?.id}`);
        return b.minX < bounds.maxX && b.maxX > bounds.minX &&
            b.minZ < bounds.maxZ && b.maxZ > bounds.minZ;
    });
}

export function validateConnectionRegistry(connections = FARM_CONNECTIONS) {
    const ids = new Set();
    for (const c of connections) {
        const a = getFarmTile(c.from), b = getFarmTile(c.to);
        const g = connectionGeometry(c);
        const dx = b.x - a.x, dz = b.z - a.z;
        const direction = dx > 0 ? 'east' : dx < 0 ? 'west' : dz > 0 ? 'south' : 'north';
        const reverse = {east:'west',west:'east',north:'south',south:'north'}[direction];
        if (ids.has(c.id) || a.neighbors[direction] !== b.id || b.neighbors[reverse] !== a.id ||
            c.direction !== direction || c.reverseDirection !== reverse ||
            c.fromGate.direction !== direction || c.toGate.direction !== reverse ||
            c.axis !== (dx ? 'x' : 'z') || g.gateSpan !== c.length ||
            Object.keys(g.bridge).some(k => g.bridge[k] !== c.bounds[k])) {
            throw new Error(`Invalid connection: ${c.id}`);
        }
        ids.add(c.id);
    }
    return ids.size;
}
