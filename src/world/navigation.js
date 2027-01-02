import { getFarmTile } from './registry.js';
import { traversalLayout } from './traversal-layout.js';
import { createCollisionSystem, COLLISION_SETTINGS } from './collisions.js';

const PLAYER_RADIUS = COLLISION_SETTINGS.playerRadius;
const MAX_SUBSTEP = COLLISION_SETTINGS.maxSubstep;

export function createConnectedNavigation(
    firstFarm,
    secondFarm,
    connection
) {
    return createWorldNavigation([{...firstFarm,tile:getFarmTile(connection.from)}, {...secondFarm,tile:getFarmTile(connection.to)}], [connection]);
}

export function createWorldNavigation(farms, connections, extension=null) {
    const layouts = connections.map(traversalLayout);
    const regions = [...(extension?.regions??[]), ...farms.map(({tile}) => ({minX:tile.x-10.8,maxX:tile.x+10.8,minZ:tile.z-10.8,maxZ:tile.z+10.8})), ...layouts.map(l=>l.regions[2])];
    const bounds = {minX:Math.min(...regions.map(r=>r.minX))-.7,maxX:Math.max(...regions.map(r=>r.maxX))+.7,minZ:Math.min(...regions.map(r=>r.minZ))-.7,maxZ:Math.max(...regions.map(r=>r.maxZ))+.7};
    const obstacles = [...(extension?.obstacles??[]), ...farms.flatMap((farm,i)=>(farm.obstacles ?? farm.collisions.obstacles).map(o=>({...o,id:`farm-${i}-${o.id}`}))), ...layouts.map(l=>l.panel)];

    const solids = createCollisionSystem(obstacles);

    function isWalkable(x, z) {
        if (!Number.isFinite(x) || !Number.isFinite(z)) {
            return false;
        }

        return regions.some(region =>
            x >= region.minX &&
            x <= region.maxX &&
            z >= region.minZ &&
            z <= region.maxZ && (!region.contains || region.contains(x,z))
        );
    }

    function isBlocked(x, z) {
        return !isWalkable(x, z) || solids.isBlocked(x, z);
    }

    function move(x, z, dx, dz) {
        if (![x, z, dx, dz].every(Number.isFinite)) {
            throw new Error('Invalid connected movement.');
        }

        const steps = Math.max(
            1,
            Math.ceil(Math.hypot(dx, dz) / MAX_SUBSTEP)
        );

        const stepX = dx / steps;
        const stepZ = dz / steps;

        let blockedX = false;
        let blockedZ = false;

        for (let i = 0; i < steps; i++) {
            const nextX = x + stepX;

            if (stepX !== 0) {
                if (!isBlocked(nextX, z)) {
                    x = nextX;
                } else {
                    blockedX = true;
                }
            }

            const nextZ = z + stepZ;

            if (stepZ !== 0) {
                if (!isBlocked(x, nextZ)) {
                    z = nextZ;
                } else {
                    blockedZ = true;
                }
            }
        }

        return { x, z, blockedX, blockedZ };
    }

    return Object.freeze({
        bounds,
        obstacles: solids.obstacles,
        radius: PLAYER_RADIUS,
        isWalkable,
        isBlocked,
        move
    });
}
