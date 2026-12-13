// Staged Farm 03 content; merge into the active crop registry during integration.
export const BERRY_CROP_DEFINITIONS = Object.freeze({
    strawberry: Object.freeze({
        id: 'strawberry', name: 'Strawberry', seedId: 'strawberry', farmId: 3,
        seedCost: 20, growthSeconds: 60, regrowthSeconds: 30,
        yieldPerHarvest: 3, saleValue: 8, waterPerCycle: 1,
        renewable: true, rareVariant: null, rareChance: 0
    }),
    blueberry: Object.freeze({
        id: 'blueberry', name: 'Blueberry', seedId: 'blueberry', farmId: 3,
        seedCost: 35, growthSeconds: 90, regrowthSeconds: 45,
        yieldPerHarvest: 4, saleValue: 10, waterPerCycle: 1,
        renewable: true, rareVariant: null, rareChance: 0
    })
});
