import {createPigPreviewCare} from './pig-preview-care.js';
import {PIG_RESIDENTS,PIG_CARE,getPigResident} from '../data/pig-residents.js';
import {createSheepPreviewCare} from './sheep-preview-care.js';
import {SHEEP_RESIDENTS,SHEEP_CARE,getSheepResident} from '../data/sheep-residents.js';
import {createRabbitGameplay,validateRabbitSave} from './rabbit-gameplay.js';
import {RABBIT_CARE,getRabbitResident} from '../data/rabbit-residents.js';
import { DUCK_RESIDENTS, DUCK_CARE, getDuckResident } from '../data/duck-residents.js';
import { createDuckShopServices } from '../ui/duck-shop.js';
import { duckStationTargets } from '../world/duck-interactions.js';
import { chickenWaterTargets } from '../world/chicken-yard.js';
import { CHICKEN_RESIDENTS, CHICKEN_CARE, getChickenResident } from '../data/chicken-residents.js';
import { createAnimalCare, validateAnimalSave } from './animal-care.js';
import { createChickenShopServices } from '../ui/chicken-shop.js';
import { orchardFarmLayout } from '../world/orchard-layout.js';
import { ORCHARD_CROP_DEFINITIONS } from '../data/orchard-crops.js';
import { createRenewableFarm, validateRenewableSave, createCropFarm, validateCropFarmSave } from './renewable-farm.js';
import { pumpkinFarmLayout } from '../world/pumpkin-layout.js';
import { PUMPKIN_CROP_DEFINITIONS } from '../data/pumpkin-crops.js';
import { createPumpkinShopServices } from '../ui/pumpkin-shop.js';
import { createOrchardShopServices } from '../ui/orchard-shop.js';
import { berryFarmLayout } from '../world/berry-layout.js';
import { createBerryEconomy } from './berry-economy.js';
import { createBerryShopServices } from '../ui/berry-shop.js';
import { createBerryGameplay } from './berry-gameplay.js';
import { BERRY_CROP_DEFINITIONS } from '../data/berry-crops.js';
import { getFirstDiscovery, getLegacyCollectionCounts } from '../data/collections.js';
import { itemIconMarkup, getItemIcon } from '../ui/item-icons.js';
import {createCarrotVisualFactory} from '../world/carrot-visuals.js';
import { validCropProgress, normalizeOfflineSeconds } from './crop-persistence.js';
import { plantCrop, waterCrop, advanceCrop, harvestCrop, interactWithCrop } from './crop-engine.js';
import { createFarmingEffects } from './effects.js';
import { getCropDefinition, getCropSeedCost, getCropSaleValue, getFarmCrops } from '../data/crops.js';
import { createVegetableServices } from '../ui/vegetable-shop.js';
import {
    ECONOMY_SETTINGS,
    getSeedOffer,
    getProduceSaleValue
} from './economy.js';
import { evaluateExpansion } from '../data/progression.js';
import { createFarmShopUI } from '../ui/farm-shop.js';

export const FARMING_SETTINGS = Object.freeze({
    startingSeeds: 5,
    seedRefill: 5,
    seedCapacity: 99,
    waterCapacity: 5,
    growthSeconds: getCropDefinition('carrot').growthSeconds,
    goldenGrowthSeconds: getCropDefinition('goldenCarrot').growthSeconds,
    goldenChance: getCropDefinition('carrot').rareChance,
    plotRange: 2.65,
    stationRange: 2.25
});

export function getCropGrowthSeconds(rarity) {
    return rarity === 'golden'
        ? FARMING_SETTINGS.goldenGrowthSeconds
        : FARMING_SETTINGS.growthSeconds;
}

export function rollCarrotRarity(random = Math.random) {
    const roll = random();

    return Number.isFinite(roll) &&
        roll >= 0 &&
        roll < FARMING_SETTINGS.goldenChance
        ? 'golden'
        : 'regular';
}

export const VEGETABLE_PLOTS = Object.freeze(Object.fromEntries(Array.from({length:6},(_,i)=>['farm-2-plot-'+(i+1),i<3?'tomato':'lettuce'])));
export function validateVegetableSave(data, unlocked = true) {
    if (data === undefined) return true;
    if (!data || !data.inventory || !Array.isArray(data.plots) || data.plots.length !== 6) return false;
    for (const crop of getFarmCrops(2).map(c => c.id)) {
        const v=data.inventory[crop];
        if (!v || !['seeds','produce','harvested','sold'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0) || v.seeds>FARMING_SETTINGS.seedCapacity || v.produce+v.sold!==v.harvested) return false;
        if (!unlocked && Object.values(v).some(n=>n!==0)) return false;
    }
    const seen=new Set();
    for(const p of data.plots){
        if(!p || !Object.hasOwn(VEGETABLE_PLOTS,p.id) || seen.has(p.id) || p.crop!==VEGETABLE_PLOTS[p.id] || !Number.isFinite(p.elapsed) || p.elapsed<0) return false;
        seen.add(p.id); const d=getCropDefinition(p.crop).growthSeconds;
        if(!unlocked && p.stage!=='empty') return false;
        if (!validCropProgress(p, d)) return false;
    }
    return true;
}
export function validateBerrySave(data, unlocked = true) {
    if (data === undefined) return true;
    if (!data || !data.inventory || !Array.isArray(data.plots) || data.plots.length !== 8) return false;
    for (const id of Object.keys(BERRY_CROP_DEFINITIONS)) {
        const v=data.inventory[id];
        if (!v || !['seeds','produce','harvested','sold'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0) || v.seeds>FARMING_SETTINGS.seedCapacity || v.produce+v.sold!==v.harvested || (!unlocked && Object.values(v).some(n=>n!==0))) return false;
    }
    const specs=new Map(berryFarmLayout().plots.map(p=>[p.id,p.cropType])), seen=new Set();
    for (const p of data.plots) {
        if (!p || !specs.has(p.id) || seen.has(p.id) || p.cropType!==specs.get(p.id) || typeof p.established!=='boolean') return false;
        seen.add(p.id);
        const c=BERRY_CROP_DEFINITIONS[p.cropType];
        if (p.stage==='empty' ? p.cropId!==null || p.established : p.cropId!==c.id || !unlocked) return false;
        if (!validCropProgress(p,p.established?c.regrowthSeconds:c.growthSeconds)) return false;
    }
    return true;
}
export function validateOrchardSave(data,unlocked=false) {
    return validateRenewableSave(data,{crops:ORCHARD_CROP_DEFINITIONS,plots:orchardFarmLayout().plots,unlocked,seedCapacity:FARMING_SETTINGS.seedCapacity});
}

export function validatePumpkinSave(data,unlocked=false){
    return validateCropFarmSave(data,{crops:PUMPKIN_CROP_DEFINITIONS,plots:pumpkinFarmLayout().plots,unlocked,seedCapacity:FARMING_SETTINGS.seedCapacity});
}

export function validateChickenSave(data,unlocked=false){
    return validateAnimalSave(data,{residents:CHICKEN_RESIDENTS,settings:CHICKEN_CARE,unlocked});
}

// Shared validator used by the actual Adventure store and the regression suite.
export function validateDuckSave(data,unlocked=false){
    return validateAnimalSave(data,{residents:DUCK_RESIDENTS,settings:DUCK_CARE,unlocked});
}

export function validateSheepSave(data,unlocked=false){
    return validateAnimalSave(data,{residents:SHEEP_RESIDENTS,settings:SHEEP_CARE,unlocked});
}
export function validatePigSave(data,unlocked=false){
    return validateAnimalSave(data,{residents:PIG_RESIDENTS,settings:PIG_CARE,unlocked});
}
export function validateAdventureFarming(data,plotIds,missionTarget=3,testExpansion=false){
    const owned=data?.unlockedFarms,farming=data?.farming;
    if(!Array.isArray(owned)||!farming||!owned.length||!owned.every((id,i)=>id===i+1))return false;
    return (testExpansion ? owned.length===2 : owned.length<=10) &&
        validatePigSave(farming.pig,owned.includes(10)) &&
        validateSheepSave(farming.sheep,owned.includes(9)) &&
        validateRabbitSave(farming.rabbit,owned.includes(8)) &&
        validateDuckSave(farming.duck,owned.includes(7)) &&
        validateChickenSave(farming.chicken,owned.includes(6)) &&
        validatePumpkinSave(farming.pumpkin,owned.includes(5)) &&
        validateOrchardSave(farming.orchard,owned.includes(4)) &&
        validateBerrySave(farming.berries,owned.includes(3)) &&
        validateVegetableSave(farming.vegetables,owned.includes(2)) &&
        validateFarmingSave(farming,plotIds,missionTarget);
}

export function validateFarmingSave(
    data,
    plotIds,
    missionTarget = 3
) {
    if (
        !data ||
        !data.inventory ||
        !Array.isArray(data.plots) ||
        data.plots.length !== plotIds.length
    ) {
        return false;
    }

    const inventory = data.inventory;
    if(data.rabbit!==undefined && (!validateRabbitSave(data.rabbit,true)||data.rabbit.harvested>inventory.harvested-inventory.goldenHarvested||!Number.isSafeInteger(data.rabbit.sold*RABBIT_CARE.compostSaleValue)||data.rabbit.sold*RABBIT_CARE.compostSaleValue>inventory.totalEarned))return false;
    for(const [record,settings,validate] of [[data.sheep,SHEEP_CARE,validateSheepSave],[data.pig,PIG_CARE,validatePigSave]]){
        if(record!==undefined&&(!validate(record,true)||!Number.isSafeInteger(record.inventory.sold*settings.eggSaleValue)||record.inventory.sold*settings.eggSaleValue>inventory.totalEarned))return false;
    }
    const fed=data.rabbit?.fed??0;

    const counters = [
        'seeds', 'water', 'carrots', 'goldenCarrots',
        'goldenHarvested', 'goldenSold', 'harvested',
        'deposited', 'coins', 'sold',
        'totalEarned', 'totalSpent'
    ];

    for (const key of counters) {
        if (
            !Number.isSafeInteger(inventory[key]) ||
            inventory[key] < 0
        ) {
            return false;
        }
    }

    if (
        inventory.seeds > FARMING_SETTINGS.seedCapacity ||
        inventory.water > FARMING_SETTINGS.waterCapacity ||
        inventory.missionTarget !== missionTarget ||
        inventory.goldenHarvested > inventory.harvested ||
        inventory.goldenSold > inventory.sold ||
        inventory.goldenCarrots + inventory.goldenSold !==
            inventory.goldenHarvested ||
        inventory.carrots +
            inventory.goldenCarrots +
            inventory.sold +
            inventory.deposited + fed !== inventory.harvested ||
        ECONOMY_SETTINGS.startingCoins +
            inventory.totalEarned -
            inventory.totalSpent !== inventory.coins
    ) {
        return false;
    }

    const expectedIds = new Set(plotIds);
    const seen = new Set();

    for (const plot of data.plots) {
        if (
            !plot ||
            !expectedIds.has(plot.id) ||
            seen.has(plot.id) ||
            !Number.isFinite(plot.elapsed) ||
            plot.elapsed < 0
        ) {
            return false;
        }

        seen.add(plot.id);

        if (plot.stage === 'empty') {
            if (plot.rarity !== null || plot.elapsed !== 0) {
                return false;
            }

            continue;
        }

        if (!['regular', 'golden'].includes(plot.rarity)) {
            return false;
        }

        const duration = getCropGrowthSeconds(plot.rarity);

        if (!validCropProgress(plot, duration)) return false;
    }

    return seen.size === expectedIds.size;
}

