import * as THREE from 'three';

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

    root.add(terrainRoot, actorRoot);
    scene.add(root);

    const state = createWorldState();
    const loadedFarms = new Map();

    const level = getLevelConfig(1);
    const tile = getFarmTile(1);
    const definition = getFarmDefinition(1);

    const garden = createGarden(
        terrainRoot,
        level,
        options.testExpansion === true ? { east: 2 } : {}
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

    if (options.testExpansion === true) {
        const secondFarm = createVegetableFarm(terrainRoot);
        const path = createFarmPath(terrainRoot);

        state.unlock(2);
        loadedFarms.set(2, secondFarm);

        navigation = createConnectedNavigation(
            firstFarm,
            secondFarm,
            path.connection
        );

        movementBounds = navigation.bounds;

        expansion = Object.freeze({
            secondFarm,
            path
        });
    }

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
        navigation,
        movementBounds,
        expansion,
        getLoadedFarm,
        getLoadedFarmIds,
        getCurrentFarm,
        getFarmStatus
    });
}