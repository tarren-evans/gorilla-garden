import {
    FARM_TILES,
    WORLD_LAYOUT,
    getFarmTile
} from './registry.js';

export const CONNECTION_SETTINGS = Object.freeze({
    pathwayWidth: 4,
    fenceInset: 1,
    groundHeight: 0.1,
    terrainClearance: 0.02,
    playerRadius: 0.45
});

const opposite = Object.freeze({
    north: 'south',
    south: 'north',
    east: 'west',
    west: 'east'
});

function createConnection(a, b, direction) {
    const width = CONNECTION_SETTINGS.pathwayWidth;
    const halfWidth = width / 2;

    const horizontal =
        direction === 'east' ||
        direction === 'west';

    const x = (a.x + b.x) / 2;
    const z = (a.z + b.z) / 2;

    const length =
        WORLD_LAYOUT.connectingSpace +
        CONNECTION_SETTINGS.fenceInset * 2;

    const bounds = horizontal
        ? {
            minX: x - length / 2,
            maxX: x + length / 2,
            minZ: z - halfWidth,
            maxZ: z + halfWidth
        }
        : {
            minX: x - halfWidth,
            maxX: x + halfWidth,
            minZ: z - length / 2,
            maxZ: z + length / 2
        };

    const dx = Math.sign(b.x - a.x);
    const dz = Math.sign(b.z - a.z);

    const fenceDistance =
        (horizontal
            ? WORLD_LAYOUT.farmWidth
            : WORLD_LAYOUT.farmDepth) / 2 -
        CONNECTION_SETTINGS.fenceInset;

    return Object.freeze({
        id: `farm-${a.id}-${b.id}`,
        from: a.id,
        to: b.id,
        direction,
        reverseDirection: opposite[direction],
        axis: horizontal ? 'x' : 'z',
        x,
        z,
        width,
        length,
        bounds: Object.freeze(bounds),
        fromGate: Object.freeze({
            x: a.x + dx * fenceDistance,
            z: a.z + dz * fenceDistance,
            direction
        }),
        toGate: Object.freeze({
            x: b.x - dx * fenceDistance,
            z: b.z - dz * fenceDistance,
            direction: opposite[direction]
        })
    });
}

const connections = [];

for (const farm of FARM_TILES) {
    for (const [direction, neighborId] of
        Object.entries(farm.neighbors)) {

        if (neighborId <= farm.id) continue;

        connections.push(
            createConnection(
                farm,
                getFarmTile(neighborId),
                direction
            )
        );
    }
}

export const FARM_CONNECTIONS = Object.freeze(
    connections
);

export function getFarmConnections(id) {
    getFarmTile(id);

    return FARM_CONNECTIONS.filter(connection =>
        connection.from === id ||
        connection.to === id
    );
}

export function getConnectionBetween(a, b) {
    getFarmTile(a);
    getFarmTile(b);

    return FARM_CONNECTIONS.find(connection =>
        (connection.from === a &&
            connection.to === b) ||
        (connection.from === b &&
            connection.to === a)
    ) ?? null;
}

export function isConnectionOpen(connection, state) {
    return state.isUnlocked(connection.from) &&
        state.isUnlocked(connection.to);
}

export function findConnectionAt(x, z) {
    if (!Number.isFinite(x) ||
        !Number.isFinite(z)) {
        return null;
    }

    return FARM_CONNECTIONS.find(connection =>
        x >= connection.bounds.minX &&
        x <= connection.bounds.maxX &&
        z >= connection.bounds.minZ &&
        z <= connection.bounds.maxZ
    ) ?? null;
}
