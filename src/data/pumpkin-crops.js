// Staged Farm 05 balance; not part of the active crop registry until integration.
export const PUMPKIN_CROP_DEFINITIONS = Object.freeze({
    pumpkin: Object.freeze({
        id:'pumpkin', name:'Pumpkin', seedId:'pumpkin', farmId:5,
        seedCost:45, growthSeconds:120, yieldPerHarvest:2, saleValue:40,
        waterPerCycle:1, renewable:false, rareVariant:null, rareChance:0
    }),
    corn: Object.freeze({
        id:'corn', name:'Corn', seedId:'corn', farmId:5,
        seedCost:35, growthSeconds:90, yieldPerHarvest:3, saleValue:22,
        waterPerCycle:1, renewable:false, rareVariant:null, rareChance:0
    })
});
