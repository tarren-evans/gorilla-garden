import * as THREE from 'three';
import { createFarmingEffects } from './effects.js';
import {
    ECONOMY_SETTINGS,
    getSeedOffer,
    getCarrotSaleValue
} from './economy.js';
import { evaluateExpansion } from '../data/progression.js';
import { createFarmShopUI } from '../ui/farm-shop.js';

export const FARMING_SETTINGS = Object.freeze({
    startingSeeds: 5,
    seedRefill: 5,
    seedCapacity: 99,
    waterCapacity: 5,
    growthSeconds: 20,
    plotRange: 2.65,
    stationRange: 2.25
});

export function createFarmingState(plotIds, missionTarget = 3) {
    const plots = new Map();

    for (const id of plotIds) {
        if (plots.has(id)) {
            throw new Error(`Duplicate plot: ${id}`);
        }

        plots.set(id, {
            stage: 'empty',
            elapsed: 0
        });
    }

    let seeds = FARMING_SETTINGS.startingSeeds;
    let water = FARMING_SETTINGS.waterCapacity;
    let carrots = 0;
    let harvested = 0;
    let deposited = 0;
    let coins = ECONOMY_SETTINGS.startingCoins;
    let sold = 0;
    let totalEarned = 0;
    let totalSpent = 0;

    function snapshot() {
        return {
            seeds,
            water,
            carrots,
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

    function sellAllCarrots() {
        return sellCarrots(carrots);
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

        seeds--;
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

        for (const plot of plots.values()) {
            if (
                plot.stage !== 'sprout' &&
                plot.stage !== 'growing'
            ) {
                continue;
            }

            plot.elapsed = Math.min(
                FARMING_SETTINGS.growthSeconds,
                plot.elapsed + delta
            );

            if (plot.elapsed >= FARMING_SETTINGS.growthSeconds) {
                plot.stage = 'mature';
            } else if (
                plot.elapsed >= FARMING_SETTINGS.growthSeconds / 2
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

        plot.stage = 'empty';
        plot.elapsed = 0;

        carrots++;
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
        collectSeeds,
        buySeeds,
        sellCarrots,
        sellAllCarrots,
        refillWater,
        plant,
        waterPlot,
        update,
        harvest,
        depositCarrots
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
    onShopChange = () => {}
}) {
    const farm = world.firstFarm;
    const plots = farm.garden.plots;
    const player = world.player;
    const effects = createFarmingEffects(farm.garden.group);

    const state = createFarmingState(
        plots.map(plot => plot.id),
        farm.level.mission.target
    );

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

    const soilMaterial = new THREE.MeshLambertMaterial({
        color: 0x50321e
    });

    const leafMaterial = new THREE.MeshLambertMaterial({
        color: 0x43a83e
    });

    const carrotMaterial = new THREE.MeshLambertMaterial({
        color: 0xf28a26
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

        visuals.set(plot.id, {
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
        seedCapacity: FARMING_SETTINGS.seedCapacity,
        onChange(open) {
            onShopChange(open);
            refresh();
        },
        onTransaction() {
            refresh();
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
                    hint: inventory.carrots > 0
                        ? `Sell all for ${getCarrotSaleValue(inventory.carrots)} coins!`
                        : 'Harvest carrots to earn coins.',
                    enabled: inventory.carrots > 0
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
                                FARMING_SETTINGS.growthSeconds -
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

        setText(seedCounter, `Seeds: ${inventory.seeds}`);

        setText(
            waterCounter,
            `Water: ${inventory.water}/${FARMING_SETTINGS.waterCapacity}`
        );

        setText(
            carrotCounter,
            `Carrots: ${inventory.carrots}`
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
                        inventory.missionTarget
                    )}/${inventory.missionTarget} | Coins: ${inventory.coins}/${expansion.cost}`
        );

        for (const plot of plots) {
            const data = state.getPlot(plot.id);
            const visual = visuals.get(plot.id);

            if (visual.stage === data.stage) continue;

            visual.stage = data.stage;
            visual.root.visible = data.stage !== 'empty';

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

                        notify('Your carrot is growing!');
                    }
                } else if (plot.stage === 'mature') {
                    if (state.harvest(target.id)) {
                        effects.harvest(
                            target.x - farm.tile.x,
                            target.z - farm.tile.z
                        );

                        if (
                            !before.missionComplete &&
                            state.snapshot().missionComplete
                        ) {
                            effects.celebrate(
                                target.x - farm.tile.x,
                                target.z - farm.tile.z
                            );
                        }

                        notify(
                            !before.missionComplete &&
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