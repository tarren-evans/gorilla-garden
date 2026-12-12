import * as THREE from 'three';
import { createFarmingEffects } from './effects.js';
import { getCropDefinition, getCropSeedCost, getCropSaleValue } from '../data/crops.js';
import { createVegetableServices } from '../ui/vegetable-shop.js';
import {
    ECONOMY_SETTINGS,
    getSeedOffer,
    getCarrotSaleValue,
    getProduceSaleValue
} from './economy.js';
import { evaluateExpansion } from '../data/progression.js';
import { createFarmShopUI } from '../ui/farm-shop.js';

export const FARMING_SETTINGS = Object.freeze({
    startingSeeds: 5,
    seedRefill: 5,
    seedCapacity: 99,
    waterCapacity: 5,
    growthSeconds: 20,
    goldenGrowthSeconds: 60,
    goldenChance: 0.05,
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
    for (const crop of ['lettuce','tomato']) {
        const v=data.inventory[crop];
        if (!v || !['seeds','produce','harvested','sold'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0) || v.seeds>FARMING_SETTINGS.seedCapacity || v.produce+v.sold!==v.harvested) return false;
        if (!unlocked && Object.values(v).some(n=>n!==0)) return false;
    }
    const seen=new Set();
    for(const p of data.plots){
        if(!p || !Object.hasOwn(VEGETABLE_PLOTS,p.id) || seen.has(p.id) || p.crop!==VEGETABLE_PLOTS[p.id] || !Number.isFinite(p.elapsed) || p.elapsed<0) return false;
        seen.add(p.id); const d=getCropDefinition(p.crop).growthSeconds;
        if(!unlocked && p.stage!=='empty') return false;
        if(['empty','planted'].includes(p.stage)){if(p.elapsed!==0)return false;}
        else if(p.stage==='sprout'){if(p.elapsed>=d/2)return false;}
        else if(p.stage==='growing'){if(p.elapsed<d/2||p.elapsed>=d)return false;}
        else if(p.stage==='mature'){if(p.elapsed!==d)return false;}
        else return false;
    }
    return true;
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
            inventory.deposited !== inventory.harvested ||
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

        switch (plot.stage) {
            case 'planted':
                if (plot.elapsed !== 0) return false;
                break;

            case 'sprout':
                if (plot.elapsed >= duration / 2) return false;
                break;

            case 'growing':
                if (
                    plot.elapsed < duration / 2 ||
                    plot.elapsed >= duration
                ) return false;
                break;

            case 'mature':
                if (plot.elapsed !== duration) return false;
                break;

            default:
                return false;
        }
    }

    return seen.size === expectedIds.size;
}

