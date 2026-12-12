export const LEVEL_COUNT = 15;

export const LEVEL_ONE = Object.freeze({
    id: 1,
    name: 'My First Garden',
    startingCoins: 25,

    world: Object.freeze({
        width: 26,
        depth: 26,
        fenceInset: 1,
        movementInset: 1.5,
        entranceHalfWidth: 1.6,
        plotSpacing: 4.4,
        plotRows: 3,
        plotColumns: 3,
        plotOffsetZ: -1,
        spawnX: 0,
        spawnZ: 9
    }),

    stations: Object.freeze({
        seeds: Object.freeze({ x: -9, z: -4 }),
        water: Object.freeze({ x: -9, z: 1 }),
        harvest: Object.freeze({ x: 9, z: 2 }),
        shop: Object.freeze({ x: 0, z: -10.05 })
    }),

    mission: Object.freeze({
        crop: 'carrot',
        target: 3
    })
});

export function getLevelConfig(levelId) {
    if (levelId !== 1) {
        throw new RangeError(
            `Level ${levelId} is not implemented yet.`
        );
    }

    return LEVEL_ONE;
}