export function createFarmingState(
    plotIds,
    missionTarget = 3,
    random = Math.random,
    vegetablePlots = {},
    developer = false,
    isBerryUnlocked = () => false,
    isOrchardUnlocked = () => false,
    isPumpkinUnlocked = () => false,
    isChickenUnlocked = () => false,
    isDuckUnlocked = () => false,
    isRabbitUnlocked = () => false,
    isSheepUnlocked = () => false,
    isPigUnlocked = () => false
) {
    const plots = new Map();

    for (const id of plotIds) {
        if (plots.has(id)) {
            throw new Error(`Duplicate plot: ${id}`);
        }

        plots.set(id, {
            stage: 'empty',
            elapsed: 0,
            rarity: null
        });
    }

    let seeds = FARMING_SETTINGS.startingSeeds;
    let water = FARMING_SETTINGS.waterCapacity;
    let carrots = 0;
    let goldenCarrots = 0;
    let goldenHarvested = 0;
    let goldenSold = 0;
    let harvested = 0;
    let deposited = 0;
    let coins = ECONOMY_SETTINGS.startingCoins;
    let sold = 0;
    let totalEarned = 0;
    let totalSpent = 0;
    // Optional vegetable plots are isolated from legacy carrot counters.
    const vegetables = Object.create(null);
    const vegetableBeds = new Map();
    for (const crop of getFarmCrops(2).map(c => c.id)) {
        vegetables[crop] = { seeds: 0, produce: 0, harvested: 0, sold: 0 };
    }
    for (const [id, crop] of Object.entries(vegetablePlots)) {
        if (plots.has(id) || !Object.hasOwn(vegetables, crop)) {
            throw new Error(`Invalid vegetable plot: ${id}`);
        }
        vegetableBeds.set(id, { crop, stage: 'empty', elapsed: 0 });
    }
    // Developer-only live preview until berry transactions and save integration land.
    const berryResources = { berries: Object.fromEntries(Object.keys(BERRY_CROP_DEFINITIONS).map(id => [id,{seeds:0,produce:0,harvested:0,sold:0}])), get water() { return water; }, set water(value) { water = value; } };
    let berryAccess = false;
    Object.defineProperties(berryResources, {
        coins:{get:()=>coins,set:v=>{coins=v;}}, totalSpent:{get:()=>totalSpent,set:v=>{totalSpent=v;}}, totalEarned:{get:()=>totalEarned,set:v=>{totalEarned=v;}}
    });
    const berryEconomy = createBerryEconomy(berryResources,()=>isBerryUnlocked() || (developer && berryAccess),FARMING_SETTINGS.seedCapacity);
    const berryCounts = () => Object.fromEntries(Object.keys(BERRY_CROP_DEFINITIONS).map(id=>[`crop:${id}`,berryResources.berries[id].harvested]));
    const berryGameplay = createBerryGameplay(berryResources, () => isBerryUnlocked() || (developer && berryAccess));
    function enableBerryPreview() { if (developer) berryAccess = true; }
    function berryStock(id) { return {...berryResources.berries[id]}; }
    // Fruit uses the same adventure ledger and an ownership-gated save adapter.
    const orchardInventory = Object.fromEntries(Object.keys(ORCHARD_CROP_DEFINITIONS).map(id => [id,{seeds:0,produce:0,harvested:0,sold:0}]));
    const orchardActive = () => isOrchardUnlocked() === true;
    const orchardGameplay = createRenewableFarm({crops:ORCHARD_CROP_DEFINITIONS,
        plots:orchardFarmLayout().plots,inventory:orchardInventory,resources:berryResources,
        isUnlocked:orchardActive,seedCapacity:FARMING_SETTINGS.seedCapacity});
    const orchardStock = id => Object.hasOwn(orchardInventory,id) ? {...orchardInventory[id]} : null;
    const orchardCounts = () => Object.fromEntries(Object.entries(orchardInventory).map(([id,v])=>[`crop:${id}`,v.harvested]));
    // Annual Farm 05 crops share the Adventure resource ledger and ownership gate.
    const pumpkinInventory=Object.fromEntries(Object.keys(PUMPKIN_CROP_DEFINITIONS).map(id=>[id,{seeds:0,produce:0,harvested:0,sold:0}]));
    const pumpkinActive=()=>isPumpkinUnlocked()===true;
    const pumpkinGameplay=createCropFarm({crops:PUMPKIN_CROP_DEFINITIONS,plots:pumpkinFarmLayout().plots,inventory:pumpkinInventory,resources:berryResources,isUnlocked:pumpkinActive,seedCapacity:FARMING_SETTINGS.seedCapacity});
    const pumpkinStock=id=>Object.hasOwn(pumpkinInventory,id)?{...pumpkinInventory[id]}:null;
    const pumpkinCounts=()=>Object.fromEntries(Object.entries(pumpkinInventory).map(([id,v])=>['crop:'+id,v.harvested]));
    // Farm 06 uses the same ownership gate and resource ledger as the other farms.
    const chickenActive=()=>isChickenUnlocked()===true;
    const chickenInventory={feed:0,produce:0,collected:0,sold:0};
    const chickenGameplay=createAnimalCare({residents:CHICKEN_RESIDENTS,settings:CHICKEN_CARE,
        inventory:chickenInventory,resources:berryResources,isUnlocked:chickenActive});
    const chickenStock=()=>({...chickenInventory});
    const chickenCounts=()=>({'animal:egg':chickenInventory.collected});
    const duckActive=()=>isDuckUnlocked()===true;
    const duckInventory={feed:0,produce:0,collected:0,sold:0};
    const duckGameplay=createAnimalCare({residents:DUCK_RESIDENTS,settings:DUCK_CARE,inventory:duckInventory,resources:berryResources,isUnlocked:duckActive});
    const duckStock=()=>({...duckInventory});
    const duckCounts=()=>({'animal:duckEgg':duckInventory.collected});
    const rabbitActive=()=>isRabbitUnlocked()===true;
    const rabbitResources={
        get seeds(){return seeds;},set seeds(v){seeds=v;},
        get water(){return water;},set water(v){water=v;},
        get carrots(){return carrots;},set carrots(v){carrots=v;},
        get harvested(){return harvested;},set harvested(v){harvested=v;},
        get coins(){return coins;},set coins(v){coins=v;},
        get totalEarned(){return totalEarned;},set totalEarned(v){totalEarned=v;}
    };
    const rabbitGameplay=createRabbitGameplay({resources:rabbitResources,isUnlocked:rabbitActive});
    const rabbitCounts=()=>({'animal:rabbitCompost':rabbitGameplay.stock().completed});
    const sheepGameplay=createSheepPreviewCare({resources:berryResources,isUnlocked:()=>isSheepUnlocked()===true});
    const sheepStock=()=>sheepGameplay.stock();
    const sheepCounts=()=>({'animal:wool':sheepStock().collected});
    const pigGameplay=createPigPreviewCare({resources:berryResources,isUnlocked:()=>isPigUnlocked()===true});
    const pigStock=()=>pigGameplay.stock();
    const pigCounts=()=>({'animal:pigCompost':pigStock().collected});
    function vegetableSnapshot() {
        return {
            inventory: Object.fromEntries(Object.entries(vegetables).map(([id, v]) => [id, { ...v }])),
            plots: [...vegetableBeds].map(([id, v]) => ({ id, ...v }))
        };
    }
    // Shared transaction guards; legacy save counters remain adapters.
    function purchaseSeeds(crop, quantity, held, apply) {
        const cost = getCropSeedCost(crop, quantity);
        if (!cost || coins < cost || held + quantity > FARMING_SETTINGS.seedCapacity || !Number.isSafeInteger(totalSpent + cost)) return false;
        apply(); coins -= cost; totalSpent += cost;
        return true;
    }
    function creditSale(value, apply) {
        if (!Number.isSafeInteger(value) || value <= 0 || !Number.isSafeInteger(coins + value) || !Number.isSafeInteger(totalEarned + value)) return 0;
        apply(); coins += value; totalEarned += value;
        return value;
    }
    function buyVegetableSeeds(crop, quantity = 1) {
        const v = vegetables[crop];
        return !!v && purchaseSeeds(crop, quantity, v.seeds, () => { v.seeds += quantity; });
    }
    function sellVegetables(crop, quantity = 1) {
        const v = vegetables[crop];
        const value = getCropSaleValue(crop, quantity);
        if (!v || !value || quantity > v.produce || !Number.isSafeInteger(v.sold + quantity)) return 0;
        return creditSale(value, () => { v.produce -= quantity; v.sold += quantity; });
    }
    function plantVegetable(id) {
        const bed = vegetableBeds.get(id);
        if (!plantCrop(bed, bed ? vegetables[bed.crop].seeds : 0)) return false;
        vegetables[bed.crop].seeds--;
        return true;
    }
    function waterVegetable(id) {
        if (!waterCrop(vegetableBeds.get(id), water)) return false;
        water--;
        return true;
    }
    function harvestVegetable(id) {
        return harvestCrop(vegetableBeds.get(id), bed => {
            const v = vegetables[bed.crop];
            if (!Number.isSafeInteger(v.harvested + 1)) return false;
            v.harvested++; v.produce++;
            return true;
        });
    }

    function developerTick(options) {
        if (!developer) return false;
        if (options.credits && coins < 100000) {
            totalEarned += 100000 - coins;
            coins = 100000;
        }
        if (options.seeds) {
            seeds = FARMING_SETTINGS.seedCapacity;
            if (options.vegetables) for (const v of Object.values(vegetables)) v.seeds = FARMING_SETTINGS.seedCapacity;
        }
        if (options.seeds && berryAccess) for (const stock of Object.values(berryResources.berries)) stock.seeds = FARMING_SETTINGS.seedCapacity;
        if (options.seeds && orchardActive()) for (const stock of Object.values(orchardInventory)) stock.seeds = FARMING_SETTINGS.seedCapacity;
        if (options.seeds && pumpkinActive()) for(const stock of Object.values(pumpkinInventory)) stock.seeds=FARMING_SETTINGS.seedCapacity;
        if (options.water) refillWater();
        if (options.growth) update(86400);
        return true;
    }

    function snapshot() {
        return {
            seeds,
            water,
            carrots,
            goldenCarrots,
            goldenHarvested,
            goldenSold,
            harvested,
            deposited,
            coins,
            sold,
            totalEarned,
            totalSpent,
            missionTarget,
            missionComplete: harvested >= missionTarget
        };
    }

    function getPlot(id) {
        const plot = plots.get(id);
        return plot ? { ...plot } : null;
    }

    function exportSave({orchardUnlocked=orchardActive(),pumpkinUnlocked=pumpkinActive(),chickenUnlocked=chickenActive(),duckUnlocked=duckActive(),rabbitUnlocked=rabbitActive(),sheepUnlocked=isSheepUnlocked()===true,pigUnlocked=isPigUnlocked()===true}={}) {

        return {
            inventory: snapshot(),
            ...(pigUnlocked?{pig:pigGameplay.snapshot()}:{}),
            ...(sheepUnlocked?{sheep:sheepGameplay.snapshot()}:{}),
            ...(rabbitUnlocked?{rabbit:rabbitGameplay.snapshot()}:{}),
            ...(duckUnlocked?{duck:duckGameplay.snapshot()}:{}),
            ...(chickenUnlocked?{chicken:chickenGameplay.snapshot()}:{}),
            ...(pumpkinUnlocked?{pumpkin:{inventory:Object.fromEntries(Object.entries(pumpkinInventory).map(([id,v])=>[id,{...v}])),plots:pumpkinGameplay.snapshot()}}:{}),
            ...(orchardUnlocked ? {orchard:{inventory:Object.fromEntries(Object.entries(orchardInventory).map(([id,v])=>[id,{...v}])),plots:orchardGameplay.snapshot()}} : {}),
            ...(isBerryUnlocked() ? {berries:{inventory:Object.fromEntries(Object.entries(berryResources.berries).map(([id,v])=>[id,{...v}])),plots:berryGameplay.snapshot()}} : {}),
            ...(vegetableBeds.size ? { vegetables: vegetableSnapshot() } : {}),
            plots: [...plots].map(([id, plot]) => ({
                id,
                ...plot
            }))
        };
    }

    function restoreSave(data, offlineSeconds = 0) {
        if(!validatePigSave(data?.pig,isPigUnlocked()===true))return false;
        if(!validateSheepSave(data?.sheep,isSheepUnlocked()===true))return false;
        if(!validateRabbitSave(data?.rabbit,rabbitActive()))return false;
        if(!validateDuckSave(data?.duck,duckActive()))return false;
        if(!validateChickenSave(data?.chicken,chickenActive()))return false;
        if(!validatePumpkinSave(data?.pumpkin,pumpkinActive()))return false;
        if (!validateOrchardSave(data?.orchard,orchardActive())) return false;
        if (!validateBerrySave(data?.berries,isBerryUnlocked())) return false;
        if (!validateVegetableSave(data?.vegetables) || (data?.vegetables && !vegetableBeds.size)) return false;
        if (
            !validateFarmingSave(
                data,
                [...plots.keys()],
                missionTarget
            )
        ) {
            return false;
        }

        const inventory = data.inventory;

        seeds = inventory.seeds;
        water = inventory.water;
        carrots = inventory.carrots;
        goldenCarrots = inventory.goldenCarrots;
        goldenHarvested = inventory.goldenHarvested;
        goldenSold = inventory.goldenSold;
        harvested = inventory.harvested;
        deposited = inventory.deposited;
        coins = inventory.coins;
        sold = inventory.sold;
        totalEarned = inventory.totalEarned;
        totalSpent = inventory.totalSpent;

        for (const plot of data.plots) {
            plots.set(plot.id, {
                stage: plot.stage,
                elapsed: plot.elapsed,
                rarity: plot.rarity
            });
        }

        if (vegetableBeds.size) {
            for (const crop of getFarmCrops(2).map(c => c.id)) Object.assign(vegetables[crop], data.vegetables?.inventory[crop] ?? {seeds:0,produce:0,harvested:0,sold:0});
            for (const [id,bed] of vegetableBeds) Object.assign(bed,data.vegetables?.plots.find(p=>p.id===id) ?? {stage:'empty',elapsed:0});
        }
        for (const id of Object.keys(berryResources.berries)) Object.assign(berryResources.berries[id],data.berries?.inventory[id] ?? {seeds:0,produce:0,harvested:0,sold:0});
        berryGameplay.restore(data.berries?.plots ?? berryFarmLayout().plots.map(p=>({id:p.id,cropId:null,stage:"empty",elapsed:0,established:false})));
        if (!orchardGameplay.restore(data.orchard)) return false;
        if (!pumpkinGameplay.restore(data.pumpkin)) return false;
        if (!chickenGameplay.restore(data.chicken)) return false;
        if (!duckGameplay.restore(data.duck)) return false;
        if (!rabbitGameplay.restore(data.rabbit)) return false;
        if (!sheepGameplay.restore(data.sheep)) return false;
        if (!pigGameplay.restore(data.pig)) return false;
        update(normalizeOfflineSeconds(offlineSeconds));

        return true;
    }

    function collectSeeds() {
        if (seeds !== 0) return 0;

        seeds = Math.min(
            FARMING_SETTINGS.seedCapacity,
            ECONOMY_SETTINGS.emergencySeeds
        );

        return seeds;
    }

    function buySeeds(quantity) {
        if (!getSeedOffer(quantity)) return false;
        return purchaseSeeds('carrot', quantity, seeds, () => { seeds += quantity; });
    }

    function spendExpansion(cost) {
        if (!Number.isSafeInteger(cost) || cost <= 0 || coins < cost || !Number.isSafeInteger(totalSpent + cost)) return false;
        coins -= cost; totalSpent += cost; return true;
    }

    function sellCarrots(quantity) {
        if (!getCropSaleValue('carrot', quantity)) return 0;
        return sellProduce(quantity, 0);
    }

    function sellProduce(regularQuantity, goldenQuantity) {
        if (![regularQuantity, goldenQuantity].every(q => Number.isSafeInteger(q) && q >= 0)) return 0;
        const regularValue = regularQuantity ? getCropSaleValue('carrot', regularQuantity) : 0;
        const goldenValue = goldenQuantity ? getCropSaleValue('goldenCarrot', goldenQuantity) : 0;
        if ((regularQuantity && !regularValue) || (goldenQuantity && !goldenValue) || regularQuantity > carrots || goldenQuantity > goldenCarrots || !Number.isSafeInteger(sold + regularQuantity + goldenQuantity) || !Number.isSafeInteger(goldenSold + goldenQuantity)) return 0;
        return creditSale(regularValue + goldenValue, () => {
            carrots -= regularQuantity; goldenCarrots -= goldenQuantity;
            sold += regularQuantity + goldenQuantity; goldenSold += goldenQuantity;
        });
    }

    function sellGoldenCarrots(quantity) {
        return sellProduce(0, quantity);
    }

    function sellAllCarrots() {
        return sellProduce(carrots, goldenCarrots);
    }

    function refillWater() {
        const added = FARMING_SETTINGS.waterCapacity - water;
        water = FARMING_SETTINGS.waterCapacity;
        return added;
    }

    function plant(id) {
        if (!plantCrop(plots.get(id), seeds, plot => { plot.rarity = rollCarrotRarity(random); })) return false;
        seeds--;
        return true;
    }

    function waterPlot(id) {
        if (!waterCrop(plots.get(id), water)) return false;
        water--;
        return true;
    }

    function update(delta) {
        if (!Number.isFinite(delta) || delta <= 0) return;
        berryGameplay.advance(delta);
        orchardGameplay.advance(delta);
        pumpkinGameplay.advance(delta);
        chickenGameplay.advance(delta);
        duckGameplay.advance(delta);
        rabbitGameplay.advance(delta);
        sheepGameplay.advance(delta);
        pigGameplay.advance(delta);
        for (const bed of vegetableBeds.values()) advanceCrop(bed, getCropDefinition(bed.crop).growthSeconds, delta);
        for (const plot of plots.values()) advanceCrop(plot, getCropGrowthSeconds(plot.rarity), delta);
    }

    function harvest(id) {
        return harvestCrop(plots.get(id), plot => {
            if (plot.rarity === 'golden') {
                goldenCarrots++;
                goldenHarvested++;
            } else {
                carrots++;
            }
            harvested++;
            return true;
        }, plot => { plot.rarity = null; });
    }

    function depositCarrots() {
        const amount = carrots;

        deposited += amount;
        carrots = 0;

        return amount;
    }

    return Object.freeze({
        snapshot,
        getPlot,
        exportSave,
        restoreSave,
        collectSeeds,
        buySeeds,
        spendExpansion,
        sellCarrots,
        sellGoldenCarrots,
        sellAllCarrots,
        refillWater,
        plant,
        waterPlot,
        update,
        harvest,
        depositCarrots,
        developerTick,
        berryGameplay, enableBerryPreview, berryStock, berryEconomy, berryCounts,
        orchardGameplay, orchardStock, orchardCounts,
        pumpkinGameplay, pumpkinStock, pumpkinCounts,
        chickenGameplay, chickenStock, chickenCounts,
        duckGameplay, duckStock, duckCounts, rabbitGameplay, rabbitCounts, sheepGameplay, sheepStock, sheepCounts, pigGameplay, pigStock, pigCounts,
        vegetableSnapshot,
        buyVegetableSeeds,
        sellVegetables,
        plantVegetable,
        waterVegetable,
        harvestVegetable
    });
}

