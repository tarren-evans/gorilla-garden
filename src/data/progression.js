const definitions = [
    [1, 50, [['carrots', 15, 'Harvest carrots']]],
    [2, 100, [['vegetables', 10, 'Harvest vegetables']]],
    [3, 175, [['berries', 15, 'Harvest berries']]],
    [4, 250, [['fruit', 20, 'Harvest fruit']]],
    [5, 350, [['largeCrops', 15, 'Harvest pumpkins and corn']]],
    [6, 450, [['eggs', 20, 'Collect chicken eggs']]],
    [7, 550, [['duckEggs', 25, 'Collect duck eggs']]],
    [8, 700, [
        ['carrots', 20, 'Harvest carrots'],
        ['rabbitCare', 10, 'Care for rabbits']
    ]],
    [9, 850, [['wool', 25, 'Collect wool']]],
    [10, 1000, [['pigCare', 30, 'Care for pigs']]],
    [11, 1250, [['milk', 30, 'Collect milk']]],
    [12, 1500, [['horseCare', 35, 'Care for horses']]],
    [13, 1800, [['tropicalFruit', 40, 'Harvest tropical fruit']]],
    [14, 2000, [['gorillaClues', 5, 'Discover gorilla clues']]],
    [15, 0, [['gorillaVictory', 1, 'Defeat the rude gorilla']]]
];

export const FARM_PROGRESSION = Object.freeze(
    definitions.map(([farmId, cost, objectives]) =>
        Object.freeze({
            farmId,
            nextFarmId: farmId < 15 ? farmId + 1 : null,
            cost,
            objectives: Object.freeze(
                objectives.map(([key, target, label]) =>
                    Object.freeze({ key, target, label })
                )
            ),
            reward: farmId === 15 ? 'Golden Carrot' : null
        })
    )
);

export function getFarmProgression(farmId) {
    if (
        !Number.isInteger(farmId) ||
        farmId < 1 ||
        farmId > FARM_PROGRESSION.length
    ) {
        throw new RangeError(`Invalid farm: ${farmId}`);
    }

    return FARM_PROGRESSION[farmId - 1];
}

export function evaluateExpansion(
    farmId,
    progress,
    coins,
    currentUnlocked = true,
    nextUnlocked = false
) {
    const definition = getFarmProgression(farmId);

    const objectives = definition.objectives.map(objective => {
        const raw = progress?.[objective.key];

        const current =
            Number.isSafeInteger(raw) && raw >= 0
                ? raw
                : 0;

        return Object.freeze({
            ...objective,
            current,
            complete: current >= objective.target
        });
    });

    const objectiveComplete = objectives.every(
        objective => objective.complete
    );

    const validCoins =
        Number.isSafeInteger(coins) && coins >= 0;

    const fundsComplete =
        validCoins && coins >= definition.cost;

    return Object.freeze({
        farmId,
        nextFarmId: definition.nextFarmId,
        cost: definition.cost,
        coins: validCoins ? coins : 0,
        objectives: Object.freeze(objectives),
        objectiveComplete,
        fundsComplete,
        eligible:
            definition.nextFarmId !== null &&
            currentUnlocked === true &&
            nextUnlocked === false &&
            objectiveComplete &&
            fundsComplete,
        alreadyUnlocked: nextUnlocked === true
    });
}