import * as THREE from 'three';
import { createCountryside } from './countryside.js';

import {
    FARM_TILES,
    WORLD_BOUNDS,
    getFarmTile,
    findFarmAt,
    createWorldState
} from './registry.js';

import { getFarmDefinition } from '../data/farms.js';
import { getLevelConfig } from '../data/levels.js';
import { createGarden } from './garden.js';
import { createGardenProps } from './props.js';
import { createFarmShop } from './shop.js';
import { createWorldCollisions } from './collisions.js';
import { createVegetableFarm, createFarmPath } from './expansion.js';
import { createExpansionGate } from './gate.js';
import { createConnectedNavigation } from './navigation.js';

export function createWorldRuntime(scene, options = {}) {
    if (!scene?.isScene) {
        throw new Error('Invalid world scene.');
    }

    const root = new THREE.Group();
    root.name = 'Gorilla Garden World';

    const terrainRoot = new THREE.Group();
    terrainRoot.name = 'Farm Terrain';

    const actorRoot = new THREE.Group();
    actorRoot.name = 'World Actors';

    const countrysideRoot = new THREE.Group();
    countrysideRoot.name = 'Countryside (visual only)';
    createCountryside(countrysideRoot);
    root.add(countrysideRoot, terrainRoot, actorRoot);
    scene.add(root);

    const state = createWorldState();
    const loadedFarms = new Map();

    const level = getLevelConfig(1);
    const tile = getFarmTile(1);
    const definition = getFarmDefinition(1);

    const garden = createGarden(
        terrainRoot,
        level,
        { east: 2 }
    );

    garden.group.name = 'Farm 01 - My First Garden';
    garden.group.position.set(tile.x, 0, tile.z);

    const props = createGardenProps(garden);
    const shop = createFarmShop(garden);

    // Keep the player independent of individual farm geometry.
    root.updateMatrixWorld(true);
    actorRoot.attach(props.player);

    const collisions = createWorldCollisions(
        garden,
        props,
        shop
    );

    const firstFarm = Object.freeze({
        id: 1,
        tile,
        definition,
        level,
        garden,
        props,
        shop,
        collisions
    });

    loadedFarms.set(1, firstFarm);

    let navigation = collisions;
    let movementBounds = garden.bounds;
    let expansion = null;

    const gate = createExpansionGate(terrainRoot);
    const movementBoundsView = Object.freeze({
        get minX() { return movementBounds.minX; },
        get maxX() { return movementBounds.maxX; },
        get minZ() { return movementBounds.minZ; },
        get maxZ() { return movementBounds.maxZ; }
    });
    const navigationView = Object.freeze({
        isBlocked(x, z) { return navigation.isBlocked(x, z); },
        move(x, z, dx, dz, limits) {
            return navigation.move(x, z, dx, dz, expansion && gate.isOpen()
                ? limits : { minX: -10.8, maxX: 10.8, minZ: -10.8, maxZ: 10.8 });
        }
    });
    function prepareExpansion() {
        if (expansion) return null;
        const staging = new THREE.Group();
        const secondFarm = createVegetableFarm(staging);
        const path = createFarmPath(staging);
        const connected = createConnectedNavigation(firstFarm, secondFarm, path.connection);
        return { staging, secondFarm, path, connected };
    }
    function commitExpansion(prepared, animate = true) {
        if (!prepared || expansion) return false;
        const { staging, secondFarm, path, connected } = prepared;
        terrainRoot.add(staging);

        state.unlock(2);
        loadedFarms.set(2, secondFarm);

        movementBounds = connected.bounds;
        gate.open(animate);
        if (!animate) navigation = connected;

        expansion = Object.freeze({
            secondFarm,
            path, connected
        });
        return true;
    }
    function update(delta) {
        gate.update(delta);
        if (expansion && gate.isOpen()) navigation = expansion.connected;
    }
    if (options.testExpansion === true) commitExpansion(prepareExpansion(), false);

    function getLoadedFarm(id) {
        getFarmTile(id);
        return loadedFarms.get(id) ?? null;
    }

    function getLoadedFarmIds() {
        return [...loadedFarms.keys()].sort((a, b) => a - b);
    }

    function getCurrentFarm() {
        const tile = findFarmAt(
            props.player.position.x,
            props.player.position.z
        );

        return tile ? getLoadedFarm(tile.id) : null;
    }

    function getFarmStatus(id) {
        const tile = getFarmTile(id);

        return Object.freeze({
            id,
            tile,
            definition: getFarmDefinition(id),
            unlocked: state.isUnlocked(id),
            loaded: loadedFarms.has(id)
        });
    }

    return Object.freeze({
        root,
        terrainRoot,
        actorRoot,
        bounds: WORLD_BOUNDS,
        tiles: FARM_TILES,
        player: props.player,
        avatar: props.avatar,
        firstFarm,
        navigation: navigationView,
        movementBounds: movementBoundsView,
        get expansion() { return expansion; },
        prepareExpansion,
        commitExpansion,
        update,
        getLoadedFarm,
        getLoadedFarmIds,
        getCurrentFarm,
        getFarmStatus
    });
}
