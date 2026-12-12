import { ECONOMY_SETTINGS } from '../gameplay/economy.js';

export const CROP_DEFINITIONS = Object.freeze({
    carrot: Object.freeze({
        id: 'carrot',
        name: 'Carrot',
        seedId: 'carrot',
        farmId: 1,
        seedCost: ECONOMY_SETTINGS.singleSeedPrice,
        growthSeconds: 20,
        saleValue: ECONOMY_SETTINGS.carrotSalePrice,
        rareVariant: 'goldenCarrot',
        rareChance: 0.05
    }),

    goldenCarrot: Object.freeze({
        id: 'goldenCarrot',
        name: 'Golden Carrot',
        seedId: 'carrot',
        farmId: 1,
        seedCost: ECONOMY_SETTINGS.singleSeedPrice,
        growthSeconds: 60,
        saleValue: ECONOMY_SETTINGS.goldenCarrotSalePrice,
        rareVariant: null,
        rareChance: 0
    }),

    lettuce: Object.freeze({
        id: 'lettuce',
        name: 'Lettuce',
        seedId: 'lettuce',
        farmId: 2,
        seedCost: 4,
        growthSeconds: 30,
        saleValue: 18,
        rareVariant: null,
        rareChance: 0
    }),

    tomato: Object.freeze({
        id: 'tomato',
        name: 'Tomato',
        seedId: 'tomato',
        farmId: 2,
        seedCost: 5,
        growthSeconds: 45,
        saleValue: 25,
        rareVariant: null,
        rareChance: 0
    })
});

export function getCropDefinition(id) {
    return Object.hasOwn(CROP_DEFINITIONS, id)
        ? CROP_DEFINITIONS[id]
        : null;
}

export function getFarmCrops(farmId) {
    return Object.values(CROP_DEFINITIONS)
        .filter(crop =>
            crop.farmId === farmId &&
            crop.id === crop.seedId
        );
}

export function resolvePlantedCrop(seedId, random = Math.random) {
    const crop = getCropDefinition(seedId);

    if (!crop || crop.seedId !== crop.id) {
        return null;
    }

    if (crop.rareVariant && random() < crop.rareChance) {
        return getCropDefinition(crop.rareVariant);
    }

    return crop;
}

export function getCropSeedCost(id, quantity = 1) {
    const crop = getCropDefinition(id);

    if (
        !crop ||
        crop.seedId !== crop.id ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1
    ) return 0;

    const cost =
        id === 'carrot' &&
        quantity === ECONOMY_SETTINGS.seedBundleQuantity
            ? ECONOMY_SETTINGS.seedBundlePrice
            : crop.seedCost * quantity;

    return Number.isSafeInteger(cost) ? cost : 0;
}

export function getCropSaleValue(id, quantity = 1) {
    const crop = getCropDefinition(id);

    if (
        !crop ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1
    ) return 0;

    const value = crop.saleValue * quantity;

    return Number.isSafeInteger(value) ? value : 0;
}