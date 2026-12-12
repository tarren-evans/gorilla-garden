export const WORLD_LAYOUT = Object.freeze({
    columns: 5,
    rows: 3,
    farmWidth: 26,
    farmDepth: 26,
    connectingSpace: 4,
    spacing: 30,
    farmCount: 15
});

const grid = Object.freeze([
    Object.freeze([1, 2, 3, 4, 5]),
    Object.freeze([10, 9, 8, 7, 6]),
    Object.freeze([11, 12, 13, 14, 15])
]);

const farms = [];

for (let row = 0; row < WORLD_LAYOUT.rows; row++) {
    for (let column = 0; column < WORLD_LAYOUT.columns; column++) {
        const id = grid[row][column];

        const x = column * WORLD_LAYOUT.spacing;
        const z = row * WORLD_LAYOUT.spacing;

        const neighbors = {};

        if (row > 0) {
            neighbors.north = grid[row - 1][column];
        }

        if (row < WORLD_LAYOUT.rows - 1) {
            neighbors.south = grid[row + 1][column];
        }

        if (column > 0) {
            neighbors.west = grid[row][column - 1];
        }

        if (column < WORLD_LAYOUT.columns - 1) {
            neighbors.east = grid[row][column + 1];
        }

        farms.push(Object.freeze({
            id,
            row,
            column,
            x,
            z,
            initiallyUnlocked: id === 1,
            prerequisite: id === 1 ? null : id - 1,
            neighbors: Object.freeze(neighbors),
            bounds: Object.freeze({
                minX: x - WORLD_LAYOUT.farmWidth / 2,
                maxX: x + WORLD_LAYOUT.farmWidth / 2,
                minZ: z - WORLD_LAYOUT.farmDepth / 2,
                maxZ: z + WORLD_LAYOUT.farmDepth / 2
            })
        }));
    }
}

export const FARM_TILES = Object.freeze(
    farms.sort((a, b) => a.id - b.id)
);

export const WORLD_BOUNDS = Object.freeze({
    minX: -WORLD_LAYOUT.farmWidth / 2,
    maxX:
        (WORLD_LAYOUT.columns - 1) * WORLD_LAYOUT.spacing +
        WORLD_LAYOUT.farmWidth / 2,
    minZ: -WORLD_LAYOUT.farmDepth / 2,
    maxZ:
        (WORLD_LAYOUT.rows - 1) * WORLD_LAYOUT.spacing +
        WORLD_LAYOUT.farmDepth / 2
});

export function getFarmTile(id) {
    if (!Number.isInteger(id) ||
        id < 1 ||
        id > FARM_TILES.length) {
        throw new RangeError(`Invalid farm ID: ${id}`);
    }

    return FARM_TILES[id - 1];
}

export function findFarmAt(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) {
        return null;
    }

    return FARM_TILES.find(tile =>
        x >= tile.bounds.minX &&
        x <= tile.bounds.maxX &&
        z >= tile.bounds.minZ &&
        z <= tile.bounds.maxZ
    ) ?? null;
}

export function createWorldState() {
    const unlocked = new Set([1]);

    function isUnlocked(id) {
        getFarmTile(id);
        return unlocked.has(id);
    }

    function canUnlock(id) {
        const tile = getFarmTile(id);

        return !unlocked.has(id) &&
            tile.prerequisite !== null &&
            unlocked.has(tile.prerequisite);
    }

    function unlock(id) {
        if (!canUnlock(id)) return false;

        unlocked.add(id);
        return true;
    }

    function getUnlockedIds() {
        return [...unlocked].sort((a, b) => a - b);
    }

    return Object.freeze({
        isUnlocked,
        canUnlock,
        unlock,
        getUnlockedIds
    });
}