export function createFarmingState(
    plotIds,
    missionTarget = 3,
    random = Math.random,
    vegetablePlots = {}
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
    for (const crop of ['lettuce', 'tomato']) {
        vegetables[crop] = { seeds: 0, produce: 0, harvested: 0, sold: 0 };
    }
    for (const [id, crop] of Object.entries(vegetablePlots)) {
        if (plots.has(id) || !Object.hasOwn(vegetables, crop)) {
            throw new Error(`Invalid vegetable plot: ${id}`);
        }
        vegetableBeds.set(id, { crop, stage: 'empty', elapsed: 0 });
    }
    function vegetableSnapshot() {
        return {
            inventory: Object.fromEntries(Object.entries(vegetables).map(([id, v]) => [id, { ...v }])),
            plots: [...vegetableBeds].map(([id, v]) => ({ id, ...v }))
        };
    }
    function buyVegetableSeeds(crop, quantity = 1) {
        const v = vegetables[crop];
        const cost = getCropSeedCost(crop, quantity);
        if (!v || !cost || coins < cost || v.seeds + quantity > FARMING_SETTINGS.seedCapacity || !Number.isSafeInteger(totalSpent + cost)) return false;
        coins -= cost; totalSpent += cost; v.seeds += quantity;
        return true;
    }
    function sellVegetables(crop, quantity = 1) {
        const v = vegetables[crop];
        const value = getCropSaleValue(crop, quantity);
        if (!v || !value || quantity > v.produce || !Number.isSafeInteger(coins + value) || !Number.isSafeInteger(totalEarned + value) || !Number.isSafeInteger(v.sold + quantity)) return 0;
        v.produce -= quantity; v.sold += quantity; coins += value; totalEarned += value;
        return value;
    }
    function plantVegetable(id) {
        const bed = vegetableBeds.get(id);
        if (!bed || bed.stage !== 'empty' || vegetables[bed.crop].seeds < 1) return false;
        vegetables[bed.crop].seeds--; bed.stage = 'planted'; return true;
    }
    function waterVegetable(id) {
        const bed = vegetableBeds.get(id);
        if (!bed || bed.stage !== 'planted' || water < 1) return false;
        water--; bed.stage = 'sprout'; return true;
    }
    function harvestVegetable(id) {
        const bed = vegetableBeds.get(id);
        if (!bed || bed.stage !== 'mature') return false;
        const v = vegetables[bed.crop];
        if (!Number.isSafeInteger(v.harvested + 1)) return false;
        v.harvested++; v.produce++; bed.stage = 'empty'; bed.elapsed = 0;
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

    function exportSave() {

        return {
            inventory: snapshot(),
            ...(vegetableBeds.size ? { vegetables: vegetableSnapshot() } : {}),
            plots: [...plots].map(([id, plot]) => ({
                id,
                ...plot
            }))
        };
    }

    function restoreSave(data, offlineSeconds = 0) {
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
            for (const crop of ['lettuce','tomato']) Object.assign(vegetables[crop], data.vegetables?.inventory[crop] ?? {seeds:0,produce:0,harvested:0,sold:0});
            for (const [id,bed] of vegetableBeds) Object.assign(bed,data.vegetables?.plots.find(p=>p.id===id) ?? {stage:'empty',elapsed:0});
        }
        update(offlineSeconds);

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
        const offer = getSeedOffer(quantity);

        if (
            !offer ||
            coins < offer.cost ||
            seeds + offer.quantity > FARMING_SETTINGS.seedCapacity
        ) {
            return false;
        }

        if (!Number.isSafeInteger(totalSpent + offer.cost)) {
            return false;
        }

        coins -= offer.cost;
        totalSpent += offer.cost;
        seeds += offer.quantity;

        return true;
    }

    function spendExpansion(cost) {
        if (!Number.isSafeInteger(cost) || cost <= 0 || coins < cost || !Number.isSafeInteger(totalSpent + cost)) return false;
        coins -= cost; totalSpent += cost; return true;
    }

    function sellCarrots(quantity) {
        const value = getCarrotSaleValue(quantity);

        if (
            value <= 0 ||
            quantity > carrots ||
            !Number.isSafeInteger(coins + value) ||
            !Number.isSafeInteger(totalEarned + value) ||
            !Number.isSafeInteger(sold + quantity)
        ) {
            return 0;
        }

        carrots -= quantity;
        sold += quantity;
        coins += value;
        totalEarned += value;

        return value;
    }

    function sellProduce(regularQuantity, goldenQuantity) {
        const value = getProduceSaleValue(
            regularQuantity,
            goldenQuantity
        );

        if (
            value <= 0 ||
            regularQuantity > carrots ||
            goldenQuantity > goldenCarrots ||
            !Number.isSafeInteger(coins + value) ||
            !Number.isSafeInteger(totalEarned + value) ||
            !Number.isSafeInteger(
                sold + regularQuantity + goldenQuantity
            ) ||
            !Number.isSafeInteger(goldenSold + goldenQuantity)
        ) {
            return 0;
        }

        carrots -= regularQuantity;
        goldenCarrots -= goldenQuantity;

        sold += regularQuantity + goldenQuantity;
        goldenSold += goldenQuantity;

        coins += value;
        totalEarned += value;

        return value;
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
        const plot = plots.get(id);

        if (!plot || plot.stage !== 'empty' || seeds < 1) {
            return false;
        }

        const rarity = rollCarrotRarity(random);

        seeds--;
        plot.rarity = rarity;
        plot.stage = 'planted';
        plot.elapsed = 0;

        return true;
    }

    function waterPlot(id) {
        const plot = plots.get(id);

        if (!plot || plot.stage !== 'planted' || water < 1) {
            return false;
        }

        water--;
        plot.stage = 'sprout';
        plot.elapsed = 0;

        return true;
    }

    function update(delta) {
        if (!Number.isFinite(delta) || delta <= 0) return;

        for (const bed of vegetableBeds.values()) {
            if (!['sprout', 'growing'].includes(bed.stage)) continue;
            const duration = getCropDefinition(bed.crop).growthSeconds;
            bed.elapsed = Math.min(duration, bed.elapsed + delta);
            bed.stage = bed.elapsed >= duration ? 'mature' : bed.elapsed >= duration / 2 ? 'growing' : 'sprout';
        }
        for (const plot of plots.values()) {
            if (
                plot.stage !== 'sprout' &&
                plot.stage !== 'growing'
            ) {
                continue;
            }

            const duration = getCropGrowthSeconds(plot.rarity);

            plot.elapsed = Math.min(
                duration,
                plot.elapsed + delta
            );

            if (plot.elapsed >= duration) {
                plot.stage = 'mature';
            } else if (
                plot.elapsed >= duration / 2
            ) {
                plot.stage = 'growing';
            }
        }
    }

    function harvest(id) {
        const plot = plots.get(id);

        if (!plot || plot.stage !== 'mature') {
            return false;
        }

        if (plot.rarity === 'golden') {
            goldenCarrots++;
            goldenHarvested++;
        } else {
            carrots++;
        }

        plot.stage = 'empty';
        plot.elapsed = 0;
        plot.rarity = null;

        harvested++;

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
    onExpansionPurchase = () => false,
    savedFarming = null,
    offlineSeconds = 0,
    testVegetables = false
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
        VEGETABLE_PLOTS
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
    const soilMaterial = new THREE.MeshLambertMaterial({
        color: 0x50321e
    });

    const leafMaterial = new THREE.MeshLambertMaterial({
        color: 0x43a83e
    });

    const carrotMaterial = new THREE.MeshLambertMaterial({
        color: 0xf28a26
    });

    const goldenMaterial = new THREE.MeshLambertMaterial({
        color: 0xffd447,
        emissive: 0xc88708,
        emissiveIntensity: 0.35
    });

    const sparkleMaterial = new THREE.MeshBasicMaterial({
        color: 0xfff3a0
    });

    const seedMaterial = new THREE.MeshLambertMaterial({
        color: 0xd9bd75
    });

    const cube = new THREE.BoxGeometry(1, 1, 1);
    const visuals = new Map();

    function box(parent, material, w, h, d, x, y, z) {
        const mesh = new THREE.Mesh(cube, material);

        mesh.scale.set(w, h, d);
        mesh.position.set(x, y, z);

        parent.add(mesh);
        return mesh;
    }

    for (const plot of plots) {
        const root = new THREE.Group();
        root.name = `Carrot Crop ${plot.id}`;

        plot.group.add(root);

        const wetSoil = box(
            root, soilMaterial,
            2.38, 0.015, 2.38,
            0, 0.419, 0
        );

        const seed = box(
            root, seedMaterial,
            0.19, 0.07, 0.15,
            0, 0.46, 0
        );

        const plant = new THREE.Group();
        plant.position.y = 0.42;
        root.add(plant);

        const carrot = box(
            plant, carrotMaterial,
            0.38, 0.35, 0.38,
            0, 0.16, 0
        );

        for (const angle of [-0.45, 0, 0.45]) {
            const leaf = box(
                plant, leafMaterial,
                0.16, 0.64, 0.13,
                angle * 0.28, 0.59, 0
            );

            leaf.rotation.z = -angle;
        }

        const sparkles = new THREE.Group();
        root.add(sparkles);

        for (let i = 0; i < 4; i++) {
            const angle = i * Math.PI / 2;

            const sparkle = box(
                sparkles, sparkleMaterial,
                0.09, 0.09, 0.09,
                Math.cos(angle) * 0.55,
                0.75 + (i % 2) * 0.25,
                Math.sin(angle) * 0.55
            );

            sparkle.rotation.z = Math.PI / 4;
        }

        sparkles.visible = false;

        visuals.set(plot.id, {
            sparkles,
            root,
            wetSoil,
            seed,
            plant,
            carrot,
            stage: null
        });
    }

    const hud = document.createElement('section');
    hud.className = 'farming-hud';

    hud.innerHTML = `
        <div class="farming-inventory">
            <span id="farm-seeds"></span>
            <span id="farm-water"></span>
            <span id="farm-carrots"></span>
            <span id="farm-golden-carrots"></span>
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

    const seedCounter = hud.querySelector('#farm-seeds');
    const waterCounter = hud.querySelector('#farm-water');
    const carrotCounter = hud.querySelector('#farm-carrots');
    const goldenCounter = hud.querySelector('#farm-golden-carrots');
    const feedback = hud.querySelector('#farm-feedback');
    const prompt = hud.querySelector('#farm-prompt');
    const button = hud.querySelector('#farm-action');

    const missionProgress = app.querySelector('.mission-progress');
    const missionDescription = app.querySelector('.mission-description');
    const coinBadge = app.querySelector('.level-badge');

    function expansionStatus() {
        const inventory = state.snapshot();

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
        onExpand() {
            const status = expansionStatus();
            if (!status.eligible || !onExpansionPurchase(status, state)) return false;
            shopUI.close();
            effects.celebrate(player.position.x, player.position.z);
            notify('New Farm Unlocked! Vegetable Patch is open!');
            refresh();
            return true;
        },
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
        return findInteraction(
            targets,
            player.position.x,
            player.position.z
        );
    }

    function describe(target) {
        if (!target) {
            return {
                label: 'Explore',
                hint: 'Walk near a garden plot or station.',
                enabled: false
            };
        }

        const inventory = state.snapshot();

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

        setText(seedCounter, `Seeds: ${inventory.seeds}`);

        setText(
            waterCounter,
            `Water: ${inventory.water}/${FARMING_SETTINGS.waterCapacity}`
        );

        setText(
            carrotCounter,
            `Carrots: ${inventory.carrots}`
        );

        setText(
            goldenCounter,
            `Golden: ${inventory.goldenCarrots}`
        );

        const expansion = expansionStatus();

        setText(
            coinBadge,
            `LEVEL ${farm.id} | Coins: ${inventory.coins}`
        );

        setText(
            missionDescription,
            expansion.alreadyUnlocked
                ? 'Vegetable Patch is open!'
                : 'Grow carrots and earn your next farm!'
        );

        setText(
            missionProgress,
            expansion.alreadyUnlocked
                ? 'Farm 02 unlocked!'
                : expansion.eligible
                    ? 'Farm 02 ready to unlock!'
                    : `Carrots: ${Math.min(
                        inventory.harvested,
                        expansion.objectives[0].target
                    )}/${expansion.objectives[0].target} | Coins: ${inventory.coins}/${expansion.cost}`
        );

        for (const plot of plots) {
            const data = state.getPlot(plot.id);
            const visual = visuals.get(plot.id);

            if (
                visual.stage === data.stage &&
                visual.rarity === data.rarity
            ) continue;

            visual.stage = data.stage;
            visual.rarity = data.rarity;
            visual.root.visible = data.stage !== 'empty';

            const golden = data.rarity === 'golden';

            visual.carrot.material = golden
                ? goldenMaterial
                : carrotMaterial;

            visual.sparkles.visible = golden &&
                ['sprout', 'growing', 'mature'].includes(data.stage);

            visual.seed.visible = data.stage === 'planted';

            visual.wetSoil.visible = [
                'sprout',
                'growing',
                'mature'
            ].includes(data.stage);

            visual.plant.visible = visual.wetSoil.visible;
            visual.carrot.visible = data.stage === 'mature';

            const scale = data.stage === 'sprout'
                ? 0.35
                : data.stage === 'growing'
                    ? 0.7
                    : 1;

            visual.plant.scale.setScalar(scale);
        }

        attachVegetableFarm();
        if (vegetableFarm) {
            const data = state.vegetableSnapshot();
            vegetableFarm.syncVegetableVisuals(data);
            setText(seedCounter, `Carrot seeds: ${inventory.seeds} | Lettuce seeds: ${data.inventory.lettuce.seeds} | Tomato seeds: ${data.inventory.tomato.seeds}`);
            setText(carrotCounter, `Carrots: ${inventory.carrots} | Lettuce: ${data.inventory.lettuce.produce} | Tomatoes: ${data.inventory.tomato.produce}`);
            setText(missionProgress, `Vegetables: ${data.inventory.lettuce.harvested + data.inventory.tomato.harvested}/10 | Coins: ${inventory.coins}/100`);
        }
        const action = describe(currentTarget());

        setText(button, action.label);
        setText(prompt, action.hint);

        button.disabled = !action.enabled;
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

        if (target.type.startsWith('vegetable-')) {
            if (!vegetableServices) return false;
            let changed = false;
            if (target.type === 'vegetable-shop') return shopUI.open();
            if (target.type === 'vegetable-water') changed = vegetableServices.transact('refill', null, player.position.x, player.position.z) > 0;
            if (target.type === 'vegetable-plot') {
                const bed = state.vegetableSnapshot().plots.find(p => p.id === target.id);
                const x=target.x-farm.tile.x, z=target.z-farm.tile.z;
                if (bed.stage === 'empty') { changed = state.plantVegetable(bed.id); if(changed) effects.plant(x,z); }
                else if (bed.stage === 'planted') { changed = state.waterVegetable(bed.id); if(changed) { const origin=player.position.clone(); origin.x-=farm.tile.x; origin.z-=farm.tile.z; effects.water(origin,x,z); } }
                else if (bed.stage === 'mature') { changed = state.harvestVegetable(bed.id); if(changed) effects.harvest(x,z,bed.crop); }
            }
            if (changed) { notify('Garden action complete!'); refresh(); onProgressChange(); }
            return changed;
        }
        const before = state.snapshot();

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

            case 'plot': {
                const plot = state.getPlot(target.id);

                if (plot.stage === 'empty') {
                    if (state.plant(target.id)) {
                        effects.plant(
                            target.x - farm.tile.x,
                            target.z - farm.tile.z
                        );

                        notify('Carrot planted!');
                    }
                } else if (plot.stage === 'planted') {
                    if (state.waterPlot(target.id)) {
                        const origin = player.position.clone();

                        origin.x -= farm.tile.x;
                        origin.z -= farm.tile.z;

                        effects.water(
                            origin,
                            target.x - farm.tile.x,
                            target.z - farm.tile.z
                        );

                        notify(
                            plot.rarity === 'golden'
                                ? 'A rare golden carrot! Ready in 60 seconds.'
                                : 'Your carrot is growing!'
                        );
                    }
                } else if (plot.stage === 'mature') {
                    if (state.harvest(target.id)) {
                        effects.harvest(
                            target.x - farm.tile.x,
                            target.z - farm.tile.z,
                            plot.rarity === 'golden' ? 'goldenCarrot' : 'carrot'
                        );

                        if (
                            plot.rarity === 'golden' ||
                            (
                                !before.missionComplete &&
                                state.snapshot().missionComplete
                            )
                        ) {
                            effects.celebrate(
                                target.x - farm.tile.x,
                                target.z - farm.tile.z
                            );
                        }

                        notify(
                            plot.rarity === 'golden'
                                ? 'Golden carrot harvested! Worth 100 coins!'
                                : !before.missionComplete &&
                                  state.snapshot().missionComplete
                                    ? 'Great job! Mission complete!'
                                    : 'Carrot harvested!'
                        );
                    }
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