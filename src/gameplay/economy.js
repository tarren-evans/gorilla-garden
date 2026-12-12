export const ECONOMY_SETTINGS = Object.freeze({
    startingCoins: 25,
    carrotSalePrice: 10,
    goldenCarrotSalePrice: 100,
    singleSeedPrice: 2,
    seedBundleQuantity: 5,
    seedBundlePrice: 8,
    emergencySeeds: 5
});

export function getSeedOffer(quantity) {
    if (quantity === 1) {
        return Object.freeze({
            quantity: 1,
            cost: ECONOMY_SETTINGS.singleSeedPrice
        });
    }

    if (quantity === ECONOMY_SETTINGS.seedBundleQuantity) {
        return Object.freeze({
            quantity,
            cost: ECONOMY_SETTINGS.seedBundlePrice
        });
    }

    return null;
}

export function getCarrotSaleValue(quantity) {
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
        return 0;
    }

    const value = quantity * ECONOMY_SETTINGS.carrotSalePrice;

    return Number.isSafeInteger(value) ? value : 0;
}

export function getProduceSaleValue(
    carrots = 0,
    goldenCarrots = 0
) {
    if (
        !Number.isSafeInteger(carrots) ||
        !Number.isSafeInteger(goldenCarrots) ||
        carrots < 0 ||
        goldenCarrots < 0
    ) {
        return 0;
    }

    const value =
        carrots * ECONOMY_SETTINGS.carrotSalePrice +
        goldenCarrots * ECONOMY_SETTINGS.goldenCarrotSalePrice;

    return Number.isSafeInteger(value) ? value : 0;
}