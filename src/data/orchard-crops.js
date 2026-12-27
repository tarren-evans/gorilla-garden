// Candidate orchard balance; active only after Farm 04 integration.
export const ORCHARD_CROP_DEFINITIONS = Object.freeze({
    apple: Object.freeze({
        id: 'apple', name: 'Apple', seedId: 'apple', farmId: 4,
        seedCost: 40, growthSeconds: 120, regrowthSeconds: 60,
        yieldPerHarvest: 4, saleValue: 12, waterPerCycle: 1,
        renewable: true, rareVariant: null, rareChance: 0
    }),
    pear: Object.freeze({
        id: 'pear', name: 'Pear', seedId: 'pear', farmId: 4,
        seedCost: 55, growthSeconds: 150, regrowthSeconds: 75,
        yieldPerHarvest: 5, saleValue: 14, waterPerCycle: 1,
        renewable: true, rareVariant: null, rareChance: 0
    })
});
