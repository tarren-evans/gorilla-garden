import {loseGrowth} from './crop-engine.js';
import {supplyPrice} from './market-price.js';
import {createJefeFacts} from './jefe-facts.js';
import {task,nextTasks,describeQuest,questIcon,journal} from '../ui/quest-guide.js';
import {createQuestTrail} from '../world/quest-trail.js';
import {createFinale,validateFinale,donationMatches,trophy} from './gorilla-finale.js';
import {CLUE_COINS,JUNGLE_CLUES,createJungleClues,validateJungleSave} from './jungle-clues.js';
import {createInventoryBag} from '../ui/inventory-bag.js';
import {createPigPreviewCare} from './pig-preview-care.js';
import {PIG_RESIDENTS,PIG_CARE,getPigResident} from '../data/pig-residents.js';
import {createDairyCare} from './dairy-care.js';
import {DAIRY_RESIDENTS,DAIRY_CARE,getDairyResident} from '../data/dairy-residents.js';
import {createHorseCare,validateHorseSave,STROKES} from './horse-care.js';
import {HORSE_CARE,getHorseResident} from '../data/horse-residents.js';
import {createSheepPreviewCare} from './sheep-preview-care.js';
import {SHEEP_RESIDENTS,SHEEP_CARE,getSheepResident} from '../data/sheep-residents.js';
import {createRabbitGameplay,validateRabbitSave} from './rabbit-gameplay.js';
import {RABBIT_CARE,getRabbitResident} from '../data/rabbit-residents.js';
import { DUCK_RESIDENTS, DUCK_CARE, getDuckResident } from '../data/duck-residents.js';
import { duckStationTargets } from '../world/duck-interactions.js';
import { chickenWaterTargets } from '../world/chicken-yard.js';
import { CHICKEN_RESIDENTS, CHICKEN_CARE, getChickenResident } from '../data/chicken-residents.js';
import { createAnimalCare, validateAnimalSave } from './animal-care.js';
import { orchardFarmLayout } from '../world/orchard-layout.js';
import { ORCHARD_CROP_DEFINITIONS } from '../data/orchard-crops.js';
import { createRenewableFarm, validateRenewableSave, createCropFarm, validateCropFarmSave } from './renewable-farm.js';
import { pumpkinFarmLayout } from '../world/pumpkin-layout.js';
import { PUMPKIN_CROP_DEFINITIONS } from '../data/pumpkin-crops.js';
import { tropicalFarmLayout } from '../world/tropical-layout.js';
import { TROPICAL_CROP_DEFINITIONS } from '../data/tropical-crops.js';
import { berryFarmLayout } from '../world/berry-layout.js';
import { createBerryEconomy } from './berry-economy.js';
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
import { evaluateExpansion, getFarmProgression } from '../data/progression.js';
import {createMarket} from '../ui/market.js';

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

