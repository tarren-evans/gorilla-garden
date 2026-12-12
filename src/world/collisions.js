import * as THREE from 'three';

export const COLLISION_SETTINGS = Object.freeze({
    playerRadius: 0.45,
    maxSubstep: 0.10
});

function footprint(id, object) {
    if (!object?.isObject3D) {
        throw new Error(`Missing collision geometry: ${id}`);
    }

    object.updateWorldMatrix(true, true);

    const box = new THREE.Box3().setFromObject(object);

    if (box.isEmpty()) {
        throw new Error(`Empty collision geometry: ${id}`);
    }

    return {
        id,
        minX: box.min.x,
        maxX: box.max.x,
        minZ: box.min.z,
        maxZ: box.max.z
    };
}

export function createWorldCollisions(garden, props, shop) {
    const obstacles = [];

    for (const plot of garden.plots) {
        obstacles.push(
            footprint(`plot-${plot.id}`, plot.group)
        );
    }

    for (const station of props.stations) {
        obstacles.push(
            footprint(station.id, station.group)
        );
    }

    props.trees.forEach((entry, index) => {
        const tree = entry?.isObject3D ? entry : entry?.group;

        if (!tree?.isObject3D) {
            throw new Error('Missing tree geometry.');
        }

        tree.updateWorldMatrix(true, true);

        let trunk = null;
        let lowestY = Infinity;

        tree.traverse(child => {
            if (!child.isMesh) return;

            const box = new THREE.Box3().setFromObject(child);

            if (box.min.y < lowestY) {
                lowestY = box.min.y;
                trunk = child;
            }
        });

        obstacles.push(
            footprint(`tree-${index + 1}`, trunk)
        );
    });

    obstacles.push({
        id: 'farm-shop',
        ...shop.footprint
    });

    return createCollisionSystem(obstacles);
}

export function createCollisionSystem(
    obstacles,
    settings = COLLISION_SETTINGS
) {
    const radius = settings.playerRadius;
    const maxSubstep = settings.maxSubstep;

    if (!Number.isFinite(radius) || radius <= 0 ||
        !Number.isFinite(maxSubstep) || maxSubstep <= 0) {
        throw new Error('Invalid collision settings.');
    }

    const ids = new Set();

    const solids = obstacles.map(obstacle => {
        const values = [
            obstacle.minX,
            obstacle.maxX,
            obstacle.minZ,
            obstacle.maxZ
        ];

        if (!values.every(Number.isFinite) ||
            obstacle.minX >= obstacle.maxX ||
            obstacle.minZ >= obstacle.maxZ ||
            ids.has(obstacle.id)) {
            throw new Error(`Invalid obstacle: ${obstacle.id}`);
        }

        ids.add(obstacle.id);

        return Object.freeze({ ...obstacle });
    });

    function isBlocked(x, z) {
        if (!Number.isFinite(x) || !Number.isFinite(z)) {
            return true;
        }

        for (const solid of solids) {
            const closestX = Math.max(
                solid.minX,
                Math.min(x, solid.maxX)
            );

            const closestZ = Math.max(
                solid.minZ,
                Math.min(z, solid.maxZ)
            );

            const dx = x - closestX;
            const dz = z - closestZ;

            if (dx * dx + dz * dz < radius * radius) {
                return true;
            }
        }

        return false;
    }

    function move(x, z, dx, dz, limits) {
        if (![x, z, dx, dz].every(Number.isFinite)) {
            throw new Error('Invalid collision movement.');
        }

        const steps = Math.max(
            1,
            Math.ceil(Math.hypot(dx, dz) / maxSubstep)
        );

        const stepX = dx / steps;
        const stepZ = dz / steps;

        let blockedX = false;
        let blockedZ = false;

        for (let i = 0; i < steps; i++) {
            const nextX = THREE.MathUtils.clamp(
                x + stepX,
                limits.minX,
                limits.maxX
            );

            if (!isBlocked(nextX, z)) {
                if (nextX !== x + stepX) blockedX = true;
                x = nextX;
            } else {
                blockedX = true;
            }

            const nextZ = THREE.MathUtils.clamp(
                z + stepZ,
                limits.minZ,
                limits.maxZ
            );

            if (!isBlocked(x, nextZ)) {
                if (nextZ !== z + stepZ) blockedZ = true;
                z = nextZ;
            } else {
                blockedZ = true;
            }
        }

        return { x, z, blockedX, blockedZ };
    }

    return Object.freeze({
        obstacles: Object.freeze(solids),
        radius,
        isBlocked,
        move
    });
}
