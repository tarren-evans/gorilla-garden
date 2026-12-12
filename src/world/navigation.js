import { createCollisionSystem } from './collisions.js';

const PLAYER_RADIUS = 0.45;
const MAX_SUBSTEP = 0.10;

export function createConnectedNavigation(
    firstFarm,
    secondFarm,
    connection
) {
    const obstacles = [
        ...firstFarm.collisions.obstacles.map(obstacle => ({
            ...obstacle,
            id: `farm-1-${obstacle.id}`
        })),
        ...secondFarm.obstacles
    ];

    const solids = createCollisionSystem(obstacles);

    const regions = [
        {
            minX: -10.8, maxX: 10.8,
            minZ: -10.8, maxZ: 10.8
        },
        {
            minX: 19.2, maxX: 40.8,
            minZ: -10.8, maxZ: 10.8
        },
        {
            minX: 10.7, maxX: 19.3,
            minZ: connection.bounds.minZ + PLAYER_RADIUS + 0.19,
            maxZ: connection.bounds.maxZ - PLAYER_RADIUS - 0.19
        }
    ];

    const bounds = Object.freeze({
        minX: -11.5,
        maxX: 41.5,
        minZ: -11.5,
        maxZ: 11.5
    });

    function isWalkable(x, z) {
        if (!Number.isFinite(x) || !Number.isFinite(z)) {
            return false;
        }

        return regions.some(region =>
            x >= region.minX &&
            x <= region.maxX &&
            z >= region.minZ &&
            z <= region.maxZ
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