export function rollCarrotRarity() { return 'regular'; }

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
export function validateTropicalSave(data,unlocked=false){
    return validateCropFarmSave(data,{crops:TROPICAL_CROP_DEFINITIONS,plots:tropicalFarmLayout().plots,unlocked,seedCapacity:FARMING_SETTINGS.seedCapacity});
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
export function validateDairySave(data,unlocked=false){
    return validateAnimalSave(data,{residents:DAIRY_RESIDENTS,settings:DAIRY_CARE,unlocked});
}
// Keep objectives, shop eligibility and audit checks on the same counters.
export function farmProgress(state,id,owned=true,nextOwned=false){
    const inventory=state.snapshot();
    const sum=counts=>Object.values(counts).reduce((a,b)=>a+b,0);
    const progress=[
        null,()=>({carrots:inventory.harvested}),
        ()=>({vegetables:Object.values(state.vegetableSnapshot().inventory).reduce((n,v)=>n+v.harvested,0)}),
        ()=>({berries:sum(state.berryCounts())}),()=>({fruit:sum(state.orchardCounts())}),
        ()=>({largeCrops:sum(state.pumpkinCounts())}),()=>({eggs:state.chickenStock().collected}),
        ()=>({duckEggs:state.duckStock().collected}),
        ()=>({carrots:inventory.harvested,rabbitCare:state.rabbitGameplay.stock().completed}),
        ()=>({wool:state.sheepStock().collected}),()=>({pigCare:state.pigStock().collected}),
        ()=>({milk:state.dairyStock().collected}),()=>({horseCare:state.horseStock().collected}),
        ()=>({tropicalFruit:sum(state.tropicalCounts())}),()=>({gorillaClues:state.jungle.count()}),
        ()=>({gorillaVictory:Number(state.finale.earned)})
    ];
    return evaluateExpansion(id,progress[id](),inventory.coins,owned,nextOwned);
}

// Sold units are cumulative. Developer credits can raise the ledger above
// recorded receipts, but recorded receipts must never exceed that ledger.
export function saleReceipts(data){
    const inv=data.inventory;
    let sales=(inv.sold-inv.goldenSold)*ECONOMY_SETTINGS.carrotSalePrice+
        inv.goldenSold*ECONOMY_SETTINGS.goldenCarrotSalePrice;
    for(const [record,crops] of [[data.vegetables,getFarmCrops(2)],[data.berries,Object.values(BERRY_CROP_DEFINITIONS)],
        [data.orchard,Object.values(ORCHARD_CROP_DEFINITIONS)],[data.pumpkin,Object.values(PUMPKIN_CROP_DEFINITIONS)],
        [data.tropical,Object.values(TROPICAL_CROP_DEFINITIONS)]]){
        if(record)for(const c of crops)sales+=record.inventory?.[c.id]?.sold*c.saleValue;
    }
    for(const [record,policy] of [[data.chicken,CHICKEN_CARE],[data.duck,DUCK_CARE],[data.sheep,SHEEP_CARE],
        [data.pig,PIG_CARE],[data.dairy,DAIRY_CARE],[data.horse,HORSE_CARE]]){
        if(record)sales+=record.inventory?.sold*policy.eggSaleValue;
    }
    return sales+(data.rabbit?.sold??0)*RABBIT_CARE.compostSaleValue;
}
export function validateAdventureFarming(data,plotIds,missionTarget=3,testExpansion=false,developer=false){
    const owned=data?.unlockedFarms,farming=data?.farming;
    if(!Array.isArray(owned)||!farming||!owned.length||!owned.every((id,i)=>id===i+1))return false;
    return (testExpansion ? owned.length===2 : owned.length<=15) &&
        validatePigSave(farming.pig,owned.includes(10)) &&
        validateDairySave(farming.dairy,owned.includes(11)) &&
        validateHorseSave(farming.horse,owned.includes(12)) &&
        validateSheepSave(farming.sheep,owned.includes(9)) &&
        validateRabbitSave(farming.rabbit,owned.includes(8)) &&
        validateDuckSave(farming.duck,owned.includes(7)) &&
        validateChickenSave(farming.chicken,owned.includes(6)) &&
        validatePumpkinSave(farming.pumpkin,owned.includes(5)) &&
        validateTropicalSave(farming.tropical,owned.includes(13)) &&
        validateJungleSave(farming.jungle,owned.includes(14)) &&
        validateFinale(farming.finale,owned.includes(15)) &&
        (!owned.includes(15)||developer||farming.jungle.found.length===JUNGLE_CLUES.length) &&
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
    for(const [record,settings,validate] of [[data.sheep,SHEEP_CARE,validateSheepSave],[data.pig,PIG_CARE,validatePigSave],[data.dairy,DAIRY_CARE,validateDairySave],[data.horse,HORSE_CARE,validateHorseSave]]){
        if(record!==undefined&&(!validate(record,true)||!Number.isSafeInteger(record.inventory.sold*settings.eggSaleValue)||record.inventory.sold*settings.eggSaleValue>inventory.totalEarned))return false;
    }
    if(!donationMatches(data))return false;
    if(data.tropical!==undefined){
        if(!validateTropicalSave(data.tropical,true))return false;
        const sales=Object.values(TROPICAL_CROP_DEFINITIONS).reduce((sum,c)=>sum+data.tropical.inventory[c.id].sold*c.saleValue,0);
        if(!Number.isSafeInteger(sales)||sales>inventory.totalEarned)return false;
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

    // Reject an unrepresentable legacy payout before changing any live counters.
    if(data.jungle!==undefined){
        if(!validateJungleSave(data.jungle,true))return false;
        const pending=data.jungle.paid===undefined?data.jungle.found.length*CLUE_COINS:0;
        if(!Number.isSafeInteger(inventory.coins+pending)||
           !Number.isSafeInteger(inventory.totalEarned+pending))return false;
    }
    const receipts=saleReceipts(data)+(data.jungle?.paid??0)*CLUE_COINS;
    if(!Number.isSafeInteger(receipts)||receipts<0||receipts>inventory.totalEarned)return false;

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
    isPigUnlocked = () => false,
    isDairyUnlocked = () => false,
    isHorseUnlocked = () => false,
    isTropicalUnlocked = () => false,
    isJungleUnlocked = () => false,
    isFinaleUnlocked = () => false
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
    const tropicalInventory=Object.fromEntries(Object.keys(TROPICAL_CROP_DEFINITIONS).map(id=>[id,{seeds:0,produce:0,harvested:0,sold:0}]));
    const jungle=createJungleClues(isJungleUnlocked,creditCoins);
    const finale=createFinale(isFinaleUnlocked,berryResources,tropicalInventory.banana);
    const tropicalActive=()=>isTropicalUnlocked()===true;
    const tropicalGameplay=createCropFarm({crops:TROPICAL_CROP_DEFINITIONS,plots:tropicalFarmLayout().plots,inventory:tropicalInventory,resources:berryResources,isUnlocked:tropicalActive,seedCapacity:FARMING_SETTINGS.seedCapacity});
    const tropicalStock=id=>Object.hasOwn(tropicalInventory,id)?{...tropicalInventory[id]}:null;
    const tropicalCounts=()=>Object.fromEntries(Object.entries(tropicalInventory).map(([id,v])=>['crop:'+id,v.harvested]));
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
    const dairyGameplay=createDairyCare({resources:berryResources,isUnlocked:()=>isDairyUnlocked()===true});
    const dairyStock=()=>dairyGameplay.stock();
    const dairyCounts=()=>({'animal:milk':dairyStock().collected});
    const horseGameplay=createHorseCare({resources:berryResources,isUnlocked:()=>isHorseUnlocked()===true});
    const horseStock=()=>horseGameplay.stock();
    const horseCounts=()=>({'animal:horseHair':horseStock().collected});
    function vegetableSnapshot() {
        return {
            inventory: Object.fromEntries(Object.entries(vegetables).map(([id, v]) => [id, { ...v }])),
            plots: [...vegetableBeds].map(([id, v]) => ({ id, ...v }))
        };
    }
    // Shared transaction guards; legacy save counters remain adapters.
    function purchaseSeeds(crop, quantity, held, apply, jefe=false) {
        const regular=getCropSeedCost(crop,quantity);
        const cost=regular&&jefe===true ? supplyPrice(getCropSeedCost(crop,1),true)*quantity : regular;
        if (!cost || coins < cost || held + quantity > FARMING_SETTINGS.seedCapacity || !Number.isSafeInteger(totalSpent + cost)) return false;
        apply(); coins -= cost; totalSpent += cost;
        return true;
    }
    function creditCoins(value, apply) {
        if (!Number.isSafeInteger(value) || value <= 0 || !Number.isSafeInteger(coins + value) || !Number.isSafeInteger(totalEarned + value)) return 0;
        apply(); coins += value; totalEarned += value;
        return value;
    }
    function buyVegetableSeeds(crop, quantity = 1,jefe=false) {
        const v = vegetables[crop];
        return !!v && purchaseSeeds(crop, quantity, v.seeds, () => { v.seeds += quantity; },jefe);
    }
    function sellVegetables(crop, quantity = 1) {
        const v = vegetables[crop];
        const value = getCropSaleValue(crop, quantity);
        if (!v || !value || quantity > v.produce || !Number.isSafeInteger(v.sold + quantity)) return 0;
        return creditCoins(value, () => { v.produce -= quantity; v.sold += quantity; });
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
            if(v.seeds<FARMING_SETTINGS.seedCapacity)v.seeds++;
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
        if (options.seeds && tropicalActive()) for(const stock of Object.values(tropicalInventory)) stock.seeds=FARMING_SETTINGS.seedCapacity;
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

    function exportSave({berryUnlocked=isBerryUnlocked(),orchardUnlocked=orchardActive(),pumpkinUnlocked=pumpkinActive(),chickenUnlocked=chickenActive(),duckUnlocked=duckActive(),rabbitUnlocked=rabbitActive(),sheepUnlocked=isSheepUnlocked()===true,pigUnlocked=isPigUnlocked()===true,dairyUnlocked=isDairyUnlocked()===true,horseUnlocked=isHorseUnlocked()===true,tropicalUnlocked=tropicalActive(),jungleUnlocked=isJungleUnlocked()===true,finaleUnlocked=isFinaleUnlocked()===true}={}) {

        return {
            inventory: snapshot(),
            ...(pigUnlocked?{pig:pigGameplay.snapshot()}:{}),
            ...(dairyUnlocked?{dairy:dairyGameplay.snapshot()}:{}),
            ...(horseUnlocked?{horse:horseGameplay.snapshot()}:{}),
            ...(sheepUnlocked?{sheep:sheepGameplay.snapshot()}:{}),
            ...(rabbitUnlocked?{rabbit:rabbitGameplay.snapshot()}:{}),
            ...(duckUnlocked?{duck:duckGameplay.snapshot()}:{}),
            ...(chickenUnlocked?{chicken:chickenGameplay.snapshot()}:{}),
            ...(pumpkinUnlocked?{pumpkin:{inventory:Object.fromEntries(Object.entries(pumpkinInventory).map(([id,v])=>[id,{...v}])),plots:pumpkinGameplay.snapshot()}}:{}),
            ...(finaleUnlocked?{finale:finale.snapshot()}:{}),
            ...(jungleUnlocked?{jungle:jungle.snapshot()}:{}),
            ...(tropicalUnlocked?{tropical:{inventory:Object.fromEntries(Object.entries(tropicalInventory).map(([id,v])=>[id,{...v}])),plots:tropicalGameplay.snapshot()}}:{}),
            ...(orchardUnlocked ? {orchard:{inventory:Object.fromEntries(Object.entries(orchardInventory).map(([id,v])=>[id,{...v}])),plots:orchardGameplay.snapshot()}} : {}),
            ...(berryUnlocked ? {berries:{inventory:Object.fromEntries(Object.entries(berryResources.berries).map(([id,v])=>[id,{...v}])),plots:berryGameplay.snapshot()}} : {}),
            ...(vegetableBeds.size ? { vegetables: vegetableSnapshot() } : {}),
            plots: [...plots].map(([id, plot]) => ({
                id,
                ...plot
            }))
        };
    }

    function restoreSave(data, offlineSeconds = 0) {
        if(!validatePigSave(data?.pig,isPigUnlocked()===true))return false;
        if(!validateDairySave(data?.dairy,isDairyUnlocked()===true))return false;
        if(!validateHorseSave(data?.horse,isHorseUnlocked()===true))return false;
        if(!validateSheepSave(data?.sheep,isSheepUnlocked()===true))return false;
        if(!validateRabbitSave(data?.rabbit,rabbitActive()))return false;
        if(!validateDuckSave(data?.duck,duckActive()))return false;
        if(!validateChickenSave(data?.chicken,chickenActive()))return false;
        if(!validatePumpkinSave(data?.pumpkin,pumpkinActive()))return false;
        if(!validateFinale(data?.finale,isFinaleUnlocked()))return false;
        if(!validateJungleSave(data?.jungle,isJungleUnlocked()===true))return false;
        if(!validateTropicalSave(data?.tropical,tropicalActive()))return false;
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
                // Retired rare plants keep their fraction of growth on the regular timer.
                elapsed: plot.rarity==='golden' ? plot.elapsed / (FARMING_SETTINGS.goldenGrowthSeconds / FARMING_SETTINGS.growthSeconds) : plot.elapsed,
                rarity: plot.rarity==='golden' ? 'regular' : plot.rarity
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
        if (!tropicalGameplay.restore(data.tropical)) return false;
        if(!finale.restore(data.finale))return false;
        if (!jungle.restore(data.jungle))return false;
        if (!chickenGameplay.restore(data.chicken)) return false;
        if (!duckGameplay.restore(data.duck)) return false;
        if (!rabbitGameplay.restore(data.rabbit)) return false;
        if (!sheepGameplay.restore(data.sheep)) return false;
        if (!pigGameplay.restore(data.pig)) return false;
        if (!dairyGameplay.restore(data.dairy)) return false;
        if (!horseGameplay.restore(data.horse)) return false;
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

    function buySeeds(quantity,jefe=false) {
        if (!getSeedOffer(quantity)) return false;
        return purchaseSeeds('carrot', quantity, seeds, () => { seeds += quantity; },jefe);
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
        return creditCoins(regularValue + goldenValue, () => {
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

    function update(delta,bonus={plants:1,animals:1}) {
        if (!Number.isFinite(delta) || delta <= 0) return;
        berryGameplay.advance(delta*bonus.plants);
        orchardGameplay.advance(delta*bonus.plants);
        pumpkinGameplay.advance(delta*bonus.plants);
        tropicalGameplay.advance(delta*bonus.plants);
        finale.advance(delta);
        chickenGameplay.advance(delta*bonus.animals);
        duckGameplay.advance(delta*bonus.animals);
        rabbitGameplay.advance(delta*bonus.animals);
        sheepGameplay.advance(delta*bonus.animals);
        pigGameplay.advance(delta*bonus.animals);
        dairyGameplay.advance(delta*bonus.animals);
        horseGameplay.advance(delta*bonus.animals);
        for (const bed of vegetableBeds.values()) advanceCrop(bed, getCropDefinition(bed.crop).growthSeconds, delta*bonus.plants);
        for (const plot of plots.values()) advanceCrop(plot, getCropGrowthSeconds(plot.rarity), delta*bonus.plants);
    }

    function harvest(id) {
        return harvestCrop(plots.get(id), plot => {
            carrots++;
            harvested++;
            if(seeds<FARMING_SETTINGS.seedCapacity)seeds++;
            return true;
        }, plot => { plot.rarity = null; });
    }

    const adapters={'berry-plot':berryGameplay,'orchard-plot':orchardGameplay,'pumpkin-plot':pumpkinGameplay,'tropical-plot':tropicalGameplay,'rabbit-plot':rabbitGameplay};
    function annual(t){return t.type==='plot'?plots.get(t.id):t.type==='vegetable-plot'?vegetableBeds.get(t.id):null;}
    function atRisk(t){
        const bed=annual(t)??adapters[t.type]?.getPlot(t.id);
        return ['sprout','growing','mature'].includes(bed?.stage);
    }
    function hasCrop(t){
        const bed=annual(t)??adapters[t.type]?.getPlot(t.id);
        return !!bed&&bed.stage!=='empty';
    }
    function replant(t){
        if(t.type==='plot')return plant(t.id);
        if(t.type==='vegetable-plot')return plantVegetable(t.id);
        const adapter=adapters[t.type];
        // Renewables keep their rootstock while the uprooted plant is out of the bed.
        return adapter?.getPlot(t.id)?.stage==='planted'||adapter?.plant(t.id);
    }
    function scorch(t){
        if(adapters[t.type])return adapters[t.type].scorch(t.id);
        const bed=annual(t);
        if(!loseGrowth(bed))return false;
        bed.stage='empty';
        if(t.type==='plot'){
            bed.rarity=null;
            seeds=Math.min(seeds+1,FARMING_SETTINGS.seedCapacity);
        }else{
            const v=vegetables[bed.crop];
            v.seeds=Math.min(v.seeds+1,FARMING_SETTINGS.seedCapacity);
        }
        return true;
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
        friendGift(dogs,name){
            if(!dogs.waiting(name)||dogs.nearest()!==name)return 0;
            return creditCoins(5,()=>dogs.discover(name));
        },
        buySeeds,
        spendExpansion,
        sellCarrots,
        sellGoldenCarrots,
        sellAllCarrots,
        addSplash(){water=Math.min(FARMING_SETTINGS.waterCapacity,water+1);},
        refillWater,
        plant,
        rain(skip=()=>false){
            let count=0;
            for(const beds of [plots,vegetableBeds])for(const plot of beds.values())if(waterCrop(plot,1))count++;
            for(const [type,farm] of Object.entries(adapters))count+=farm.rain(id=>skip({type,id}));
            return count;
        },
        waterPlot,
        update,
        harvest,
        atRisk,hasCrop,scorch,replant,depositCarrots,
        developerTick,
        berryGameplay, enableBerryPreview, berryStock, berryEconomy, berryCounts,
        orchardGameplay, orchardStock, orchardCounts,
        pumpkinGameplay, pumpkinStock, pumpkinCounts,
        tropicalGameplay, tropicalStock, tropicalCounts, jungle, finale,
        chickenGameplay, chickenStock, chickenCounts,
        duckGameplay, duckStock, duckCounts, rabbitGameplay, rabbitCounts, sheepGameplay, sheepStock, sheepCounts, pigGameplay, pigStock, pigCounts, dairyGameplay, dairyStock, dairyCounts, horseGameplay, horseStock, horseCounts,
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
    chase,
    getView=()=>null,
    getBook=()=>null,weather=null,
    cue=()=>{},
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
        () => !!world.getLoadedFarm(10) && world.getFarmStatus(10).unlocked,
        () => !!world.getLoadedFarm(11) && world.getFarmStatus(11).unlocked,
        () => !!world.getLoadedFarm(12) && world.getFarmStatus(12).unlocked,
        () => !!world.getLoadedFarm(13) && world.getFarmStatus(13).unlocked,
        () => !!world.getLoadedFarm(14) && world.getFarmStatus(14).unlocked,
        () => !!world.getLoadedFarm(15) && world.getFarmStatus(15).unlocked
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
    function attachPumpkinFarm(){
        if(pumpkinFarm || !world.getLoadedFarm(5))return;
        pumpkinFarm=world.getLoadedFarm(5);
        const {tile,level}=pumpkinFarm;
        targets.push(...pumpkinFarm.garden.plots.map(plot=>({type:'pumpkin-plot',id:plot.id,x:plot.x+tile.x,z:plot.z+tile.z,range:FARMING_SETTINGS.plotRange})),
            {type:'pumpkin-shop',id:'pumpkin-shop',x:tile.x+level.stations.shop.x,z:tile.z+level.stations.shop.z,range:FARMING_SETTINGS.stationRange},
            {type:'pumpkin-water',id:'pumpkin-water',x:tile.x+level.stations.water.x,z:tile.z+level.stations.water.z+2,range:FARMING_SETTINGS.stationRange});
    }
    attachPumpkinFarm();
    let finalFarm=null,trail=null;
    let jungleFarm=null;
    function attachJungleFarm(){
        if(jungleFarm||!world.getFarmStatus(14).unlocked)return;
        jungleFarm=world.getLoadedFarm(14);
        if(!jungleFarm)return;
        const {tile}=jungleFarm;
        for(const c of JUNGLE_CLUES)targets.push({type:'jungle-clue',id:c.id,x:tile.x+c.x,z:tile.z+c.z,range:2.35});
        for(const t of [-3,3,6])targets.push({type:'jungle-clue',id:'prints',x:tile.x-7+.37*t,z:tile.z+4.7-.92*t,range:2});
        targets.push({type:'jungle-board',id:'jungle-board',x:tile.x-7.8,z:tile.z-2.8,range:2.4});
    }
    const jungleOpen=()=>!!jungleFarm&&world.getFarmStatus(14).unlocked;
    let tropicalFarm=null;
    function attachTropicalFarm(){
        if(tropicalFarm || !world.getLoadedFarm(13))return;
        tropicalFarm=world.getLoadedFarm(13);
        const {tile,level}=tropicalFarm;
        targets.push(...tropicalFarm.garden.plots.map(plot=>({type:'tropical-plot',id:plot.id,x:plot.x+tile.x,z:plot.z+tile.z,range:FARMING_SETTINGS.plotRange})),
            {type:'tropical-shop',id:'tropical-shop',x:tile.x+level.stations.shop.x,z:tile.z+level.stations.shop.z,range:FARMING_SETTINGS.stationRange},
            {type:'tropical-water',id:'tropical-water',x:tile.x+level.stations.water.x,z:tile.z+level.stations.water.z+2,range:FARMING_SETTINGS.stationRange});
    }
    attachTropicalFarm();
    let chickenFarm=null;
    const chickenActive=()=>!!chickenFarm&&world.getFarmStatus(6).unlocked===true;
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
    let dairyFarm=null;
    const dairyActive=()=>!!dairyFarm&&world.getFarmStatus(11).unlocked===true;
    function attachDairyFarm(){
        if(dairyFarm||!world.getLoadedFarm(11)||!world.getFarmStatus(11).unlocked)return;
        dairyFarm=world.getLoadedFarm(11);
        const {tile,layout}=dairyFarm;
        const add=(type,p)=>targets.push({type,id:type,x:tile.x+p.x,z:tile.z+p.z,range:FARMING_SETTINGS.stationRange});
        for(const id of ['shop','shelter','feeder'])add('dairy-'+id,layout.approaches[id]);
        const w=layout.structures.find(s=>s.id==='dairy-water');
        for(const [x,z] of [[0,-1.6],[0,1.6],[-1.8,0],[1.8,0]])add('dairy-water',{x:w.x+x,z:w.z+z});
    }
    const dairyTarget=stage=>state.dairyGameplay.getResidents().find(r=>r.stage===stage)??null;
    function brushPrompt(r){
        const done=state.horseGameplay.progress(r.id);
        return {label:'Brush '+getHorseResident(r.id).name+' ('+done+'/'+STROKES+')',hint:'Tap Brush to gather a horse hair bundle.',enabled:true};
    }
    let horseFarm=null;
    const horseActive=()=>!!horseFarm&&world.getFarmStatus(12).unlocked===true;
    function attachHorseFarm(){
        if(horseFarm||!world.getLoadedFarm(12)||!world.getFarmStatus(12).unlocked)return;
        horseFarm=world.getLoadedFarm(12);
        const {tile,layout}=horseFarm;
        const add=(type,p)=>targets.push({type,id:type,x:tile.x+p.x,z:tile.z+p.z,range:FARMING_SETTINGS.stationRange});
        for(const id of ['shop','shelter','feeder'])add('horse-'+id,layout.approaches[id]);
        const w=layout.structures.find(s=>s.id==='horse-water');
        for(const [x,z] of [[0,-1.6],[0,1.6],[-1.8,0],[1.8,0]])add('horse-water',{x:w.x+x,z:w.z+z});
    }
    const horseTarget=stage=>{
        const matches=state.horseGameplay.getResidents().filter(r=>r.stage===stage);
        return matches.find(r=>state.horseGameplay.progress(r.id)>0)??matches[0]??null;
    };
    function persistChange(change){
        const before=state.exportSave();
        const result=change();
        if(result && onProgressChange()===false){
            state.restoreSave(before);
            notify('Could not save. Try again.');
            return false;
        }
        return result;
    }
    const carrotVisuals=createCarrotVisualFactory();
    const visuals=new Map(plots.map(plot=>[plot.id,carrotVisuals.createCrop(plot)]));

    const hud = document.createElement('section');
    hud.className = 'farming-hud';

    const inventoryItems = [
        ['farm-seeds', 'carrotSeed'], ['farm-water', 'water'],
        ['farm-carrots', 'carrot'], ['farm-golden-carrots', 'goldenCarrot'],
        ...getFarmCrops(2).concat(Object.values(BERRY_CROP_DEFINITIONS), Object.values(ORCHARD_CROP_DEFINITIONS), Object.values(PUMPKIN_CROP_DEFINITIONS), Object.values(TROPICAL_CROP_DEFINITIONS)).flatMap(crop => [[`farm-${crop.id}-seeds`, `${crop.id}Seed`], [`farm-${crop.id}-produce`, crop.id]])
        ,['farm-chicken-feed','chickenFeed'],['farm-eggs','egg'],['farm-duck-feed','duckFeed'],['farm-duck-eggs','duckEgg'],['farm-rabbit-compost','rabbitCompost'],['farm-sheep-feed','sheepFeed'],['farm-sheep-wool','wool'],['farm-pig-feed','pigFeed'],['farm-pig-compost','pigCompost'],['farm-dairy-feed','dairyFeed'],['farm-dairy-milk','milk'],['farm-horse-feed','horseFeed'],['farm-horse-hair','horseHair']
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
    const bag=createInventoryBag(hud,inventoryItems,inventorySlots,onShopChange,()=>jungleOpen()?state.jungle:null,()=>state.finale.earned,()=>journal(state.finale,state.snapshot().water,world));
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
    const questPicture=document.createElement('span');
    questPicture.className='quest-picture';questPicture.hidden=true;
    const compass=document.createElement('span');
    compass.className='quest-compass';compass.hidden=true;
    compass.innerHTML='<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path d="M16 2L30 24L16 19L2 24Z" fill="#ffe25c" stroke="#52341d" stroke-width="2" stroke-linejoin="round"/></svg>';
    missionTitle?.before(questPicture,compass);
    const coinBadge = app.querySelector('.level-badge');
    const creditCount = coinBadge.querySelector('.credit-count');

    function expansionStatus(farmId=null){
        // Local crates always show the next farm in their own sequence.
        const id=farmId??Math.min(13,world.getLoadedFarmIds().length);
        return farmProgress(state,id,world.getFarmStatus(id).unlocked,world.getFarmStatus(id+1).unlocked);
    }

    function marketKind(target){
        if(target===merchant)return 'jefe';
        if(target?.type==='shop')return 'store';
        if(target?.type.endsWith('-shop'))return 'crate';
        return null;
    }
    const shopUI=createMarket({
        app,state,world,progress:expansionStatus,fact:id=>nextFact(id),
        near:(mode,id)=>isPlaying()&&marketKind(currentTarget())===mode&&world.getCurrentFarm()?.id===id,
        persist:change=>testVegetables?change():persistChange(change),
        expand(id){
            const status=expansionStatus(id);
            if(!status.eligible||!onExpansionPurchase(status,state))return false;
            effects.celebrate(player.position.x,player.position.z);
            notify(world.getFarmStatus(status.nextFarmId).definition.name+' is open!'+(id<13?' Starter supplies are in your bag.':''));
            return true;
        },
        onChange(open){onShopChange(open);refresh();}
    });


    let messageRemaining = 0;

    function setText(element, text) {
        if (element.textContent !== text) {
            element.textContent = text;
        }
    }

    function notify(message) {
        if(/watered|growing|refill|watering can filled/i.test(message))cue('water');
        else if(/plant|seed/i.test(message))cue('crop');
        else if(/along|joined you/i.test(message))cue('pet');
        setText(feedback, message);
        messageRemaining = 3;
    }

    chase?.bindCrops?.(state,targets,onProgressChange);
    const nextFact=createJefeFacts();
    const merchant={type:'jefe'};
    function currentTarget() {
        const special=getBook()?.nearby();
        if(special)return special;
        if(world.playground?.nearby())return world.playground.target;
        if(world.isAtHome?.()||world.dogs?.waiting?.(world.dogs.nearest()))return null;
        // Birds roam: use their current positions, not their initial site coordinates.
        // Station actions take priority if a bird wanders near a service counter.
        if(trail&&!world.sheltered){
            const ids=nextTasks(state.finale,state.snapshot().water);
            const active=ids.filter(id=>id!=='wait').map(id=>trail.target(id));
            const near=findInteraction(active,player.position.x,player.position.z);
            if(near)return near;
        }
        const staticTarget=findInteraction(targets,player.position.x,player.position.z);
        if(world.sheltered)return staticTarget??(world.jefe?.nearby()?merchant:null);
        if(staticTarget?.type.startsWith('pig-'))return pigActive()?staticTarget:null;
        if(staticTarget?.type.startsWith('dairy-'))return dairyActive()?staticTarget:null;
        if(staticTarget?.type.startsWith('horse-'))return horseActive()?staticTarget:null;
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
        const cows=dairyActive()?[...dairyFarm.residents.values()].filter(r=>!r.resting&&r.group.position.z>-6.0).map(r=>({type:'dairy-care',id:r.site.id,x:dairyFarm.tile.x+r.group.position.x,z:dairyFarm.tile.z+r.group.position.z,range:1.8})):[];
        const horses=horseActive()?[...horseFarm.residents.values()].filter(r=>!r.resting&&r.group.position.z>-6.0).map(r=>({type:'horse-care',id:r.site.id,x:horseFarm.tile.x+r.group.position.x,z:horseFarm.tile.z+r.group.position.z,range:1.8})):[];
        return findInteraction(
            [...targets,...birds,...ducks,...rabbits,...sheep,...pigs,...cows,...horses],
            player.position.x,
            player.position.z
        ) ?? (world.jefe?.nearby() ? merchant : null);
    }

    function gateStatus(){
        return evaluateExpansion(14,{gorillaClues:state.jungle.count()},state.snapshot().coins,jungleOpen(),world.getFarmStatus(15).unlocked);
    }
    function questAction(target){
        if(!finalFarm||!target)return null;
        const f=state.finale,water=state.snapshot().water;
        if(target.type==='finale-refill')return water<FARMING_SETTINGS.waterCapacity?'refill':null;
        if(target.id==='gorilla'&&f.earned)return 'visit';
        return nextTasks(f,water).find(id=>id!=='wait'&&trail.target(id)===target);
    }
    const walkHint=globalThis.matchMedia?.('(any-pointer: coarse)').matches
        ? 'Drag the joystick to walk.' : 'Use the arrow keys or WASD to walk.';
    function lookingForRue(){
        return !world.sheltered&&world.dogs?.waiting?.('Rue') && (world.isAtHome?.() ||
            (world.getCurrentFarm()?.id===1 && player.position.z < -7));
    }
    function seedHint(count){
        return count?'Seeds in bag: '+count:'Get seeds from Jefe or the General Store.';
    }
    const resting=t=>world.sheltered&&t&&(/-(care|feeder|shelter|hutch|nests)$/.test(t.type)||t.type==='finale-friend');
    function describe(target) {
        if(resting(target))return {label:'Sleeping',hint:'Everyone is safe. Come back in the morning!',enabled:false};
        if(!target&&world.sheltered&&!world.homestead?.userData.house?.inside(player.position))return {label:'Explore',hint:'Animals are tucked in. Head inside to sleep!',enabled:false};
        if(chase?.burning?.(target))return {label:'Put out fire',hint:'One splash saves this farm!',enabled:true};
        if(chase?.blocked(target))return {label:'Replant',hint:'Plant again to fix this bed.',enabled:true};
        if(target?.type==="book")return target;
        if(target?.type==="play")return world.playground.describe();
        if(target===merchant)return {label:'Talk to Jefe',hint:'Farm facts and cheaper supplies!',enabled:true};
        if(marketKind(target)==='crate')return {label:'Selling crate',hint:'Sell your goods or open the next farm.',enabled:true};
        if(!target && world.dogs){
            const name=world.dogs.nearest();
            if(name&&world.dogs.waiting?.(name))return {label:'Meet '+name,hint:'Say hello for 5 coins!',enabled:true};
            if(name)return {label:'Walk '+name,hint:'Take '+name+' along!',enabled:true};
            if(lookingForRue()&&!world.dogs.walking)return {label:'Explore',hint:document.body?.dataset?.interact?'Move the left stick to walk. Click it to run.':walkHint,enabled:false};
            if(world.dogs.walking)return {label:'End walk',hint:'Send '+world.dogs.walking+' back to the yard.',enabled:true};
        }
        if(world.homestead?.userData.house?.inside(player.position))return {label:'Explore',hint:'Walk close to the furniture to use it.',enabled:false};
        if(world.isAtHome?.())return {label:'Explore',hint:player.position.z<-39?'Walk up to a dog to say hello.':'The farmhouse is uphill. The garden is across the bridge.',enabled:false};
        if(finalFarm&&(target?.type.startsWith('finale-')||world.getCurrentFarm()?.id===15)){
            const id=questAction(target);
            if(id)return {...task(id),enabled:true};
            if(target?.type==='finale-refill')return {label:'Full',hint:'Your watering can is full!',enabled:false};
            if(state.finale.earned)return {label:'Explore',hint:'Visit your gorilla friend.',enabled:false};
            if(state.finale.wait)return {label:'Growing',hint:'Watch the little leaves!',enabled:false};
            return {label:'Explore',hint:'Follow the gold arrows to the diamond.',enabled:false};
        }
        if(jungleOpen()&&world.getCurrentFarm()?.id===14){
            const next=state.jungle.next();
            if(!target)return {label:'Explore',hint:next?'Find a gold diamond and inspect the clue.':'All clues found! Check the sign.',enabled:false};
            if(target.type==='jungle-board'&&!next&&!gateStatus().alreadyUnlocked)return {label:'Open gate',hint:!gateStatus().eligible?'Sell fruit for '+(gateStatus().cost-state.snapshot().coins)+' more coins.':'Spend '+gateStatus().cost+' coins to open Gorilla’s Garden.',enabled:gateStatus().eligible};
            if(target.type==='jungle-board')return {label:next?'Get a hint':'Read sign',hint:next?'Look for signs of the gorilla.':'The east gate is open.',enabled:true};
            if(target.type==='jungle-clue'){
                const clue=JUNGLE_CLUES.find(c=>c.id===target.id);
                const found=state.jungle.has(target.id);
                return {label:found?'Read again':'Inspect clue',hint:found?clue.name+' (found)':clue.name,enabled:true};
            }
        }
        if (!target) {
            return {
                label: 'Explore',
                hint: world.getCurrentFarm()?.id>1?'Visit a selling crate or talk to Jefe.':'Walk to a garden bed or the General Store.',
                enabled: false
            };
        }

        const inventory = state.snapshot();

        if(target.type.startsWith('pig-')){
            if(!pigActive())return {label:'Explore',hint:'Pig Farm is locked.',enabled:false};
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
            return {label:'Care for '+name,hint:stock.feed<1?'Get pig feed from Jefe or Farm 1.':inventory.water<1?'Refill your watering can.':'Uses 1 feed and 1 water.',enabled:stock.feed>=1&&inventory.water>=1};
        }
        if(target.type.startsWith('dairy-')){
            if(!dairyActive())return {label:'Explore',hint:'Dairy Farm is locked.',enabled:false};
            if(target.type==='dairy-water')return {label:'Refill Water',hint:'Free water refill.',enabled:inventory.water<FARMING_SETTINGS.waterCapacity};
            if(target.type==='dairy-shelter'){
                const r=dairyTarget('ready');
                return {label:r?'Collect '+getDairyResident(r.id).name+"'s Milk":'Check Barn',hint:r?'Milk is ready!':'Care for cows to produce milk.',enabled:!!r};
            }
            const r=target.type==='dairy-care'?state.dairyGameplay.getResident(target.id):dairyTarget('waiting');
            if(!r)return {label:'Cows cared for',hint:'Wait for milk at the barn.',enabled:false};
            const name=getDairyResident(r.id).name;
            if(r.stage==='ready')return {label:'Collect '+name+"'s Milk",hint:'Collect 1 milk.',enabled:true};
            if(r.stage==='growing')return {label:name+' is cared for',hint:'Milk ready in '+Math.ceil(DAIRY_CARE.cycleSeconds-r.elapsed)+'s',enabled:false};
            const stock=state.dairyStock();
            return {label:'Care for '+name,hint:stock.feed<1?'Get dairy feed from Jefe or Farm 1.':inventory.water<1?'Refill your watering can.':'Uses 1 feed and 1 water.',enabled:stock.feed>=1&&inventory.water>=1};
        }
        if(target.type.startsWith('horse-')){
            if(!horseActive())return {label:'Explore',hint:'Horse Ranch is locked.',enabled:false};
            if(target.type==='horse-water')return {label:'Refill Water',hint:'Free water refill.',enabled:inventory.water<FARMING_SETTINGS.waterCapacity};
            if(target.type==='horse-shelter'){
                const r=horseTarget('ready');
                return r?brushPrompt(r):{label:'Check Stable',hint:'Feed and water a horse to start.',enabled:false};
            }
            const r=target.type==='horse-care'?state.horseGameplay.getResident(target.id):horseTarget('waiting');
            if(!r)return {label:'Horses cared for',hint:'Watch for the BRUSH sign.',enabled:false};
            const name=getHorseResident(r.id).name;
            if(r.stage==='ready')return brushPrompt(r);
            if(r.stage==='growing')return {label:name+' is cared for',hint:'Brush ready in '+Math.ceil(HORSE_CARE.cycleSeconds-r.elapsed)+'s',enabled:false};
            const stock=state.horseStock();
            return {label:'Care for '+name,hint:stock.feed<1?'Get horse feed from Jefe or Farm 1.':inventory.water<1?'Refill your watering can.':'Uses 1 feed and 1 water.',enabled:stock.feed>=1&&inventory.water>=1};
        }
        if(target.type.startsWith('sheep-')){
            if(!sheepActive())return {label:'Explore',hint:'Sheep Meadow is locked.',enabled:false};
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
            return {label:'Care for '+name,hint:stock.feed<1?'Get sheep feed from Jefe or Farm 1.':inventory.water<1?'Refill your watering can.':'Uses 1 feed and 1 water.',enabled:stock.feed>=1&&inventory.water>=1};
        }
        if(target.type.startsWith('rabbit-')){
            if(!rabbitActive())return {label:'Explore',hint:'Rabbit Garden is locked.',enabled:false};
            if(target.type==='rabbit-water')return {label:'Refill Water',hint:'Free water refill.',enabled:inventory.water<FARMING_SETTINGS.waterCapacity};
            if(target.type==='rabbit-plot'){
                const bed=state.rabbitGameplay.getPlot(target.id);
                if(!bed)return {label:'Explore',hint:'Carrot bed unavailable.',enabled:false};
                if(bed.stage==='empty')return {label:'Plant Carrot',hint:seedHint(inventory.seeds),enabled:inventory.seeds>0};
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
            return {label:'Care for '+name,hint:stock.feed<1?'Get duck feed from Jefe or Farm 1.':inventory.water<1?'Refill your watering can.':'Uses 1 feed and 1 water.',enabled:stock.feed>=DUCK_CARE.feedPerCycle&&inventory.water>=DUCK_CARE.waterPerCycle};
        }
        if(target.type.startsWith('chicken-')){
            if(!chickenActive())return {label:'Explore',hint:'Chicken Farm is locked.',enabled:false};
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
            return {label:'Care for '+name,hint:stock.feed<1?'Get chicken feed from Jefe or Farm 1.':inventory.water<1?'Refill your watering can.':'Uses 1 feed and 1 water.',enabled:stock.feed>=CHICKEN_CARE.feedPerCycle&&inventory.water>=CHICKEN_CARE.waterPerCycle};
        }
        if(target.type==='pumpkin-water')return {label:'Refill Water',hint:'Free water refill.',enabled:!!pumpkinFarm && inventory.water<FARMING_SETTINGS.waterCapacity};
        if(target.type==='pumpkin-plot'){
            const bed=state.pumpkinGameplay.getPlot(target.id),crop=PUMPKIN_CROP_DEFINITIONS[bed.cropType],stock=state.pumpkinStock(crop.id);
            if(bed.stage==='empty')return {label:'Plant '+crop.name,hint:seedHint(stock.seeds),enabled:stock.seeds>0};
            if(bed.stage==='planted')return {label:'Water',hint:crop.name+' needs water',enabled:inventory.water>0};
            if(bed.stage==='mature')return {label:'Harvest '+crop.name,hint:'Ready: '+crop.yieldPerHarvest+' produce',enabled:true};
            return {label:'Growing...',hint:'Ready in '+Math.ceil(crop.growthSeconds-bed.elapsed)+'s',enabled:false};
        }
        if(target.type==='tropical-water')return {label:'Refill Water',hint:'Free water refill.',enabled:!!tropicalFarm && inventory.water<FARMING_SETTINGS.waterCapacity};
        if(target.type==='tropical-plot'){
            const bed=state.tropicalGameplay.getPlot(target.id),crop=TROPICAL_CROP_DEFINITIONS[bed.cropType],stock=state.tropicalStock(crop.id);
            if(bed.stage==='empty')return {label:'Plant '+crop.name,hint:seedHint(stock.seeds),enabled:stock.seeds>0};
            if(bed.stage==='planted')return {label:'Water',hint:crop.name+' needs water',enabled:inventory.water>0};
            if(bed.stage==='mature')return {label:'Harvest '+crop.name,hint:'Ready: '+crop.yieldPerHarvest+' produce',enabled:true};
            return {label:'Growing...',hint:'Ready in '+Math.ceil((bed.established?crop.regrowthSeconds:crop.growthSeconds)-bed.elapsed)+'s',enabled:false};
        }
        if (target.type === 'orchard-water') return {label:'Refill Water',hint:'Free water refill.',enabled:!!orchardFarm && inventory.water<FARMING_SETTINGS.waterCapacity};
        if (target.type === 'orchard-plot') {
            const bed=state.orchardGameplay.getPlot(target.id), crop=ORCHARD_CROP_DEFINITIONS[bed.cropType], stock=state.orchardStock(crop.id);
            if (bed.stage==='empty') return {label:`Plant ${crop.name}`,hint:seedHint(stock.seeds),enabled:stock.seeds>0};
            if (bed.stage==='planted') return {label:'Water',hint:bed.established?'Water for another harvest':`${crop.name} needs water`,enabled:inventory.water>0};
            if (bed.stage==='mature') return {label:`Harvest ${crop.name}`,hint:`Ready: ${crop.yieldPerHarvest} fruit`,enabled:true};
            return {label:'Growing...',hint:`Ready in ${Math.ceil((bed.established?crop.regrowthSeconds:crop.growthSeconds)-bed.elapsed)}s`,enabled:false};
        }
        if (target.type === 'berry-water') return {label:'Refill Water',hint:'Free water refill.',enabled:inventory.water<FARMING_SETTINGS.waterCapacity};
        if (target.type === 'berry-plot') {
            const bed=state.berryGameplay.getPlot(target.id), crop=BERRY_CROP_DEFINITIONS[bed.cropType], stock=state.berryStock(crop.id);
            if (bed.stage==='empty') return {label:`Plant ${crop.name}`,hint:seedHint(stock.seeds),enabled:stock.seeds>0};
            if (bed.stage==='planted') return {label:'Water',hint:bed.established?'Water for another harvest':`${crop.name} needs water`,enabled:inventory.water>0};
            if (bed.stage==='mature') return {label:`Harvest ${crop.name}`,hint:`Ready: ${crop.yieldPerHarvest} berries`,enabled:true};
            return {label:'Growing...',hint:`Ready in ${Math.ceil((bed.established?crop.regrowthSeconds:crop.growthSeconds)-bed.elapsed)}s`,enabled:false};
        }
        if (target.type === 'vegetable-water') return { label: 'Refill Water', hint: 'Free water refill.', enabled: inventory.water < FARMING_SETTINGS.waterCapacity };
        if (target.type === 'vegetable-plot') {
            const data = state.vegetableSnapshot();
            const bed = data.plots.find(p => p.id === target.id);
            const crop = getCropDefinition(bed.crop);
            if (bed.stage === 'empty') return { label: `Plant ${crop.name}`, hint: seedHint(data.inventory[bed.crop].seeds), enabled: data.inventory[bed.crop].seeds > 0 };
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
                    label: 'General Store',
                    hint: 'Buy supplies or sell goods from your farms.',
                    enabled: true
                };

            case 'plot': {
                const plot = state.getPlot(target.id);

                switch (plot.stage) {
                    case 'empty':
                        return {
                            label: 'Plant Carrot',
                            hint: inventory.seeds > 0
                                ? 'Plant a carrot seed here.'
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
                            hint: 'Your carrot is ready!',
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
        const current=world.getCurrentFarm();
        if(current&&current.id<=5)setText(missionTitle,current.definition.name);

        updateInventoryItem('farm-seeds', inventory.seeds);
        updateInventoryItem('farm-water', `${inventory.water}/${FARMING_SETTINGS.waterCapacity}`);
        updateInventoryItem('farm-carrots', inventory.carrots);
        updateInventoryItem('farm-golden-carrots', inventory.goldenCarrots,inventory.goldenCarrots>0);

        setText(creditCount, String(inventory.coins));
        coinBadge.setAttribute('aria-label', `Level ${farm.id}, ${inventory.coins} CamCamCredits`);
        const levelLabel = `LEVEL ${farm.id} `;
        if (coinBadge.firstChild.textContent !== levelLabel) coinBadge.firstChild.textContent = levelLabel;

        if(current&&current.id<=5){
            const status=expansionStatus(current.id),objective=status.objectives[0];
            const next=world.getFarmStatus(current.id+1).definition.name;
            setText(missionDescription,status.alreadyUnlocked?next+' is open!':status.eligible?(current.id===1?'Open the gate at the General Store!':'Open the gate at the selling crate!'):objective.label);
            setText(missionProgress,status.alreadyUnlocked?'Coins: '+inventory.coins:
                objective.current+'/'+objective.target+' | Coins: '+inventory.coins+'/'+status.cost);
        }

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
        }
        attachPumpkinFarm();
        if(pumpkinFarm){
            pumpkinFarm.updatePumpkinVisuals(state.pumpkinGameplay);
            for(const crop of Object.values(PUMPKIN_CROP_DEFINITIONS)){
                const stock=state.pumpkinStock(crop.id);
                updateInventoryItem('farm-'+crop.id+'-seeds',stock.seeds);
                updateInventoryItem('farm-'+crop.id+'-produce',stock.produce);
            }
        }
        attachChickenFarm();
        const chickenOpen=chickenActive(),chickenStock=state.chickenStock();
        updateInventoryItem('farm-chicken-feed',chickenStock.feed,chickenOpen);
        updateInventoryItem('farm-eggs',chickenStock.produce,chickenOpen);
        if(chickenOpen){
            const flock=state.chickenGameplay.getResidents();
            for(const r of flock)chickenFarm.setNestReady(r.id,r.stage==='ready');
            if(current?.id===6){
                if(missionTitle)setText(missionTitle,'Chicken Farm');
                setText(missionDescription,'Care for your six chickens!');
                setText(missionProgress,'Cared for: '+flock.filter(r=>r.stage!=='waiting').length+'/6 | Eggs ready: '+flock.filter(r=>r.stage==='ready').length+' | Eggs: '+chickenStock.collected+'/20 | Coins: '+inventory.coins+'/'+getFarmProgression(current.id).cost);
            }
        }
        attachDuckFarm();
        const duckOpen=duckActive(),duckStock=state.duckStock();
        updateInventoryItem('farm-duck-feed',duckStock.feed,duckOpen);
        updateInventoryItem('farm-duck-eggs',duckStock.produce,duckOpen);
        if(duckOpen){
            const flock=state.duckGameplay.getResidents();
            for(const r of flock)duckFarm.setNestReady(r.id,r.stage==='ready');
            if(current?.id===7){
                if(missionTitle)setText(missionTitle,'Duck Pond');
                setText(missionDescription,'Care for your six ducks!');
                setText(missionProgress,'Cared for: '+flock.filter(r=>r.stage!=='waiting').length+'/6 | Eggs ready: '+flock.filter(r=>r.stage==='ready').length+' | Duck eggs: '+duckStock.collected+'/25 | Coins: '+inventory.coins+'/'+getFarmProgression(current.id).cost+(world.getFarmStatus(8).unlocked?' | Rabbit Garden open!':''));
            }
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
            if(current?.id===8){
                if(missionTitle)setText(missionTitle,'Rabbit Garden');
                setText(missionDescription,ready>0?'Compost ready! '+ready+' at the hutch.':'Grow carrots and care for your rabbits!');
                setText(missionProgress,'Carrots: '+inventory.harvested+'/20 | Care: '+rs.completed+'/10 | Coins: '+inventory.coins+'/'+getFarmProgression(current.id).cost);
            }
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
            setText(missionProgress,'Feed: '+stock.feed+' | Wool: '+stock.produce+' | Collected: '+stock.collected+'/25 | Coins: '+inventory.coins+'/'+getFarmProgression(current.id).cost);
        }
        attachPigFarm();
        const pigHere=pigActive()&&world.getCurrentFarm?.()?.id===10,ps=state.pigStock();
        updateInventoryItem('farm-pig-feed',ps.feed,pigActive());
        updateInventoryItem('farm-pig-compost',ps.produce,pigActive());
        if(pigHere){
            const ready=state.pigGameplay.getResidents().filter(r=>r.stage==='ready').length;
            if(missionTitle)setText(missionTitle,'Pig Farm');
            setText(missionDescription,ready>0?'Compost ready! '+ready+' at the shelter.':'Care for your pigs and collect compost!');
            setText(missionProgress,'Feed: '+ps.feed+' | Compost: '+ps.produce+' | Care: '+ps.collected+'/30 | Coins: '+inventory.coins+'/'+getFarmProgression(current.id).cost);
        }
        attachDairyFarm();
        const dairyHere=dairyActive()&&world.getCurrentFarm?.()?.id===11,milkStock=state.dairyStock();
        updateInventoryItem('farm-dairy-feed',milkStock.feed,dairyActive());
        updateInventoryItem('farm-dairy-milk',milkStock.produce,dairyActive());
        if(dairyActive())for(const r of state.dairyGameplay.getResidents())dairyFarm.residents.get(r.id).ready.visible=r.stage==='ready';
        if(dairyHere){
            const ready=state.dairyGameplay.getResidents().filter(r=>r.stage==='ready').length;
            if(missionTitle)setText(missionTitle,'Dairy Farm');
            setText(missionDescription,ready>0?'Milk ready! '+ready+' at the barn.':'Care for your cows and collect milk!');
            setText(missionProgress,'Feed: '+milkStock.feed+' | Milk: '+milkStock.produce+' | Collected: '+milkStock.collected+'/30 | Coins: '+inventory.coins+'/'+getFarmProgression(current.id).cost);
        }
        attachHorseFarm();
        const horseHere=horseActive()&&world.getCurrentFarm?.()?.id===12,horseHairStock=state.horseStock();
        updateInventoryItem('farm-horse-feed',horseHairStock.feed,horseActive());
        updateInventoryItem('farm-horse-hair',horseHairStock.produce,horseActive());
        if(horseActive())for(const r of state.horseGameplay.getResidents())horseFarm.residents.get(r.id).ready.visible=r.stage==='ready';
        if(horseHere){
            const ready=state.horseGameplay.getResidents().filter(r=>r.stage==='ready').length;
            if(missionTitle)setText(missionTitle,'Horse Ranch');
            setText(missionDescription,ready>0?'Ready to brush: '+ready+'. Tap Brush three times.':'Feed and water your horses, then brush them!');
            setText(missionProgress,'Feed: '+horseHairStock.feed+' | Bundles: '+horseHairStock.produce+' | Brushed: '+horseHairStock.collected+'/35 | Coins: '+inventory.coins+'/'+getFarmProgression(current.id).cost);
        }
        attachTropicalFarm();
        if(tropicalFarm){
            tropicalFarm.updateTropicalVisuals(state.tropicalGameplay);
            for(const crop of Object.values(TROPICAL_CROP_DEFINITIONS)){
                const stock=state.tropicalStock(crop.id);
                updateInventoryItem('farm-'+crop.id+'-seeds',stock.seeds);
                updateInventoryItem('farm-'+crop.id+'-produce',stock.produce);
            }
            if(world.getCurrentFarm()?.id===13){
                setText(missionTitle,'Tropical Garden');
                setText(missionDescription,'Water banana trees again. Replant pineapples.');
                setText(missionProgress,'Fruit: '+Object.values(state.tropicalCounts()).reduce((a,b)=>a+b,0)+'/40 | Coins: '+inventory.coins+'/'+getFarmProgression(current.id).cost);
            }
        }
        attachJungleFarm();
        if(jungleOpen()){
            jungleFarm.updateClues(state.jungle);
            if(world.getCurrentFarm()?.id===14){
                const count=state.jungle.count();
                setText(missionTitle,'Jungle Outskirts');
                setText(missionDescription,count===JUNGLE_CLUES.length?(gateStatus().alreadyUnlocked?'Gorilla’s Garden is open to the east!':'Go to the clue sign to open the gate.'):'Find five clues. Earn '+CLUE_COINS+' coins each!');
                setText(missionProgress,'Clues: '+count+'/5'+(gateStatus().alreadyUnlocked?' | Gate open':' | Coins: '+inventory.coins+'/'+getFarmProgression(current.id).cost));
            }
        }
        if(!finalFarm&&world.getFarmStatus(15).unlocked){
            finalFarm=world.getLoadedFarm(15);
            if(finalFarm){
                targets.push(...finalFarm.targets);
                trail=createQuestTrail(world,finalFarm);
            }
        }
        if(finalFarm){
            const f=state.finale,here=world.getCurrentFarm()?.id===15;
            finalFarm.sync(f);
            const q=describeQuest(f,inventory.water,world);
            const guide=q&&!world.sheltered&&!world.isAtHome?.()&&(here||f.met||!developer);
            const angle=trail.update(guide?q.ids:[],player.position,getView());
            compass.hidden=angle===null;
            if(angle!==null)compass.style.transform='rotate('+angle+'rad)';
            questPicture.hidden=!guide;
            if(guide){
                if(questPicture.dataset.icon!==q.icon){
                    questPicture.innerHTML=questIcon(q.icon);questPicture.dataset.icon=q.icon;
                }
                setText(missionTitle,q.title);setText(missionDescription,q.detail);
                setText(missionProgress,q.where);
            }else if(here){
                setText(missionTitle,"Gorilla's Garden");
                setText(missionDescription,'You grew the Golden Carrot together!');
                setText(missionProgress,'Golden Carrot saved in your Bag');
            }
        }
        if(current?.id>=6&&current.id<=13&&expansionStatus(current.id).eligible){
            setText(missionDescription,'Open the gate at the selling crate!');
        }
        if(world.isAtHome?.()){
            setText(missionTitle,'Hilltop Farmhouse');
            setText(missionDescription,world.dogs?.walking ? world.dogs.walking+' is walking with you!' : (world.dogs?.hint?.()||'Find five friends in the yard.'));
            setText(missionProgress,'Coins: '+inventory.coins);
            compass.hidden=true;
            questPicture.hidden=true;
        }
        if(world.sheltered&&(world.isAtHome?.()||current?.id>=6&&current.id<=12||current?.id===15)){
            setText(missionDescription,'The animals are safe for the night.');
            setText(missionProgress,'Come back in the morning!');
        }
        if(lookingForRue()){
            setText(missionTitle,'Find little Rue');
            setText(missionDescription,world.dogs.nearest()==='Rue'?'Say hello to Rue!':
                player.position.z < -21?'Follow the path downhill and cross the bridge.':'Look beside the garden gate.');
            setText(missionProgress,'Meet Rue for 5 coins');
        }
        if(world.homestead?.userData.house?.inside(player.position)){
            setText(missionTitle,'Home · Day '+(getBook()?.day??1));
            setText(missionDescription,'Bed to sleep · Stove for treats');
            setText(missionProgress,'Dresser to decorate');
        }else if(world.isAtHome?.()&&player.position.z<-57){
            setText(missionTitle,'Backyard playground');
            setText(missionDescription,'Step onto the trampoline or walk up to a toy!');
            setText(missionProgress,'Walk through the back door to go home.');
        }else if(world.isAtHome?.()&&player.position.z<-40&&!lookingForRue()&&!world.dogs?.nearest()){
            setText(missionProgress,'Playground behind the house');
        }
        bag.showLocal(world.getCurrentFarm()?.id);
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
            !isPlaying() || finalFarm?.harvest?.active ||
            document.hidden ||
            bag.isOpen() || shopUI.isOpen()
        ) return false;

        const target = currentTarget();
        if(resting(target))return false;
        if(chase?.burning?.(target)){
            chase.douse(target);playWaterEffect(target);cue('water');
            notify('Fire out! This farm is safe.');refresh();onProgressChange();return true;
        }
        if(chase?.blocked(target)){
            if(!chase.replant(target)){notify('Get seeds at the General Store.');return false;}
            effects.plant(target.x-farm.tile.x,target.z-farm.tile.z);
            notify('Replanted! Add water to grow.');refresh();onProgressChange();return true;
        }
        if(target?.type==="book")return target.station?getBook().use(target.station,notify):getBook().open(target.page);
        if(target?.type==="play")return world.playground.act();
        const mode=marketKind(target);
        if(mode)return shopUI.open(mode,world.getCurrentFarm()?.id);
        if(!target && world.dogs){
            const name=world.dogs.nearest()??world.dogs.walking;
            if(name){
                if(world.dogs.waiting?.(name)){
                    if(!state.friendGift(world.dogs,name))return false;
                    notify(name+' joined you! +5 coins.');
                    onProgressChange();refresh();return true;
                }
                world.dogs.toggle(name);
                notify(world.dogs.walking?name+' is coming along!':name+' is heading home!');
                onProgressChange();
                refresh();
                return true;
            }
        }

        if(target?.type.startsWith('finale-')){
            const id=questAction(target);
            if(!id||!finalFarm)return false;
            const f=state.finale;
            if(id==='visit'){finalFarm.wave();notify('Look what we grew together, friend!');return true;}
            if(!persistChange(()=>{
                if(id==='refill')return state.refillWater();
                if(!f.act(id))return false;
                if(id==='pull')onDiscovery(trophy);
                return true;
            }))return false;
            if(id.startsWith('water-')||id.startsWith('grow'))playWaterEffect(target);
            if(id==='pull'){
                finalFarm.sync(f);finalFarm.startPull(world.avatar);
                app.classList.add('pulling-carrot');
                onShopChange(true);
                notify('Ready? Pull!');
            }else{
                const message={
                    meet:'My tummy is rumbling! Can we share two bananas?',
                    snack:'Two bananas packed. Back to the gorilla!',
                    feed:'Yum! Can we fix my broken beds?',
                    mud:'Mud makes the boards stick. Time to build!',
                    manure:'Back to the gorilla with the manure!',
                    fertilize:'The soil is ready! Here is our special seed.',
                    seed:'Give our seed three drinks of water.',
                    refill:'Your can is full!'
                }[id];
                notify(message??(id.startsWith('grow')?'Look! It is growing!':
                    id.startsWith('water-')?'Beautiful flowers!':id.startsWith('plant-')?'Seeds planted!':
                    id.startsWith('fix-')?'Bed repaired!':task(id).icon==='wood'?'Two more boards!':'Flower seeds packed!'));
            }
            refresh();return true;
        }
        if(target?.type.startsWith('jungle-')){
            if(!jungleOpen()||world.getCurrentFarm()?.id!==14)return false;
            if(target.type==='jungle-board'){
                const status=gateStatus();
                if(status.eligible){
                    if(!onExpansionPurchase(status,state)){notify('Could not open the gate. Try again.');return false;}
                    refresh();notify('Gorilla’s Garden is open to the east!');
                }else notify(state.jungle.next()?.hint??(status.alreadyUnlocked?'Follow the east fence to the gate.':'Save '+status.cost+' coins for the gate.'));
                messageRemaining=5;return true;
            }
            const clue=JUNGLE_CLUES.find(c=>c.id===target.id);
            if(!clue)return false;
            const discovered=!state.jungle.has(clue.id);
            if(discovered){
                if(!persistChange(()=>state.jungle.inspect(clue.id)))return false;
                effects.celebrate(target.x,target.z);
                refresh();
            }
            notify((discovered?'+'+CLUE_COINS+' coins! ':'')+state.jungle.count()+'/5 - '+clue.story);
            messageRemaining=5;
            return true;
        }
        if (!target || !describe(target).enabled) {
            return false;
        }

        if(target.type.startsWith('pig-')){
            if(!pigActive())return false;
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
                    pigFarm.showCareHearts(r.id);cue(10);notify(getPigResident(r.id).name+' has food and water!');
                }
            }
            refresh();onProgressChange();return true;
        }
        if(target.type.startsWith('dairy-')){
            if(!dairyActive())return false;
            if(target.type==='dairy-water'){
                if(!persistChange(()=>state.refillWater()))return false;notify('Watering can filled!');
            }else{
                const r=target.type==='dairy-care'?state.dairyGameplay.getResident(target.id):
                    target.type==='dairy-shelter'?dairyTarget('ready'):dairyTarget('waiting');
                if(!r)return false;
                if(r.stage==='ready'){
                    const first=state.dairyStock().collected===0;
                    if(!persistChange(()=>state.dairyGameplay.collect(r.id)))return false;
                    if(first){onDiscovery({key:'animal:milk',id:'milk'});onProgressChange();}
                    onHarvest({id:'milk',quantity:DAIRY_CARE.yieldPerCycle,discovery:first,completed:false});
                    notify(getDairyResident(r.id).name+' gave '+DAIRY_CARE.yieldPerCycle+' milk!');
                }else{
                    if(!persistChange(()=>state.dairyGameplay.care(r.id)))return false;
                    dairyFarm.showCareHearts(r.id);cue(11);notify(getDairyResident(r.id).name+' has food and water!');
                }
            }
            refresh();return true;
        }
        if(target.type.startsWith('horse-')){
            if(!horseActive())return false;
            if(target.type==='horse-water'){
                if(!persistChange(()=>state.refillWater()))return false;notify('Watering can filled!');
            }else{
                const r=target.type==='horse-care'?state.horseGameplay.getResident(target.id):
                    target.type==='horse-shelter'?horseTarget('ready'):horseTarget('waiting');
                if(!r)return false;
                if(r.stage==='ready'){
                    const first=state.horseStock().collected===0;
                    const count=persistChange(()=>state.horseGameplay.brush(r.id));
                    if(!count)return false;
                    horseFarm.showBrush(r.id);cue('brush');
                    const name=getHorseResident(r.id).name;
                    if(count===STROKES){
                        horseFarm.showCareHearts(r.id);cue(12);
                        if(first){onDiscovery({key:'animal:horseHair',id:'horseHair'});onProgressChange();}
                        onHarvest({id:'horseHair',quantity:1,discovery:first,completed:false});
                        notify(name+' gave you a horse hair bundle!');
                    }else notify(name+' - '+count+' of '+STROKES+' strokes');
                }else{
                    if(!persistChange(()=>state.horseGameplay.care(r.id)))return false;
                    horseFarm.showCareHearts(r.id);cue(12);notify(getHorseResident(r.id).name+' has food and water!');
                }
            }
            refresh();return true;
        }
        if(target.type.startsWith('sheep-')){
            if(!sheepActive())return false;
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
                    sheepFarm.showCareHearts(r.id);cue(9);notify(getSheepResident(r.id).name+' has food and water!');
                }
            }
            refresh();onProgressChange();return true;
        }
        if(target.type.startsWith('rabbit-')){
            if(!rabbitActive())return false;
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
                chase?.worked?.();
                const x=target.x-farm.tile.x,z=target.z-farm.tile.z;
                if(action==='plant'){effects.plant(x,z);notify('Carrot planted!');}
                if(action==='water'){playWaterEffect(target);notify('Your carrot is growing!');}
                if(action==='harvest'){
                    effects.harvest(x,z,'carrot');
                    notify('You can plant another carrot!');
                    const discovery=getFirstDiscovery('crop:carrot',before,getLegacyCollectionCounts(state.exportSave()));
                    if(discovery)onDiscovery(discovery);
                    onHarvest({id:'carrot',quantity:1,discovery:!!discovery,completed:false});
                }
            }else{
                const r=target.type==='rabbit-care'?rabbitResident(target.id):rabbitTarget('waiting');
                if(!r||!state.rabbitGameplay.care(r.id))return false;
                rabbitFarm.showCareHearts(r.id);cue(8);
                notify(getRabbitResident(r.id).name+' has a carrot and water!');
            }
            refresh();onProgressChange();return true;
        }
        if(target.type.startsWith('duck-')){
            if(!duckActive())return false;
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
                duckFarm.showCareHearts(r.id);cue(7);
                notify(getDuckResident(r.id).name+' has food and water!');
            }
            refresh();onProgressChange();return true;
        }
        if(target.type.startsWith('chicken-')){
            if(!chickenActive())return false;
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
                chickenFarm.showCareHearts(r.id);cue(6);
                notify(getChickenResident(r.id).name+' has food and water!');
            }
            refresh();onProgressChange();return true;
        }
        if(target.type==='pumpkin-water'||target.type==='pumpkin-plot'){
            if(!pumpkinFarm||!world.getFarmStatus(5).unlocked)return false;
            if(target.type==='pumpkin-water'){
                if(!state.refillWater())return false;notify('Watering can filled!');
            }else{
                const bed=state.pumpkinGameplay.getPlot(target.id),crop=PUMPKIN_CROP_DEFINITIONS[bed.cropType];
                const before=state.pumpkinStock(crop.id).harvested,action=state.pumpkinGameplay.interact(target.id);
                if(!action)return false;
                chase?.worked?.();
                if(action==='water')playWaterEffect(target);
                if(action==='harvest'){
                    const quantity=state.pumpkinStock(crop.id).harvested-before;
                    if(!before)onDiscovery({key:'crop:'+crop.id,id:crop.id});
                    onHarvest({id:crop.id,quantity,discovery:!before,completed:false});
                }
                notify(action==='harvest'?'+'+crop.yieldPerHarvest+' '+crop.name+' · Seed saved for replanting':action==='plant'?crop.name+' planted!':crop.name+' growing!');
            }
            refresh();onProgressChange();return true;
        }
        if(target.type==='tropical-water'||target.type==='tropical-plot'){
            if(!tropicalFarm||!world.getFarmStatus(13).unlocked)return false;
            if(target.type==='tropical-water'){
                if(!persistChange(()=>state.refillWater()))return false;notify('Watering can filled!');
            }else{
                const bed=state.tropicalGameplay.getPlot(target.id),crop=TROPICAL_CROP_DEFINITIONS[bed.cropType];
                const before=state.tropicalStock(crop.id).harvested,action=persistChange(()=>state.tropicalGameplay.interact(target.id));
                if(!action)return false;
                chase?.worked?.();
                if(action==='water')playWaterEffect(target);
                if(action==='harvest'){
                    const quantity=state.tropicalStock(crop.id).harvested-before;
                    if(!before){onDiscovery({key:'crop:'+crop.id,id:crop.id});onProgressChange();}
                    onHarvest({id:crop.id,quantity,discovery:!before,completed:false});
                }
                notify(action==='harvest'?'+'+crop.yieldPerHarvest+' '+crop.name+(crop.renewable?' | Water to grow again':' · Seed saved for replanting'):action==='plant'?crop.name+' planted!':crop.name+' growing!');
            }
            refresh();return true;
        }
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
                chase?.worked?.();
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
        if (target.type === 'berry-water' || target.type === 'berry-plot') {
            if (!berryFarm || !world.getFarmStatus(3).unlocked) return false;
            if (target.type==='berry-water') { if (!state.refillWater()) return false; notify('Watering can filled!'); }
            else {
                const bed=state.berryGameplay.getPlot(target.id), crop=BERRY_CROP_DEFINITIONS[bed.cropType];
                const before=state.berryStock(crop.id).harvested;
                const action=state.berryGameplay.interact(target.id);
                if (!action) return false;
                chase?.worked?.();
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
            const crop = vegetable ? plot.crop : 'carrot';
            const beforeCounts = plot.stage === 'mature' ? getLegacyCollectionCounts(state.exportSave()) : null;
            const action = interactWithCrop({ ...plot, id: target.id }, {
                plant: vegetable ? state.plantVegetable : state.plant,
                water: vegetable ? state.waterVegetable : state.waterPlot,
                harvest: vegetable ? state.harvestVegetable : state.harvest
            });
            if (!action) return false;
            chase?.worked?.();
            const x = target.x - farm.tile.x, z = target.z - farm.tile.z;
            const completed = !before.missionComplete && state.snapshot().missionComplete;
            if (action === 'plant') effects.plant(x, z);
            if (action === 'water') playWaterEffect(target);
            if (action === 'harvest') {
                effects.harvest(x, z, crop);
                if (!vegetable && completed) effects.celebrate(x, z);
            }
            if (action === 'harvest') {
                const discovery = beforeCounts ? getFirstDiscovery(`crop:${crop}`, beforeCounts, getLegacyCollectionCounts(state.exportSave())) : null;
                if (discovery) {
                    try { onDiscovery(discovery); } catch (error) { console.error('Discovery listener failed', error); }
                }
                try { onHarvest({ id: crop, discovery: Boolean(discovery), completed }); } catch (error) { console.error('Harvest listener failed', error); }
                notify('You can plant another seed!');
            } else if (vegetable) notify('Garden action complete!');
            else if (action === 'plant') notify('Carrot planted!');
            else if (action === 'water') notify('Your carrot is growing!');
            refresh();
            onProgressChange();
            return true;
        }
        if (target.type.startsWith('vegetable-')) {
            if (!vegetableServices) return false;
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

    let rainTimer=0;
    function update(delta) {
        if (!isPlaying()) return;

        const elapsed = Number.isFinite(delta)
            ? Math.max(0, Math.min(delta, 0.1))
            : 0;

        if(finalFarm?.harvest?.active){
            finalFarm.harvest.update(elapsed);
            if(!finalFarm.harvest.active){
                app.classList.remove('pulling-carrot');
                onShopChange(false);
                effects.celebrate(finalFarm.tile.x-farm.tile.x,finalFarm.tile.z-farm.tile.z-3);
                onHarvest({id:trophy.id,quantity:1,discovery:true,completed:true});
                notify('We did it! Keep our Golden Carrot.');
            }
        }
        if(!weather?.raining)rainTimer=0;
        else if((rainTimer-=elapsed)<=0){
            rainTimer=1;
            if(state.rain(chase?.blocked)){
                notify('Rain gave your plants a drink!');
                onProgressChange();
            }
        }
        state.update(elapsed,getBook()?.bonus());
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
        get harvest(){return finalFarm?.harvest;},
        isShopOpen: ()=>bag.isOpen()||shopUI.isOpen(),
        closeShop: ()=>bag.isOpen()?bag.close():shopUI.close()
    });
}