export function findInteraction(targets, x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) {
        return null;
    }

    let nearest = null;
    let bestDistance = Infinity;

    for (const target of targets) {
        const distance = Math.hypot(
            x - target.x,
            z - target.z
        );

        if (
            distance <= target.range &&
            distance < bestDistance
        ) {
            nearest = target;
            bestDistance = distance;
        }
    }

    return nearest;
}

export function createFarmingSystem({
    app,
    world,
    isPlaying,
    onShopChange = () => {},
    onProgressChange = () => {},
    onDiscovery = () => {},
    onHarvest = () => {},
    onExpansionPurchase = () => false,
    savedFarming = null,
    offlineSeconds = 0,
    testVegetables = false,
    developer = false
}) {
    const farm = world.firstFarm;
    const plots = farm.garden.plots;
    const player = world.player;
    const effects = createFarmingEffects(farm.garden.group);

    let vegetableFarm = null;
    let vegetableServices = null;
    const state = createFarmingState(
        plots.map(plot => plot.id),
        farm.level.mission.target,
        Math.random,
        VEGETABLE_PLOTS,
        developer,
        () => world.getFarmStatus(3).unlocked,
        () => !!world.getLoadedFarm(4) && world.getFarmStatus(4).unlocked,
        () => !!world.getLoadedFarm(5) && world.getFarmStatus(5).unlocked,
        () => !!world.getLoadedFarm(6) && world.getFarmStatus(6).unlocked,
        () => !!world.getLoadedFarm(7) && world.getFarmStatus(7).unlocked,
        () => !!world.getLoadedFarm(8) && world.getFarmStatus(8).unlocked,
        () => !!world.getLoadedFarm(9) && world.getFarmStatus(9).unlocked,
        () => !!world.getLoadedFarm(10) && world.getFarmStatus(10).unlocked
    );


    if (savedFarming) {
        if (!state.restoreSave(savedFarming, offlineSeconds)) {
            throw new Error('Validated farming restore failed.');
        }
    }

    const targets = [
        ...plots.map(plot => ({
            type: 'plot',
            id: plot.id,
            x: plot.x + farm.tile.x,
            z: plot.z + farm.tile.z,
            range: FARMING_SETTINGS.plotRange
        })),
        ...farm.props.stations.map(station => ({
            type: station.id,
            id: station.id,
            x: station.x + farm.tile.x,
            z: station.z + farm.tile.z,
            range: FARMING_SETTINGS.stationRange
        })),
        {
            type: 'shop',
            id: 'farm-shop',
            x: farm.shop.interaction.x + farm.tile.x,
            z: farm.shop.interaction.z + farm.tile.z,
            range: farm.shop.interaction.radius
        }
    ];

    function attachVegetableFarm() {
        if (vegetableFarm || !world.getLoadedFarm(2)) return;
        vegetableFarm = world.getLoadedFarm(2);
        vegetableServices = createVegetableServices({state,farm:vegetableFarm,isEnabled:()=>isPlaying()});
        targets.push(...vegetableFarm.garden.plots.map(plot => ({
            type: 'vegetable-plot', id: plot.id,
            x: plot.x + vegetableFarm.tile.x, z: plot.z + vegetableFarm.tile.z,
            range: FARMING_SETTINGS.plotRange
        })), ...vegetableServices.stations);
    }
    attachVegetableFarm();
    let berryFarm = null;
    const berryServices = createBerryShopServices(state.berryEconomy,()=>!!berryFarm && world.getFarmStatus(3).unlocked);
    function attachBerryFarm() {
        if (berryFarm || !world.getLoadedFarm(3)) return;
        berryFarm = world.getLoadedFarm(3);
        state.enableBerryPreview();
        targets.push(...berryFarm.garden.plots.map(plot => ({type:'berry-plot',id:plot.id,x:plot.x+berryFarm.tile.x,z:plot.z+berryFarm.tile.z,range:FARMING_SETTINGS.plotRange})),
            {type:'berry-shop',id:'berry-shop',x:berryFarm.tile.x,z:berryFarm.tile.z-6.1,range:FARMING_SETTINGS.stationRange},
            {type:'berry-water',id:'berry-water',x:berryFarm.tile.x-9,z:berryFarm.tile.z-4,range:FARMING_SETTINGS.stationRange});
    }
    attachBerryFarm();
    let orchardFarm = null;
    const orchardServices = createOrchardShopServices(state.orchardGameplay,()=>!!orchardFarm && world.getFarmStatus(4).unlocked);
    function attachOrchardFarm() {
        if (orchardFarm || !world.getLoadedFarm(4)) return;
        orchardFarm = world.getLoadedFarm(4);
        const {tile,level} = orchardFarm;
        targets.push(...orchardFarm.garden.plots.map(plot => ({type:'orchard-plot',id:plot.id,x:plot.x+tile.x,z:plot.z+tile.z,range:FARMING_SETTINGS.plotRange})),
            {type:'orchard-shop',id:'orchard-shop',x:tile.x+level.stations.shop.x,z:tile.z+level.stations.shop.z,range:FARMING_SETTINGS.stationRange},
            {type:'orchard-water',id:'orchard-water',x:tile.x+level.stations.water.x,z:tile.z+level.stations.water.z+2,range:FARMING_SETTINGS.stationRange});
    }
    attachOrchardFarm();
    let pumpkinFarm=null;
    const pumpkinServices=createPumpkinShopServices(state.pumpkinGameplay,()=>!!pumpkinFarm && world.getFarmStatus(5).unlocked);
    function attachPumpkinFarm(){
        if(pumpkinFarm || !world.getLoadedFarm(5))return;
        pumpkinFarm=world.getLoadedFarm(5);
        const {tile,level}=pumpkinFarm;
        targets.push(...pumpkinFarm.garden.plots.map(plot=>({type:'pumpkin-plot',id:plot.id,x:plot.x+tile.x,z:plot.z+tile.z,range:FARMING_SETTINGS.plotRange})),
            {type:'pumpkin-shop',id:'pumpkin-shop',x:tile.x+level.stations.shop.x,z:tile.z+level.stations.shop.z,range:FARMING_SETTINGS.stationRange},
            {type:'pumpkin-water',id:'pumpkin-water',x:tile.x+level.stations.water.x,z:tile.z+level.stations.water.z+2,range:FARMING_SETTINGS.stationRange});
    }
    attachPumpkinFarm();
    let chickenFarm=null;
    const chickenActive=()=>!!chickenFarm&&world.getFarmStatus(6).unlocked===true;
    const chickenServices=createChickenShopServices(state.chickenGameplay,()=>chickenFarm,chickenActive);
    function attachChickenFarm(){
        if(chickenFarm||!world.getLoadedFarm(6)||!world.getFarmStatus(6).unlocked)return;
        chickenFarm=world.getLoadedFarm(6);
        const {tile,layout}=chickenFarm;
        for(const [id,p] of Object.entries(layout.approaches)){
            if(id==='water')continue;
            targets.push({type:'chicken-'+id,id:'chicken-'+id,x:tile.x+p.x,z:tile.z+p.z,range:FARMING_SETTINGS.stationRange});
        }
        targets.push(...chickenWaterTargets(layout,FARMING_SETTINGS.stationRange));
    }
    attachChickenFarm();
    function chickenTarget(stage){return state.chickenGameplay.getResidents().find(r=>r.stage===stage)??null;}
    let duckFarm=null;
    const duckActive=()=>!!duckFarm && world.getFarmStatus(7).unlocked===true;
    const duckServices=createDuckShopServices(state.duckGameplay,()=>duckFarm,duckActive);
    function attachDuckFarm(){
        if(duckFarm||!world.getLoadedFarm(7)||!world.getFarmStatus(7).unlocked)return;
        duckFarm=world.getLoadedFarm(7);
        targets.push(...duckStationTargets(duckFarm.layout,FARMING_SETTINGS.stationRange));
    }
    attachDuckFarm();
    function duckTarget(stage){return state.duckGameplay.getResidents().find(r=>r.stage===stage)??null;}
    let rabbitFarm=null;
    const rabbitActive=()=>!!rabbitFarm&&world.getFarmStatus(8).unlocked===true;
    function attachRabbitFarm(){
        if(rabbitFarm||!world.getLoadedFarm(8)||!world.getFarmStatus(8).unlocked)return;
        rabbitFarm=world.getLoadedFarm(8);
        const {tile,layout}=rabbitFarm;
        const add=(type,id,p,range=FARMING_SETTINGS.stationRange)=>targets.push({type,id,x:tile.x+p.x,z:tile.z+p.z,range});
        for(const id of ['shop','hutch','feeder'])add('rabbit-'+id,'rabbit-'+id,layout.approaches[id]);
        const w=layout.structures.find(s=>s.id==='rabbit-water');
        for(const [x,z] of [[0,-1.6],[0,1.6],[-1.6,0],[1.6,0]])add('rabbit-water','rabbit-water',{x:w.x+x,z:w.z+z});
        for(const b of layout.beds)add('rabbit-plot',b.id,b,FARMING_SETTINGS.plotRange);
    }
    attachRabbitFarm();
    const rabbitTarget=stage=>state.rabbitGameplay.getResidents().find(r=>r.stage===stage)??null;
    const rabbitResident=id=>state.rabbitGameplay.getResidents().find(r=>r.id===id)??null;
    const rabbitNearby=()=>rabbitActive()&&Math.hypot(player.position.x-rabbitFarm.tile.x-rabbitFarm.layout.approaches.shop.x,player.position.z-rabbitFarm.tile.z-rabbitFarm.layout.approaches.shop.z)<=FARMING_SETTINGS.stationRange;
    function rabbitTransact(action,q){
        if(!rabbitNearby())return 0;
        if(action==='buySeeds')return state.buySeeds(q);
        if(action==='freeSeeds'&&q===1)return state.collectSeeds();
        if(action==='sellCompost')return state.rabbitGameplay.sell(q);
        return 0;
    }
    let sheepFarm=null;
    const sheepActive=()=>!!sheepFarm&&world.getFarmStatus(9).unlocked===true;
    function attachSheepFarm(){
        if(sheepFarm||!world.getLoadedFarm(9)||!world.getFarmStatus(9).unlocked)return;
        sheepFarm=world.getLoadedFarm(9);
        const {tile,layout}=sheepFarm;
        const add=(type,p)=>targets.push({type,id:type,x:tile.x+p.x,z:tile.z+p.z,range:FARMING_SETTINGS.stationRange});
        for(const id of ['shop','shelter','feeder'])add('sheep-'+id,layout.approaches[id]);
        const w=layout.structures.find(s=>s.id==='sheep-water');
        for(const [x,z] of [[0,-1.6],[0,1.6],[-2,0],[2,0]])add('sheep-water',{x:w.x+x,z:w.z+z});
    }
    const sheepTarget=stage=>state.sheepGameplay.getResidents().find(r=>r.stage===stage)??null;
    const sheepNearby=()=>sheepActive()&&Math.hypot(player.position.x-sheepFarm.tile.x-sheepFarm.layout.approaches.shop.x,player.position.z-sheepFarm.tile.z-sheepFarm.layout.approaches.shop.z)<=FARMING_SETTINGS.stationRange;
    const sheepTransact=(action,q)=>sheepNearby()?state.sheepGameplay.transact(action,q):0;
    let pigFarm=null;
    const pigActive=()=>!!pigFarm&&world.getFarmStatus(10).unlocked===true;
    function attachPigFarm(){
        if(pigFarm||!world.getLoadedFarm(10)||!world.getFarmStatus(10).unlocked)return;
        pigFarm=world.getLoadedFarm(10);
        const {tile,layout}=pigFarm;
        const add=(type,p)=>targets.push({type,id:type,x:tile.x+p.x,z:tile.z+p.z,range:FARMING_SETTINGS.stationRange});
        for(const id of ['shop','shelter','feeder'])add('pig-'+id,layout.approaches[id]);
        const w=layout.structures.find(s=>s.id==='pig-water');
        for(const [x,z] of [[0,-1.6],[0,1.6],[-1.8,0],[1.8,0]])add('pig-water',{x:w.x+x,z:w.z+z});
    }
    const pigTarget=stage=>state.pigGameplay.getResidents().find(r=>r.stage===stage)??null;
    const pigNearby=()=>pigActive()&&Math.hypot(player.position.x-pigFarm.tile.x-pigFarm.layout.approaches.shop.x,player.position.z-pigFarm.tile.z-pigFarm.layout.approaches.shop.z)<=FARMING_SETTINGS.stationRange;
    const pigTransact=(action,q)=>pigNearby()?state.pigGameplay.transact(action,q):0;
    const carrotVisuals=createCarrotVisualFactory();
    const visuals=new Map(plots.map(plot=>[plot.id,carrotVisuals.createCrop(plot)]));

    const hud = document.createElement('section');
    hud.className = 'farming-hud';

    const inventoryItems = [
        ['farm-seeds', 'carrotSeed'], ['farm-water', 'water'],
        ['farm-carrots', 'carrot'], ['farm-golden-carrots', 'goldenCarrot'],
        ...getFarmCrops(2).concat(Object.values(BERRY_CROP_DEFINITIONS), Object.values(ORCHARD_CROP_DEFINITIONS), Object.values(PUMPKIN_CROP_DEFINITIONS)).flatMap(crop => [[`farm-${crop.id}-seeds`, `${crop.id}Seed`], [`farm-${crop.id}-produce`, crop.id]])
        ,['farm-chicken-feed','chickenFeed'],['farm-eggs','egg'],['farm-duck-feed','duckFeed'],['farm-duck-eggs','duckEgg'],['farm-rabbit-compost','rabbitCompost'],['farm-sheep-feed','sheepFeed'],['farm-sheep-wool','wool'],['farm-pig-feed','pigFeed'],['farm-pig-compost','pigCompost']
    ];
    hud.innerHTML = `
        <div class="farming-inventory">
            ${inventoryItems.map(([id, icon], index) => `<div class="inventory-item" id="${id}"${index >= 4 ? ' hidden' : ''} title="${getItemIcon(icon)?.label ?? icon}">${itemIconMarkup(icon)}<span class="inventory-count"></span></div>`).join('')}
        </div>
        <div class="farming-interaction">
            <div id="farm-feedback" role="status"></div>
            <div id="farm-prompt"></div>
            <button id="farm-action" type="button">
                Explore
            </button>
        </div>
    `;

    app.appendChild(hud);

    const inventorySlots = new Map(inventoryItems.map(([id, icon]) => [id, { element: hud.querySelector(`#${id}`), label: getItemIcon(icon)?.label ?? icon }]));
    function updateInventoryItem(id, value, visible = true) {
        const { element, label } = inventorySlots.get(id);
        if (element.hidden === visible) element.hidden = !visible;
        setText(element.querySelector('.inventory-count'), String(value));
        const description = `${label}: ${value}`;
        if (element.getAttribute('aria-label') !== description) element.setAttribute('aria-label', description);
    }
    const feedback = hud.querySelector('#farm-feedback');
    const prompt = hud.querySelector('#farm-prompt');
    const button = hud.querySelector('#farm-action');

    const missionProgress = app.querySelector('.mission-progress');
    const missionDescription = app.querySelector('.mission-description');
    const missionTitle = app.querySelector('.mission-title');
    const coinBadge = app.querySelector('.level-badge');
    const creditCount = coinBadge.querySelector('.credit-count');

    function expansionStatus(farmId = null) {
        const inventory = state.snapshot();
        if(farmId===9 || (farmId===null && sheepActive())){
            return evaluateExpansion(9,{wool:state.sheepStock().collected},inventory.coins,sheepActive(),world.getFarmStatus(10).unlocked);
        }
        if(farmId===8 || (farmId===null && rabbitActive())){
            return evaluateExpansion(8,{carrots:inventory.harvested,rabbitCare:state.rabbitGameplay.stock().completed},inventory.coins,rabbitActive(),world.getFarmStatus(9).unlocked);
        }
        if(farmId===7 || (farmId===null && world.getFarmStatus(7).unlocked)){
            return evaluateExpansion(7,{duckEggs:state.duckStock().collected},inventory.coins,world.getFarmStatus(7).unlocked,world.getFarmStatus(8).unlocked);
        }
        if(farmId===6 || (farmId===null && world.getFarmStatus(6).unlocked)){
            return evaluateExpansion(6,{eggs:state.chickenStock().collected},inventory.coins,world.getFarmStatus(6).unlocked,world.getFarmStatus(7).unlocked);
        }
        if(farmId===5 || (farmId===null && world.getFarmStatus(5).unlocked)){
            const largeCrops=Object.values(state.pumpkinCounts()).reduce((a,b)=>a+b,0);
            return evaluateExpansion(5,{largeCrops},inventory.coins,world.getFarmStatus(5).unlocked,world.getFarmStatus(6).unlocked);
        }
        if (farmId===4 || (farmId===null && world.getFarmStatus(4).unlocked)) {
            const fruit=Object.values(state.orchardCounts()).reduce((sum,v)=>sum+v,0);
            return evaluateExpansion(4,{fruit},inventory.coins,world.getFarmStatus(4).unlocked,world.getFarmStatus(5).unlocked);
        }
        if (farmId===3 || (farmId===null && world.getFarmStatus(3).unlocked)) {
            const berries=Object.values(state.berryCounts()).reduce((sum,v)=>sum+v,0);
            return evaluateExpansion(3,{berries},inventory.coins,world.getFarmStatus(3).unlocked,world.getFarmStatus(4).unlocked);
        }

        if (world.getFarmStatus(2).unlocked) {
            const vegetables = Object.values(state.vegetableSnapshot().inventory).reduce((sum,v)=>sum+v.harvested,0);
            return evaluateExpansion(2,{vegetables},inventory.coins,true,world.getFarmStatus(3).unlocked);
        }
        return evaluateExpansion(
            1,
            { carrots: inventory.harvested },
            inventory.coins,
            world.getFarmStatus(1).unlocked,
            world.getFarmStatus(2).unlocked
        );
    }

    const shopUI = createFarmShopUI({
        app,
        state,
        getExpansion: expansionStatus,
        onExpand(farmId=null) {
            const status = expansionStatus(farmId);
            if (farmId===9 ? !sheepNearby() : farmId===8 ? !rabbitNearby() : farmId===7 ? !duckServices.nearby(player.position.x,player.position.z) : farmId===6 ? !chickenServices.nearby(player.position.x,player.position.z) : farmId===5 ? !pumpkinServices.nearby(player.position.x,player.position.z) : farmId===4 ? !orchardServices.nearby(player.position.x,player.position.z) : farmId===3 ? !berryServices.nearby(player.position.x,player.position.z) : status.farmId>2) return false;
            if (!status.eligible || !onExpansionPurchase(status, state)) return false;
            shopUI.close();
            effects.celebrate(player.position.x, player.position.z);
            notify(`New Farm Unlocked! ${status.nextFarmId===10?'Pig Farm':status.nextFarmId===9?'Sheep Meadow':status.nextFarmId===8?'Rabbit Garden':status.nextFarmId===7?'Duck Pond':status.nextFarmId===6?'Chicken Farm':status.nextFarmId===5?'Pumpkin Patch':status.nextFarmId===4?'Fruit Orchard':status.nextFarmId===3?'Berry Garden':'Vegetable Patch'} is open!`);
            refresh();
            return true;
        },
        getBerryOffers: () => berryServices.offers(),
        berryNearby: () => berryServices.nearby(player.position.x,player.position.z),
        berryTransact: (action,id) => berryServices.transact(action,id,player.position.x,player.position.z),
        getOrchardOffers: () => orchardServices.offers(),
        orchardNearby: () => orchardServices.nearby(player.position.x,player.position.z),
        orchardTransact: (action,id) => orchardServices.transact(action,id,player.position.x,player.position.z),
        getPumpkinOffers:()=>pumpkinServices.offers(),
        pumpkinNearby:()=>pumpkinServices.nearby(player.position.x,player.position.z),
        pumpkinTransact:(action,id)=>pumpkinServices.transact(action,id,player.position.x,player.position.z),
        rabbitNearby,rabbitTransact, sheepNearby,sheepTransact, pigNearby,pigTransact,
        getDuckOffers:()=>duckServices.offers(),
        duckNearby:()=>duckServices.nearby(player.position.x,player.position.z),
        duckTransact:(action,quantity)=>duckServices.transact(action,quantity,player.position.x,player.position.z),
        getChickenOffers:()=>chickenServices.offers(),
        chickenNearby:()=>chickenServices.nearby(player.position.x,player.position.z),
        chickenTransact:(action,quantity)=>chickenServices.transact(action,quantity,player.position.x,player.position.z),
        getVegetables: () => vegetableFarm ? state.vegetableSnapshot().inventory : null,
        seedCapacity: FARMING_SETTINGS.seedCapacity,
        onChange(open) {
            onShopChange(open);
            refresh();
        },
        onTransaction() {
            refresh();
            onProgressChange();
        }
    });


    let messageRemaining = 0;

    function setText(element, text) {
        if (element.textContent !== text) {
            element.textContent = text;
        }
    }

    function notify(message) {
        setText(feedback, message);
        messageRemaining = 3;
    }

    function currentTarget() {
        // Birds roam: use their current positions, not their initial site coordinates.
        // Station actions take priority if a bird wanders near a service counter.
        const staticTarget=findInteraction(targets,player.position.x,player.position.z);
        if(staticTarget?.type.startsWith('pig-'))return pigActive()?staticTarget:null;
        if(staticTarget?.type.startsWith('sheep-'))return sheepActive()?staticTarget:null;
        if(staticTarget?.type.startsWith('rabbit-'))return rabbitActive()?staticTarget:null;
        if(staticTarget?.type.startsWith('duck-'))return duckActive()?staticTarget:null;
        if(staticTarget?.type.startsWith('chicken-'))return chickenActive()?staticTarget:null;
        const birds=chickenActive()?[...chickenFarm.residents.values()].map(r=>({
            type:'chicken-care',id:r.site.id,x:chickenFarm.tile.x+r.group.position.x,
            z:chickenFarm.tile.z+r.group.position.z,range:1.8
        })):[];
        const ducks=duckActive()?[...duckFarm.residents.values()].filter(r=>!r.swimming).map(r=>({type:'duck-care',id:r.site.id,x:duckFarm.tile.x+r.group.position.x,z:duckFarm.tile.z+r.group.position.z,range:1.8})):[];
        const rabbits=rabbitActive()?[...rabbitFarm.residents.values()].filter(r=>!r.resting&&!(r.group.position.z>6.1&&r.group.position.x>4.5)).map(r=>({type:'rabbit-care',id:r.site.id,x:rabbitFarm.tile.x+r.group.position.x,z:rabbitFarm.tile.z+r.group.position.z,range:1.8})):[];
        const sheep=sheepActive()?[...sheepFarm.residents.values()].filter(r=>!r.resting&&r.group.position.z>-5.9).map(r=>({type:'sheep-care',id:r.site.id,x:sheepFarm.tile.x+r.group.position.x,z:sheepFarm.tile.z+r.group.position.z,range:1.8})):[];
        const pigs=pigActive()?[...pigFarm.residents.values()].filter(r=>!r.resting&&r.group.position.z>-6.0).map(r=>({type:'pig-care',id:r.site.id,x:pigFarm.tile.x+r.group.position.x,z:pigFarm.tile.z+r.group.position.z,range:1.8})):[];
        return findInteraction(
            [...targets,...birds,...ducks,...rabbits,...sheep,...pigs],
            player.position.x,
            player.position.z
        );
    }

    function describe(target) {
        if (!target) {
            return {
                label: 'Explore',
                hint: pigActive()&&world.getCurrentFarm?.()?.id===10?'Walk near a pig, feeder, shelter, water or shop.':sheepActive()&&world.getCurrentFarm?.()?.id===9?'Walk near a sheep, feeder, shelter, water or shop.':rabbitActive()&&world.getCurrentFarm?.()?.id===8?'Walk near a rabbit, carrot bed, feeder, hutch or shop.':duckActive()?'Walk near a duck, feeder, nest or shop.':chickenActive()?'Walk near a chicken, garden plot or station.':'Walk near a garden plot or station.',
                enabled: false
            };
        }

        const inventory = state.snapshot();

        if(target.type.startsWith('pig-')){
            if(!pigActive())return {label:'Explore',hint:'Pig Farm is locked.',enabled:false};
            if(target.type==='pig-shop')return {label:'Open Pig Shop',hint:'Buy feed and sell compost.',enabled:pigNearby()};
            if(target.type==='pig-water')return {label:'Refill Water',hint:'Free water refill.',enabled:inventory.water<FARMING_SETTINGS.waterCapacity};
            if(target.type==='pig-shelter'){
                const r=pigTarget('ready');
                return {label:r?'Collect '+getPigResident(r.id).name+"'s Compost":'Check Shelter',hint:r?'Compost is ready!':'Care for pigs to produce compost.',enabled:!!r};
            }
            const r=target.type==='pig-care'?state.pigGameplay.getResident(target.id):pigTarget('waiting');
            if(!r)return {label:'Pigs cared for',hint:'Wait for compost at the shelter.',enabled:false};
            const name=getPigResident(r.id).name;
            if(r.stage==='ready')return {label:'Collect '+name+"'s Compost",hint:'Collect 1 compost.',enabled:true};
            if(r.stage==='growing')return {label:name+' is cared for',hint:'Compost ready in '+Math.ceil(PIG_CARE.cycleSeconds-r.elapsed)+'s',enabled:false};
            const stock=state.pigStock();
            return {label:'Care for '+name,hint:stock.feed<1?'Buy pig feed at the shop.':inventory.water<1?'Refill your watering can.':'Uses 1 feed and 1 water.',enabled:stock.feed>=1&&inventory.water>=1};
        }
        if(target.type.startsWith('sheep-')){
            if(!sheepActive())return {label:'Explore',hint:'Sheep Meadow is locked.',enabled:false};
            if(target.type==='sheep-shop')return {label:'Open Sheep Shop',hint:'Buy feed and sell wool.',enabled:sheepNearby()};
            if(target.type==='sheep-water')return {label:'Refill Water',hint:'Free water refill.',enabled:inventory.water<FARMING_SETTINGS.waterCapacity};
            if(target.type==='sheep-shelter'){
                const r=sheepTarget('ready');
                return {label:r?'Collect '+getSheepResident(r.id).name+"'s Wool":'Check Shelter',hint:r?'Wool is ready!':'Care for sheep and their wool will grow.',enabled:!!r};
            }
            const r=target.type==='sheep-care'?state.sheepGameplay.getResident(target.id):sheepTarget('waiting');
            if(!r)return {label:'Sheep cared for',hint:'Wait for wool to grow.',enabled:false};
            const name=getSheepResident(r.id).name;
            if(r.stage==='ready')return {label:'Collect '+name+"'s Wool",hint:'Collect 2 wool.',enabled:true};
            if(r.stage==='growing')return {label:name+' is cared for',hint:'Wool ready in '+Math.ceil(SHEEP_CARE.cycleSeconds-r.elapsed)+'s',enabled:false};
            const stock=state.sheepStock();
            return {label:'Care for '+name,hint:stock.feed<1?'Buy sheep feed at the shop.':inventory.water<1?'Refill your watering can.':'Uses 1 feed and 1 water.',enabled:stock.feed>=1&&inventory.water>=1};
        }
        if(target.type.startsWith('rabbit-')){
            if(!rabbitActive())return {label:'Explore',hint:'Rabbit Garden is locked.',enabled:false};
            if(target.type==='rabbit-shop')return {label:'Open Rabbit Shop',hint:'Buy carrot seeds and sell compost.',enabled:rabbitNearby()};
            if(target.type==='rabbit-water')return {label:'Refill Water',hint:'Free water refill.',enabled:inventory.water<FARMING_SETTINGS.waterCapacity};
            if(target.type==='rabbit-plot'){
                const bed=state.rabbitGameplay.getPlot(target.id);
                if(!bed)return {label:'Explore',hint:'Carrot bed unavailable.',enabled:false};
                if(bed.stage==='empty')return {label:'Plant Carrot',hint:'Seeds: '+inventory.seeds,enabled:inventory.seeds>0};
                if(bed.stage==='planted')return {label:'Water',hint:'Carrot needs water.',enabled:inventory.water>0};
                if(bed.stage==='mature')return {label:'Harvest Carrot',hint:'Ready to harvest!',enabled:true};
                return {label:'Growing...',hint:'Ready in '+Math.ceil(getCropDefinition('carrot').growthSeconds-bed.elapsed)+'s',enabled:false};
            }
            if(target.type==='rabbit-hutch'){
                const ready=rabbitTarget('ready');
                return {label:ready?'Collect Compost':'Check Hutch',hint:ready?state.rabbitGameplay.getResidents().filter(r=>r.stage==='ready').length+' compost ready at the hutch!':'Care for rabbits to produce compost.',enabled:!!ready};
            }
            const r=target.type==='rabbit-care'?rabbitResident(target.id):rabbitTarget('waiting');
            if(!r)return {label:'Rabbits cared for',hint:'Check the hutch for compost.',enabled:false};
            const name=getRabbitResident(r.id).name;
            if(r.stage==='ready')return {label:name+' is ready',hint:'Collect compost at the hutch.',enabled:false};
            if(r.stage==='growing')return {label:name+' is cared for',hint:'Compost ready in '+Math.ceil(RABBIT_CARE.cycleSeconds-r.elapsed)+'s',enabled:false};
            return {label:'Care for '+name,hint:inventory.carrots<1?'Grow or harvest a carrot.':inventory.water<1?'Refill your watering can.':'Uses 1 carrot and 1 water.',enabled:inventory.carrots>=1&&inventory.water>=1};
        }
        if(target.type.startsWith('duck-')){
            if(!duckActive())return {label:'Explore',hint:'Duck Farm is locked.',enabled:false};
            if(target.type==='duck-shop')return {label:'Open Duck Shop',hint:'Buy feed and sell eggs.',enabled:duckServices.nearby(player.position.x,player.position.z)};
            if(target.type==='duck-water')return {label:'Refill Water',hint:'Free water refill.',enabled:inventory.water<FARMING_SETTINGS.waterCapacity};
            if(target.type==='duck-nests'){
                const ready=duckTarget('ready');
                return {label:ready?'Collect '+getDuckResident(ready.id).name+"'s Egg":'Check Nests',hint:ready?'An egg is ready!':'No eggs ready yet. Care for your ducks!',enabled:!!ready};
            }
            const r=target.type==='duck-care'?state.duckGameplay.getResident(target.id):duckTarget('waiting');
            if(!r)return {label:'Flock is cared for',hint:'Wait for eggs at the shelter.',enabled:false};
            const name=getDuckResident(r.id).name;
            if(r.stage==='ready')return {label:name+"'s Egg is ready",hint:'Collect it at the shelter.',enabled:false};
            if(r.stage==='growing')return {label:name+' is cared for',hint:'Egg ready in '+Math.ceil(DUCK_CARE.cycleSeconds-r.elapsed)+'s',enabled:false};
            const stock=state.duckStock();
            return {label:'Care for '+name,hint:stock.feed<1?'Buy duck feed at the shop.':inventory.water<1?'Refill your watering can.':'Uses 1 feed and 1 water.',enabled:stock.feed>=DUCK_CARE.feedPerCycle&&inventory.water>=DUCK_CARE.waterPerCycle};
        }
        if(target.type.startsWith('chicken-')){
            if(!chickenActive())return {label:'Explore',hint:'Chicken Farm is locked.',enabled:false};
            if(target.type==='chicken-shop')return {label:'Open Chicken Shop',hint:'Buy feed and sell eggs.',enabled:chickenServices.nearby(player.position.x,player.position.z)};
            if(target.type==='chicken-water')return {label:'Refill Water',hint:'Free water refill.',enabled:inventory.water<FARMING_SETTINGS.waterCapacity};
            if(target.type==='chicken-nests'){
                const ready=chickenTarget('ready');
                return {label:ready?'Collect '+getChickenResident(ready.id).name+"'s Egg":'Check Nests',hint:ready?'An egg is ready!':'No eggs ready yet. Care for your chickens!',enabled:!!ready};
            }
            const r=target.type==='chicken-care'?state.chickenGameplay.getResident(target.id):chickenTarget('waiting');
            if(!r)return {label:'Flock is cared for',hint:'Wait for eggs at the coop.',enabled:false};
            const name=getChickenResident(r.id).name;
            if(r.stage==='ready')return {label:name+"'s Egg is ready",hint:'Collect it at the coop.',enabled:false};
            if(r.stage==='growing')return {label:name+' is cared for',hint:'Egg ready in '+Math.ceil(CHICKEN_CARE.cycleSeconds-r.elapsed)+'s',enabled:false};
            const stock=state.chickenStock();
            return {label:'Care for '+name,hint:stock.feed<1?'Buy chicken feed at the shop.':inventory.water<1?'Refill your watering can.':'Uses 1 feed and 1 water.',enabled:stock.feed>=CHICKEN_CARE.feedPerCycle&&inventory.water>=CHICKEN_CARE.waterPerCycle};
        }
        if(target.type==='pumpkin-shop')return {label:'Open Pumpkin Shop',hint:'Buy seeds and sell crops.',enabled:pumpkinServices.nearby(player.position.x,player.position.z)};
        if(target.type==='pumpkin-water')return {label:'Refill Water',hint:'Free water refill.',enabled:!!pumpkinFarm && inventory.water<FARMING_SETTINGS.waterCapacity};
        if(target.type==='pumpkin-plot'){
            const bed=state.pumpkinGameplay.getPlot(target.id),crop=PUMPKIN_CROP_DEFINITIONS[bed.cropType],stock=state.pumpkinStock(crop.id);
            if(bed.stage==='empty')return {label:'Plant '+crop.name,hint:'Seeds: '+stock.seeds,enabled:stock.seeds>0};
            if(bed.stage==='planted')return {label:'Water',hint:crop.name+' needs water',enabled:inventory.water>0};
            if(bed.stage==='mature')return {label:'Harvest '+crop.name,hint:'Ready: '+crop.yieldPerHarvest+' produce',enabled:true};
            return {label:'Growing...',hint:'Ready in '+Math.ceil(crop.growthSeconds-bed.elapsed)+'s',enabled:false};
        }
        if (target.type === 'orchard-shop') return {label:'Open Fruit Stand',hint:'Buy seeds and sell fruit.',enabled:orchardServices.nearby(player.position.x,player.position.z)};
        if (target.type === 'orchard-water') return {label:'Refill Water',hint:'Free water refill.',enabled:!!orchardFarm && inventory.water<FARMING_SETTINGS.waterCapacity};
        if (target.type === 'orchard-plot') {
            const bed=state.orchardGameplay.getPlot(target.id), crop=ORCHARD_CROP_DEFINITIONS[bed.cropType], stock=state.orchardStock(crop.id);
            if (bed.stage==='empty') return {label:`Plant ${crop.name}`,hint:`Seeds: ${stock.seeds}`,enabled:stock.seeds>0};
            if (bed.stage==='planted') return {label:'Water',hint:bed.established?'Water for another harvest':`${crop.name} needs water`,enabled:inventory.water>0};
            if (bed.stage==='mature') return {label:`Harvest ${crop.name}`,hint:`Ready: ${crop.yieldPerHarvest} fruit`,enabled:true};
            return {label:'Growing...',hint:`Ready in ${Math.ceil((bed.established?crop.regrowthSeconds:crop.growthSeconds)-bed.elapsed)}s`,enabled:false};
        }
        if (target.type === 'berry-shop') return {label:'Open Berry Shop',hint:'Buy seeds and sell berries.',enabled:berryServices.nearby(player.position.x,player.position.z)};
        if (target.type === 'berry-water') return {label:'Refill Water',hint:'Free water refill.',enabled:inventory.water<FARMING_SETTINGS.waterCapacity};
        if (target.type === 'berry-plot') {
            const bed=state.berryGameplay.getPlot(target.id), crop=BERRY_CROP_DEFINITIONS[bed.cropType], stock=state.berryStock(crop.id);
            if (bed.stage==='empty') return {label:`Plant ${crop.name}`,hint:`Seeds: ${stock.seeds}`,enabled:stock.seeds>0};
            if (bed.stage==='planted') return {label:'Water',hint:bed.established?'Water for another harvest':`${crop.name} needs water`,enabled:inventory.water>0};
            if (bed.stage==='mature') return {label:`Harvest ${crop.name}`,hint:`Ready: ${crop.yieldPerHarvest} berries`,enabled:true};
            return {label:'Growing...',hint:`Ready in ${Math.ceil((bed.established?crop.regrowthSeconds:crop.growthSeconds)-bed.elapsed)}s`,enabled:false};
        }
        if (target.type === 'vegetable-shop') return { label: 'Open Vegetable Shop', hint: 'Buy seeds and sell vegetables.', enabled: true };
        if (target.type === 'vegetable-water') return { label: 'Refill Water', hint: 'Free water refill.', enabled: inventory.water < FARMING_SETTINGS.waterCapacity };
        if (target.type === 'vegetable-plot') {
            const data = state.vegetableSnapshot();
            const bed = data.plots.find(p => p.id === target.id);
            const crop = getCropDefinition(bed.crop);
            if (bed.stage === 'empty') return { label: `Plant ${crop.name}`, hint: `Seeds: ${data.inventory[bed.crop].seeds}`, enabled: data.inventory[bed.crop].seeds > 0 };
            if (bed.stage === 'planted') return { label: 'Water', hint: `${crop.name} needs water`, enabled: inventory.water > 0 };
            if (bed.stage === 'mature') return { label: `Harvest ${crop.name}`, hint: 'Ready to harvest!', enabled: true };
            return { label: 'Growing...', hint: `Ready in ${Math.ceil(crop.growthSeconds-bed.elapsed)}s`, enabled: false };
        }
        switch (target.type) {
            case 'seeds':
                return {
                    label: 'Free Seeds',
                    hint: inventory.seeds === 0
                        ? 'Take five free emergency seeds!'
                        : 'Emergency seeds are available when you run out.',
                    enabled: inventory.seeds === 0
                };

            case 'water':
                return {
                    label: 'Refill Water',
                    hint: 'Fill your watering can.',
                    enabled: inventory.water < FARMING_SETTINGS.waterCapacity
                };

            case 'harvest':
                return {
                    label: 'Sell Carrots',
                    hint: inventory.carrots + inventory.goldenCarrots > 0
                        ? `Sell all for ${getProduceSaleValue(
                            inventory.carrots,
                            inventory.goldenCarrots
                        )} coins!`
                        : 'Harvest carrots to earn coins.',
                    enabled:
                        inventory.carrots + inventory.goldenCarrots > 0
                };

            case 'shop':
                return {
                    label: 'Open Shop',
                    hint: 'Buy seeds, sell carrots and expand your farm.',
                    enabled: true
                };

            case 'plot': {
                const plot = state.getPlot(target.id);

                switch (plot.stage) {
                    case 'empty':
                        return {
                            label: 'Plant Carrot',
                            hint: inventory.seeds > 0
                                ? `Garden plot ${target.id}`
                                : 'Collect more seeds first.',
                            enabled: inventory.seeds > 0
                        };

                    case 'planted':
                        return {
                            label: 'Water',
                            hint: inventory.water > 0
                                ? 'Your carrot needs water!'
                                : 'Refill your watering can.',
                            enabled: inventory.water > 0
                        };

                    case 'sprout':
                    case 'growing':
                        return {
                            label: 'Growing...',
                            hint: `Ready in ${Math.ceil(
                                getCropGrowthSeconds(plot.rarity) -
                                plot.elapsed
                            )}s`,
                            enabled: false
                        };

                    case 'mature':
                        return {
                            label: 'Harvest',
                            hint: plot.rarity === 'golden'
                                ? 'Your golden carrot is ready!'
                                : 'Your carrot is ready!',
                            enabled: true
                        };
                }
                break;
            }
        }

        return {
            label: 'Explore',
            hint: '',
            enabled: false
        };
    }

    function refresh() {
        const inventory = state.snapshot();

        updateInventoryItem('farm-seeds', inventory.seeds);
        updateInventoryItem('farm-water', `${inventory.water}/${FARMING_SETTINGS.waterCapacity}`);
        updateInventoryItem('farm-carrots', inventory.carrots);
        updateInventoryItem('farm-golden-carrots', inventory.goldenCarrots);

        const expansion = expansionStatus();

        setText(creditCount, String(inventory.coins));
        coinBadge.setAttribute('aria-label', `Level ${farm.id}, ${inventory.coins} CamCamCredits`);
        const levelLabel = `LEVEL ${farm.id} `;
        if (coinBadge.firstChild.textContent !== levelLabel) coinBadge.firstChild.textContent = levelLabel;

        setText(
            missionDescription,
            expansion.alreadyUnlocked
                ? 'Berry Garden is open!'
                : expansion.farmId===4?'Fruit Orchard is open!':expansion.farmId===3?'Harvest berries and earn your Fruit Orchard!':expansion.farmId===2?'Grow vegetables and earn your next farm!':'Grow carrots and earn your next farm!'
        );

        setText(
            missionProgress,
            expansion.alreadyUnlocked
                ? 'Farm 03 unlocked!'
                : expansion.eligible
                    ? `Farm 0${expansion.nextFarmId} ready to unlock!`
                    : `${expansion.objectives[0].label}: ${Math.min(
                        expansion.objectives[0].current,
                        expansion.objectives[0].target
                    )}/${expansion.objectives[0].target} | Coins: ${inventory.coins}/${expansion.cost}`
        );

        for(const plot of plots){
            const data=state.getPlot(plot.id);
            visuals.get(plot.id).setState(data.stage,data.rarity);
        }

        attachVegetableFarm();
        if (vegetableFarm) {
            const data = state.vegetableSnapshot();
            vegetableFarm.syncVegetableVisuals(data);
            for (const crop of getFarmCrops(2)) {
                updateInventoryItem(`farm-${crop.id}-seeds`, data.inventory[crop.id].seeds);
                updateInventoryItem(`farm-${crop.id}-produce`, data.inventory[crop.id].produce);
            }
        }
        attachBerryFarm();
        if (berryFarm) berryFarm.updateBerryVisuals(state.berryGameplay);
        for (const crop of Object.values(BERRY_CROP_DEFINITIONS)) {
            const stock=state.berryStock(crop.id);
            updateInventoryItem(`farm-${crop.id}-seeds`,stock.seeds,!!berryFarm);
            updateInventoryItem(`farm-${crop.id}-produce`,stock.produce,!!berryFarm);
        }
        attachOrchardFarm();
        if (orchardFarm) {
            orchardFarm.updateOrchardVisuals(state.orchardGameplay);
            for (const crop of Object.values(ORCHARD_CROP_DEFINITIONS)) {
                const stock=state.orchardStock(crop.id);
                updateInventoryItem(`farm-${crop.id}-seeds`,stock.seeds);
                updateInventoryItem(`farm-${crop.id}-produce`,stock.produce);
            }
            setText(missionDescription,'Fruit Orchard is open!');
            setText(missionProgress,world.getFarmStatus(5).unlocked?'Pumpkin Patch unlocked!':`Fruit: ${Object.values(state.orchardCounts()).reduce((a,b)=>a+b,0)}/20 | Coins: ${inventory.coins}/250`);
        }
        attachPumpkinFarm();
        if(pumpkinFarm){
            pumpkinFarm.updatePumpkinVisuals(state.pumpkinGameplay);
            for(const crop of Object.values(PUMPKIN_CROP_DEFINITIONS)){
                const stock=state.pumpkinStock(crop.id);
                updateInventoryItem('farm-'+crop.id+'-seeds',stock.seeds);
                updateInventoryItem('farm-'+crop.id+'-produce',stock.produce);
            }
            setText(missionDescription,'Pumpkin Patch is open!');
            setText(missionProgress,'Large crops: '+Object.values(state.pumpkinCounts()).reduce((a,b)=>a+b,0)+'/15 | Coins: '+inventory.coins+'/350');
        }
        attachChickenFarm();
        const chickenOpen=chickenActive(),chickenStock=state.chickenStock();
        updateInventoryItem('farm-chicken-feed',chickenStock.feed,chickenOpen);
        updateInventoryItem('farm-eggs',chickenStock.produce,chickenOpen);
        if(chickenOpen){
            const flock=state.chickenGameplay.getResidents();
            for(const r of flock)chickenFarm.setNestReady(r.id,r.stage==='ready');
            if(missionTitle)setText(missionTitle,'Chicken Farm');
            setText(missionDescription,'Care for your six chickens!');
            setText(missionProgress,'Cared for: '+flock.filter(r=>r.stage!=='waiting').length+'/6 | Eggs ready: '+flock.filter(r=>r.stage==='ready').length+' | Eggs: '+chickenStock.collected+'/20 | Coins: '+inventory.coins+'/450');
        }
        attachDuckFarm();
        const duckOpen=duckActive(),duckStock=state.duckStock();
        updateInventoryItem('farm-duck-feed',duckStock.feed,duckOpen);
        updateInventoryItem('farm-duck-eggs',duckStock.produce,duckOpen);
        if(duckOpen){
            const flock=state.duckGameplay.getResidents();
            for(const r of flock)duckFarm.setNestReady(r.id,r.stage==='ready');
            if(missionTitle)setText(missionTitle,'Duck Pond');
            setText(missionDescription,'Care for your six ducks!');
            setText(missionProgress,'Cared for: '+flock.filter(r=>r.stage!=='waiting').length+'/6 | Eggs ready: '+flock.filter(r=>r.stage==='ready').length+' | Duck eggs: '+duckStock.collected+'/25 | Coins: '+inventory.coins+'/550'+(world.getFarmStatus(8).unlocked?' | Rabbit Garden open!':''));
        }
        attachRabbitFarm();
        const rabbitOpen=rabbitActive(),rs=state.rabbitGameplay.stock();
        updateInventoryItem('farm-rabbit-compost',rs.compost,rabbitOpen);
        if(rabbitOpen){
            const ready=state.rabbitGameplay.getResidents().filter(r=>r.stage==='ready').length;
            rabbitFarm.setCompostReady(ready);
            for(const [id,bed] of rabbitFarm.beds){
                const stage=state.rabbitGameplay.getPlot(id).stage;
                bed.setStage(({empty:'empty',planted:'planted',sprout:'watered',growing:'growing',mature:'ready'})[stage]);
            }
            if(missionTitle)setText(missionTitle,'Rabbit Garden');
            setText(missionDescription,ready>0?'Compost ready! '+ready+' at the hutch.':'Grow carrots and care for your rabbits!');
            setText(missionProgress,'Carrots: '+inventory.harvested+'/20 | Care: '+rs.completed+'/10 | Coins: '+inventory.coins+'/700');
        }
        attachSheepFarm();
        const sheepHere=sheepActive()&&world.getCurrentFarm?.()?.id===9;
        const sheepStock=state.sheepStock();
        updateInventoryItem('farm-sheep-feed',sheepStock.feed,sheepActive());
        updateInventoryItem('farm-sheep-wool',sheepStock.produce,sheepActive());
        if(sheepHere){
            const flock=state.sheepGameplay.getResidents(),stock=state.sheepStock();
            for(const r of flock)sheepFarm.setFleece(r.id,state.sheepGameplay.fleece(r.id));
            if(missionTitle)setText(missionTitle,'Sheep Meadow');
            setText(missionDescription,'Care for your sheep and collect wool!');
            setText(missionProgress,'Feed: '+stock.feed+' | Wool: '+stock.produce+' | Collected: '+stock.collected+'/25 | Coins: '+inventory.coins+'/850');
        }
        attachPigFarm();
        const pigHere=pigActive()&&world.getCurrentFarm?.()?.id===10,ps=state.pigStock();
        updateInventoryItem('farm-pig-feed',ps.feed,pigActive());
        updateInventoryItem('farm-pig-compost',ps.produce,pigActive());
        if(pigHere){
            const ready=state.pigGameplay.getResidents().filter(r=>r.stage==='ready').length;
            if(missionTitle)setText(missionTitle,'Pig Farm');
            setText(missionDescription,ready>0?'Compost ready! '+ready+' at the shelter.':'Care for your pigs and collect compost!');
            setText(missionProgress,'Feed: '+ps.feed+' | Compost: '+ps.produce+' | Care: '+ps.collected+'/30 | Coins: '+inventory.coins+'/1000');
        }
        const action=describe(currentTarget());

        setText(button, action.label);
        setText(prompt, action.hint);

        button.disabled = !action.enabled;
    }

    // All farms use the same particle pool in the first farm's local coordinates.
    function playWaterEffect(target) {
        const origin = player.position.clone();
        origin.x -= farm.tile.x;
        origin.z -= farm.tile.z;
        effects.water(origin, target.x - farm.tile.x, target.z - farm.tile.z);
    }

    function interact() {
        if (
            !isPlaying() ||
            document.hidden ||
            shopUI.isOpen()
        ) return false;

        const target = currentTarget();

        if (!target || !describe(target).enabled) {
            return false;
        }

        if(target.type.startsWith('pig-')){
            if(!pigActive())return false;
            if(target.type==='pig-shop')return shopUI.open('pig');
            if(target.type==='pig-water'){
                if(!state.refillWater())return false;notify('Watering can filled!');
            }else{
                const r=target.type==='pig-care'?state.pigGameplay.getResident(target.id):
                    target.type==='pig-shelter'?pigTarget('ready'):pigTarget('waiting');
                if(!r)return false;
                if(r.stage==='ready'){
                    const first=state.pigStock().collected===0;
                    if(!state.pigGameplay.collect(r.id))return false;
                    if(first)onDiscovery({key:'animal:pigCompost',id:'pigCompost'});
                    onHarvest({id:'pigCompost',quantity:PIG_CARE.yieldPerCycle,discovery:first,completed:false});
                    notify(getPigResident(r.id).name+' helped make '+PIG_CARE.yieldPerCycle+' compost!');
                }else{
                    if(!state.pigGameplay.care(r.id))return false;
                    pigFarm.showCareHearts(r.id);notify(getPigResident(r.id).name+' has food and water!');
                }
            }
            refresh();onProgressChange();return true;
        }
        if(target.type.startsWith('sheep-')){
            if(!sheepActive())return false;
            if(target.type==='sheep-shop')return shopUI.open('sheep');
            if(target.type==='sheep-water'){
                if(!state.refillWater())return false;notify('Watering can filled!');
            }else{
                const r=target.type==='sheep-care'?state.sheepGameplay.getResident(target.id):
                    target.type==='sheep-shelter'?sheepTarget('ready'):sheepTarget('waiting');
                if(!r)return false;
                if(r.stage==='ready'){
                    const first=state.sheepStock().collected===0;
                    if(!state.sheepGameplay.collect(r.id))return false;
                    if(first)onDiscovery({key:'animal:wool',id:'wool'});
                    onHarvest({id:'wool',quantity:SHEEP_CARE.yieldPerCycle,discovery:first,completed:false});
                    notify(getSheepResident(r.id).name+' provided '+SHEEP_CARE.yieldPerCycle+' wool!');
                }else{
                    if(!state.sheepGameplay.care(r.id))return false;
                    sheepFarm.showCareHearts(r.id);notify(getSheepResident(r.id).name+' has food and water!');
                }
            }
            refresh();onProgressChange();return true;
        }
        if(target.type.startsWith('rabbit-')){
            if(!rabbitActive())return false;
            if(target.type==='rabbit-shop')return shopUI.open('rabbit');
            if(target.type==='rabbit-water'){
                if(!state.refillWater())return false;notify('Watering can filled!');
            }else if(target.type==='rabbit-hutch'){
                const r=rabbitTarget('ready');
                const first=state.rabbitGameplay.stock().completed===0;
                if(!r||!state.rabbitGameplay.complete(r.id))return false;
                if(first)onDiscovery({key:'animal:rabbitCompost',id:'rabbitCompost'});
                notify(getRabbitResident(r.id).name+' helped make 1 bag of compost!');
                onHarvest({id:'rabbitCompost',quantity:RABBIT_CARE.compostPerCycle,discovery:first,completed:false});
            }else if(target.type==='rabbit-plot'){
                const before=getLegacyCollectionCounts(state.exportSave());
                const action=state.rabbitGameplay.interact(target.id);
                if(!action)return false;
                const x=target.x-farm.tile.x,z=target.z-farm.tile.z;
                if(action==='plant'){effects.plant(x,z);notify('Carrot planted!');}
                if(action==='water'){playWaterEffect(target);notify('Your carrot is growing!');}
                if(action==='harvest'){
                    effects.harvest(x,z,'carrot');
                    const discovery=getFirstDiscovery('crop:carrot',before,getLegacyCollectionCounts(state.exportSave()));
                    if(discovery)onDiscovery(discovery);
                    onHarvest({id:'carrot',quantity:1,discovery:!!discovery,completed:false});
                }
            }else{
                const r=target.type==='rabbit-care'?rabbitResident(target.id):rabbitTarget('waiting');
                if(!r||!state.rabbitGameplay.care(r.id))return false;
                rabbitFarm.showCareHearts(r.id);
                notify(getRabbitResident(r.id).name+' has a carrot and water!');
            }
            refresh();onProgressChange();return true;
        }
        if(target.type.startsWith('duck-')){
            if(!duckActive())return false;
            if(target.type==='duck-shop')return shopUI.open('duck');
            if(target.type==='duck-water'){
                if(!state.refillWater())return false;
                notify('Watering can filled!');
            }else if(target.type==='duck-nests'){
                const r=duckTarget('ready');
                const first=state.duckStock().collected===0;
                if(!r||!state.duckGameplay.collect(r.id))return false;
                if(first)onDiscovery({key:'animal:duckEgg',id:'duckEgg'});
                notify(getDuckResident(r.id).name+"'s egg collected!");
                onHarvest({id:'duckEgg',quantity:DUCK_CARE.yieldPerCycle,discovery:first,completed:false});
            }else{
                const r=target.type==='duck-care'?state.duckGameplay.getResident(target.id):duckTarget('waiting');
                if(!r||!state.duckGameplay.care(r.id))return false;
                duckFarm.showCareHearts(r.id);
                notify(getDuckResident(r.id).name+' has food and water!');
            }
            refresh();onProgressChange();return true;
        }
        if(target.type.startsWith('chicken-')){
            if(!chickenActive())return false;
            if(target.type==='chicken-shop')return shopUI.open('chicken');
            if(target.type==='chicken-water'){
                if(!state.refillWater())return false;
                notify('Watering can filled!');
            }else if(target.type==='chicken-nests'){
                const r=chickenTarget('ready');
                const first=state.chickenStock().collected===0;
                if(!r||!state.chickenGameplay.collect(r.id))return false;
                if(first)onDiscovery({key:'animal:egg',id:'egg'});
                notify(getChickenResident(r.id).name+"'s egg collected!");
                onHarvest({id:'egg',quantity:CHICKEN_CARE.yieldPerCycle,discovery:first,completed:false});
            }else{
                const r=target.type==='chicken-care'?state.chickenGameplay.getResident(target.id):chickenTarget('waiting');
                if(!r||!state.chickenGameplay.care(r.id))return false;
                chickenFarm.showCareHearts(r.id);
                notify(getChickenResident(r.id).name+' has food and water!');
            }
            refresh();onProgressChange();return true;
        }
        if(target.type==='pumpkin-shop')return shopUI.open('pumpkin');
        if(target.type==='pumpkin-water'||target.type==='pumpkin-plot'){
            if(!pumpkinFarm||!world.getFarmStatus(5).unlocked)return false;
            if(target.type==='pumpkin-water'){
                if(!state.refillWater())return false;notify('Watering can filled!');
            }else{
                const bed=state.pumpkinGameplay.getPlot(target.id),crop=PUMPKIN_CROP_DEFINITIONS[bed.cropType];
                const before=state.pumpkinStock(crop.id).harvested,action=state.pumpkinGameplay.interact(target.id);
                if(!action)return false;
                if(action==='water')playWaterEffect(target);
                if(action==='harvest'){
                    const quantity=state.pumpkinStock(crop.id).harvested-before;
                    if(!before)onDiscovery({key:'crop:'+crop.id,id:crop.id});
                    onHarvest({id:crop.id,quantity,discovery:!before,completed:false});
                }
                notify(action==='harvest'?'+'+crop.yieldPerHarvest+' '+crop.name+' | Replant to grow again':action==='plant'?crop.name+' planted!':crop.name+' growing!');
            }
            refresh();onProgressChange();return true;
        }
        if (target.type === 'orchard-shop') return shopUI.open('orchard');
        if (target.type === 'orchard-water' || target.type === 'orchard-plot') {
            if (!orchardFarm || !world.getFarmStatus(4).unlocked) return false;
            if (target.type==='orchard-water') {
                if (!state.refillWater()) return false;
                notify('Watering can filled!');
            } else {
                const bed=state.orchardGameplay.getPlot(target.id), crop=ORCHARD_CROP_DEFINITIONS[bed.cropType];
                const before=state.orchardStock(crop.id).harvested;
                const action=state.orchardGameplay.interact(target.id);
                if (!action) return false;
                if (action==='water') playWaterEffect(target);
                if (action==='harvest') {
                    const quantity=state.orchardStock(crop.id).harvested-before;
                    if (!before) onDiscovery({key:`crop:${crop.id}`,id:crop.id});
                    onHarvest({id:crop.id,quantity,discovery:!before,completed:false});
                }
                notify(action==='harvest'?`+${crop.yieldPerHarvest} ${crop.name} | Water to regrow`:action==='plant'?`${crop.name} planted!`:`${crop.name} growing!`);
            }
            refresh(); onProgressChange(); return true;
        }
        if (target.type === 'berry-shop') return shopUI.open('berry');
        if (target.type === 'berry-water' || target.type === 'berry-plot') {
            if (!berryFarm || !world.getFarmStatus(3).unlocked) return false;
            if (target.type==='berry-water') { if (!state.refillWater()) return false; notify('Watering can filled!'); }
            else {
                const bed=state.berryGameplay.getPlot(target.id), crop=BERRY_CROP_DEFINITIONS[bed.cropType];
                const before=state.berryStock(crop.id).harvested;
                const action=state.berryGameplay.interact(target.id);
                if (!action) return false;
                if (action === 'water') playWaterEffect(target);
                if (action === 'harvest') {
                    const quantity=state.berryStock(crop.id).harvested-before;
                    if (!before) onDiscovery({key:`crop:${crop.id}`,id:crop.id});
                    onHarvest({id:crop.id,quantity,discovery:!before,completed:false});
                }
                notify(action==='harvest'?`+${crop.yieldPerHarvest} ${crop.name} | Water to regrow`:action==='plant'?`${crop.name} planted!`:`${crop.name} growing!`);
            }
            refresh(); onProgressChange(); return true;
        }
        if (target.type === 'plot' || target.type === 'vegetable-plot') {
            const vegetable = target.type === 'vegetable-plot';
            if (vegetable && !vegetableServices) return false;
            const plot = vegetable
                ? state.vegetableSnapshot().plots.find(p => p.id === target.id)
                : state.getPlot(target.id);
            if (!plot) return false;
            const before = state.snapshot();
            const crop = vegetable ? plot.crop : plot.rarity === 'golden' ? 'goldenCarrot' : 'carrot';
            const beforeCounts = plot.stage === 'mature' ? getLegacyCollectionCounts(state.exportSave()) : null;
            const action = interactWithCrop({ ...plot, id: target.id }, {
                plant: vegetable ? state.plantVegetable : state.plant,
                water: vegetable ? state.waterVegetable : state.waterPlot,
                harvest: vegetable ? state.harvestVegetable : state.harvest
            });
            if (!action) return false;
            const x = target.x - farm.tile.x, z = target.z - farm.tile.z;
            const completed = !before.missionComplete && state.snapshot().missionComplete;
            if (action === 'plant') effects.plant(x, z);
            if (action === 'water') playWaterEffect(target);
            if (action === 'harvest') {
                effects.harvest(x, z, crop);
                if (!vegetable && (crop === 'goldenCarrot' || completed)) effects.celebrate(x, z);
            }
            if (action === 'harvest') {
                const discovery = beforeCounts ? getFirstDiscovery(`crop:${crop}`, beforeCounts, getLegacyCollectionCounts(state.exportSave())) : null;
                if (discovery) {
                    try { onDiscovery(discovery); } catch (error) { console.error('Discovery listener failed', error); }
                }
                try { onHarvest({ id: crop, discovery: Boolean(discovery), completed }); } catch (error) { console.error('Harvest listener failed', error); }
                setText(feedback, '');
                messageRemaining = 0;
            } else if (vegetable) notify('Garden action complete!');
            else if (action === 'plant') notify('Carrot planted!');
            else if (action === 'water') notify(crop === 'goldenCarrot' ? 'A rare golden carrot! Ready in 60 seconds.' : 'Your carrot is growing!');
            refresh();
            onProgressChange();
            return true;
        }
        if (target.type.startsWith('vegetable-')) {
            if (!vegetableServices) return false;
            if (target.type === 'berry-water') return {label:'Refill Water',hint:'Free water refill.',enabled:inventory.water<FARMING_SETTINGS.waterCapacity};
        if (target.type === 'berry-plot') {
            const bed=state.berryGameplay.getPlot(target.id), crop=BERRY_CROP_DEFINITIONS[bed.cropType], stock=state.berryStock(crop.id);
            if (bed.stage==='empty') return {label:`Plant ${crop.name}`,hint:`Seeds: ${stock.seeds}`,enabled:stock.seeds>0};
            if (bed.stage==='planted') return {label:'Water',hint:bed.established?'Water for another harvest':`${crop.name} needs water`,enabled:inventory.water>0};
            if (bed.stage==='mature') return {label:`Harvest ${crop.name}`,hint:`Ready: ${crop.yieldPerHarvest} berries`,enabled:true};
            return {label:'Growing...',hint:`Ready in ${Math.ceil((bed.established?crop.regrowthSeconds:crop.growthSeconds)-bed.elapsed)}s`,enabled:false};
        }
        if (target.type === 'vegetable-shop') return shopUI.open();
            const changed = target.type === 'vegetable-water' && vegetableServices.transact('refill', null, player.position.x, player.position.z) > 0;
            if (changed) { notify('Garden action complete!'); refresh(); onProgressChange(); }
            return changed;
        }
        switch (target.type) {
            case 'seeds':
                notify(`Collected ${state.collectSeeds()} seeds!`);
                break;

            case 'water':
                state.refillWater();
                notify('Watering can filled!');
                break;

            case 'harvest': {
                const earned = state.sellAllCarrots();

                if (earned > 0) {
                    notify(`Sold carrots! +${earned} coins`);
                }

                break;
            }

            case 'shop':
                shopUI.open();
                break;


        }

        refresh();
        onProgressChange();
        return true;
    }

    button.addEventListener('click', interact);

    window.addEventListener('keydown', event => {
        if (
            event.code !== 'KeyE' ||
            event.repeat ||
            !isPlaying()
        ) {
            return;
        }

        event.preventDefault();
        interact();
    });

    function update(delta) {
        if (!isPlaying()) return;

        const elapsed = Number.isFinite(delta)
            ? Math.max(0, Math.min(delta, 0.1))
            : 0;

        state.update(elapsed);
        effects.update(elapsed);

        for (const visual of visuals.values()) {
            if (visual.sparkles.visible) {
                visual.sparkles.rotation.y += elapsed * 1.8;
            }
        }

        if (shopUI.isOpen()) {
            shopUI.refresh();
        }

        if (messageRemaining > 0) {
            messageRemaining -= elapsed;

            if (messageRemaining <= 0) {
                setText(feedback, '');
            }
        }

        refresh();
    }

    refresh();

    return Object.freeze({
        state,
        update,
        interact,
        refresh,
        expansionStatus,
        isShopOpen: shopUI.isOpen,
        closeShop: shopUI.close
    });
}
