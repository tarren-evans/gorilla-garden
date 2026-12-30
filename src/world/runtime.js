import { farmFenceOpenings } from './fence-layout.js';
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
import { getConnectionBetween } from './connections.js';
import { createConnectionAccess } from './connection-access.js';
import { createExpansionGate } from './gate.js';
import { createBerryFarm } from './berry-farm.js';
import { createOrchardFarm } from './orchard-farm.js';
import { createPumpkinFarm } from './pumpkin-farm.js';
import { createChickenFarm } from './chicken-farm.js';
import { createDuckFarm } from './duck-farm.js';
import { createRabbitFarm } from './rabbit-farm.js';
import { createSheepFarm } from './sheep-farm.js';
import { createPigFarm } from './pig-farm.js';
import { createWorldNavigation } from './navigation.js';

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

    const orchardPreview = options.testExpansion !== true;
    const pumpkinEnabled = orchardPreview;
    // Farm 06 may be prepared only after Farm 05 exists; the caller owns progression and payment.
    const chickenPreview = options.testExpansion !== true;
    const duckPreview = orchardPreview;
    // Normal Adventure supports Farm 08; the isolated vegetable preview does not.
    const rabbitPreview = orchardPreview;
    const sheepPreview = orchardPreview && options.sheepPreview === true;
    const pigPreview = sheepPreview && options.pigPreview === true;
    const allowsExpansion = id => id === 2 || id === 3 || (id === 4 && orchardPreview) || (id === 5 && pumpkinEnabled) || (id === 6 && chickenPreview) || (id === 7 && duckPreview) || (id === 8 && rabbitPreview) || (id === 9 && sheepPreview) || (id === 10 && pigPreview);
    const state = createWorldState();
    const loadedFarms = new Map();

    const level = getLevelConfig(1);
    const tile = getFarmTile(1);
    const definition = getFarmDefinition(1);

    const garden = createGarden(
        terrainRoot,
        level,
        farmFenceOpenings(1, pigPreview?[2,10]:[2])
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

    let navigation = createWorldNavigation([firstFarm], []);
    let movementBounds = navigation.bounds;
    let expansion = null;
    const links = new Map();
    function addLink(from,to,parent,key=to) {
        const connection=getConnectionBetween(from,to);
        const gate=createExpansionGate(parent,connection);
        const access=createConnectionAccess(connection,state,loadedFarms,gate);
        links.set(key,{connection,access,active:false});
    }
    addLink(1,2,terrainRoot);
    if(pigPreview)addLink(1,10,terrainRoot,'garden-pig');
    const movementBoundsView = Object.freeze({
        get minX() { return movementBounds.minX; },
        get maxX() { return movementBounds.maxX; },
        get minZ() { return movementBounds.minZ; },
        get maxZ() { return movementBounds.maxZ; }
    });
    const navigationView = Object.freeze({
        isBlocked(x,z) { return navigation.isBlocked(x,z); },
        move(x,z,dx,dz) { return navigation.move(x,z,dx,dz); }
    });
    function rebuildNavigation() {
        const active=[...links.values()].filter(l=>l.active).map(l=>l.connection);
        const reachable=new Set([1]);
        let extended=true;
        while(extended){
            const count=reachable.size;
            for(const c of active){if(reachable.has(c.from))reachable.add(c.to);if(reachable.has(c.to))reachable.add(c.from);}
            extended=reachable.size!==count;
        }
        navigation=createWorldNavigation([...loadedFarms.values()].filter(f=>reachable.has(f.id)),active);
        movementBounds=navigation.bounds;
    }
    function prepareExpansion(id=2) {
        if (!allowsExpansion(id) || loadedFarms.has(id) || !loadedFarms.has(id-1)) return null;
        const staging=new THREE.Group();
        const farm=id===2?createVegetableFarm(staging):id===3?createBerryFarm(staging,{orchardPreview,rabbitPreview}):id===4?createOrchardFarm(staging,{pumpkinEnabled}):id===5?createPumpkinFarm(staging,{chickenPreview}):id===6?createChickenFarm(staging,{duckPreview}):id===7?createDuckFarm(staging,{rabbitPreview}):id===8?createRabbitFarm(staging,{berryShortcut:true,sheepPreview}):id===9?createSheepFarm(staging,{pigPreview}):createPigFarm(staging,{farm1Shortcut:true});
        const path=createFarmPath(staging,getConnectionBetween(id-1,id));
        if(id===8)createFarmPath(staging,getConnectionBetween(3,8));
        if(id===10)createFarmPath(staging,getConnectionBetween(1,10));
        return {staging,farm,path,id};
    }
    function commitExpansion(prepared,animate=true) {
        if(!prepared?.staging?.isGroup || prepared.farm?.id!==prepared.id || !allowsExpansion(prepared.id) || !links.has(prepared.id) || loadedFarms.has(prepared.id) || !loadedFarms.has(prepared.id-1)) return false;
        const {staging,farm,path,id}=prepared;
        terrainRoot.add(staging);
        state.unlock(id); loadedFarms.set(id,farm);
        if(id===2) { addLink(2,3,terrainRoot); expansion=Object.freeze({secondFarm:farm,path}); }
        if(id===3 && orchardPreview) addLink(3,4,terrainRoot);
        if(id===3 && rabbitPreview) addLink(3,8,terrainRoot,"berry-rabbit");
        if(id===4 && pumpkinEnabled) addLink(4,5,terrainRoot);
        if(id===5 && chickenPreview) addLink(5,6,terrainRoot);
        if(id===6 && duckPreview) addLink(6,7,terrainRoot);
        if(id===7 && rabbitPreview) addLink(7,8,terrainRoot);
        if(id===8 && sheepPreview) addLink(8,9,terrainRoot);
        if(id===9 && pigPreview) addLink(9,10,terrainRoot);
        links.get(id).access.sync(animate);
        if(id===8)links.get("berry-rabbit").access.sync(animate);
        if(id===10)links.get('garden-pig').access.sync(animate);
        update(0);
        return true;
    }
    function update(delta) {
        let changed=false;
        for(const link of links.values()) {
            link.access.update(delta);
            if(!link.active && link.access.canTraverse()) {link.active=true;changed=true;}
        }
        if(changed) rebuildNavigation();
        // Animate the flock only while the player is on the farm.
        const birdFarm=loadedFarms.get(6);
        if(birdFarm && findFarmAt(props.player.position.x,props.player.position.z)?.id===6)birdFarm.updateChickenVisuals(delta);
        const duckFarm=loadedFarms.get(7);
        if(duckFarm && findFarmAt(props.player.position.x,props.player.position.z)?.id===7)duckFarm.updateDuckVisuals(delta);
        const rabbitFarm=loadedFarms.get(8);
        if(rabbitFarm && findFarmAt(props.player.position.x,props.player.position.z)?.id===8)rabbitFarm.updateRabbitVisuals(delta);
        const sheepFarm=loadedFarms.get(9);
        if(sheepFarm && findFarmAt(props.player.position.x,props.player.position.z)?.id===9)sheepFarm.updateSheepVisuals(delta);
        const pigFarm=loadedFarms.get(10);
        if(pigFarm && findFarmAt(props.player.position.x,props.player.position.z)?.id===10)pigFarm.updatePigVisuals(delta);
    }
    if(options.testExpansion===true) commitExpansion(prepareExpansion(),false);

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
