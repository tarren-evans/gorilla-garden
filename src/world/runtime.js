import {animalShelter} from './animal-shelter.js';
import {createPlayground} from './playground.js';
import {fitCrateObstacle} from './selling-crate.js';
import {createJefe} from './jefe.js';
import {createSeasonalFields} from './seasonal-fields.js';
import {createGeese} from './geese.js';
import {createDogs} from './dogs.js';
import {addHaystacks} from './haystacks.js';
import {createHomestead} from './homestead.js';
import {bridgeX,elevation,homeRegions,homeSolids,atHome} from './homestead-layout.js';
import {addWalkways} from './walkways.js';
import {createGorillaFarm} from './gorilla-farm.js';
import {createJungleFarm} from './jungle-farm.js';
import {createTropicalFarm} from './tropical-farm.js';
import {createHorseFarm} from './horse-farm.js';
import {createDairyFarm} from './dairy-farm.js';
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
    const ground=createCountryside(countrysideRoot);
    const clearField=createSeasonalFields(countrysideRoot);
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
    const dairyPreview=pigPreview && options.dairyPreview===true;
    const horsePreview=dairyPreview && options.horsePreview===true;
    const tropicalPreview=horsePreview && options.tropicalPreview===true;
    const junglePreview=tropicalPreview && options.junglePreview===true;
    const finalePreview=junglePreview && options.finalePreview===true;
    const allowsExpansion = id => id === 2 || id === 3 || (id === 4 && orchardPreview) || (id === 5 && pumpkinEnabled) || (id === 6 && chickenPreview) || (id === 7 && duckPreview) || (id === 8 && rabbitPreview) || (id === 9 && sheepPreview) || (id === 10 && pigPreview) || (id === 11 && dairyPreview) || (id === 12 && horsePreview) || (id === 13 && tropicalPreview) || (id === 14 && junglePreview) || (id === 15 && finalePreview);
    const state = createWorldState();
    const loadedFarms = new Map();
    const shelters=animalShelter(loadedFarms);

    const level = getLevelConfig(1);
    const tile = getFarmTile(1);
    const definition = getFarmDefinition(1);

    const garden = createGarden(
        terrainRoot,
        level,
        farmFenceOpenings(1, pigPreview?[2,10]:[2],{north:2,northCenter:bridgeX})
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

    const floorY=props.player.position.y;
    const homestead=createHomestead(terrainRoot);
    const playground=createPlayground(homestead,actorRoot,props.player);
    const extension={regions:homeRegions,obstacles:homeSolids};
    addWalkways(firstFarm);
    loadedFarms.set(1, firstFarm);

    let navigation = createWorldNavigation([firstFarm], [],extension);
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
    let revision=0,animalClock=0;
    const navigationView = Object.freeze({
        get revision(){return revision;},
        isBlocked(x,z) { return navigation.isBlocked(x,z); },
        move(x,z,dx,dz) { return navigation.move(x,z,dx,dz); }
    });
    let sound;
    const flyover=createGeese(countrysideRoot);
    const jefe=createJefe(actorRoot,props.player,navigationView);
    const dogs=createDogs(actorRoot,props.player,navigationView,id=>loadedFarms.has(id));
    function rebuildNavigation() {
        revision++;
        const active=[...links.values()].filter(l=>l.active).map(l=>l.connection);
        const reachable=new Set([1]);
        let extended=true;
        while(extended){
            const count=reachable.size;
            for(const c of active){if(reachable.has(c.from))reachable.add(c.to);if(reachable.has(c.to))reachable.add(c.from);}
            extended=reachable.size!==count;
        }
        navigation=createWorldNavigation([...loadedFarms.values()].filter(f=>reachable.has(f.id)),active,extension);
        movementBounds=navigation.bounds;
    }
    function prepareExpansion(id=2) {
        if (!allowsExpansion(id) || loadedFarms.has(id) || !loadedFarms.has(id-1)) return null;
        const staging=new THREE.Group();
        const farm=id===2?createVegetableFarm(staging):id===3?createBerryFarm(staging,{orchardPreview,rabbitPreview}):id===4?createOrchardFarm(staging,{pumpkinEnabled}):id===5?createPumpkinFarm(staging,{chickenPreview}):id===6?createChickenFarm(staging,{duckPreview,finalePreview}):id===7?createDuckFarm(staging,{rabbitPreview}):id===8?createRabbitFarm(staging,{berryShortcut:true,sheepPreview,tropicalShortcut:tropicalPreview}):id===9?createSheepFarm(staging,{pigPreview}):id===10?createPigFarm(staging,{farm1Shortcut:true,dairyPreview}):id===11?createDairyFarm(staging,{horsePreview}):id===12?createHorseFarm(staging,{tropicalPreview}):id===13?createTropicalFarm(staging,{rabbitShortcut:true,junglePreview}):id===14?createJungleFarm(staging,{finalePreview}):createGorillaFarm(staging);
        if(id<=13)fitCrateObstacle(farm);
        addHaystacks(farm);
        addWalkways(farm);
        if(id===15)createFarmPath(staging,getConnectionBetween(6,15));
        const path=createFarmPath(staging,getConnectionBetween(id-1,id));
        if(id===8)createFarmPath(staging,getConnectionBetween(3,8));
        if(id===10)createFarmPath(staging,getConnectionBetween(1,10));
        if(id===13)createFarmPath(staging,getConnectionBetween(8,13));
        return {staging,farm,path,id};
    }
    function commitExpansion(prepared,animate=true) {
        if(!prepared?.staging?.isGroup || prepared.farm?.id!==prepared.id || !allowsExpansion(prepared.id) || !links.has(prepared.id) || loadedFarms.has(prepared.id) || !loadedFarms.has(prepared.id-1)) return false;
        const {staging,farm,path,id}=prepared;
        terrainRoot.add(staging);
        state.unlock(id); loadedFarms.set(id,farm);
        clearField(id);
        if(id===2) { addLink(2,3,terrainRoot); expansion=Object.freeze({secondFarm:farm,path}); }
        if(id===3 && orchardPreview) addLink(3,4,terrainRoot);
        if(id===3 && rabbitPreview) addLink(3,8,terrainRoot,"berry-rabbit");
        if(id===4 && pumpkinEnabled) addLink(4,5,terrainRoot);
        if(id===5 && chickenPreview) addLink(5,6,terrainRoot);
        if(id===6 && finalePreview)addLink(6,15,terrainRoot,'chicken-gorilla');
        if(id===6 && duckPreview) addLink(6,7,terrainRoot);
        if(id===7 && rabbitPreview) addLink(7,8,terrainRoot);
        if(id===8 && tropicalPreview)addLink(8,13,terrainRoot,'rabbit-tropical');
        if(id===8 && sheepPreview) addLink(8,9,terrainRoot);
        if(id===9 && pigPreview) addLink(9,10,terrainRoot);
        if(id===10 && dairyPreview)addLink(10,11,terrainRoot);
        if(id===11 && horsePreview)addLink(11,12,terrainRoot);
        if(id===12 && tropicalPreview)addLink(12,13,terrainRoot);
        if(id===13 && junglePreview)addLink(13,14,terrainRoot);
        if(id===14 && finalePreview)addLink(14,15,terrainRoot);
        if(id===13)links.get('rabbit-tropical').access.sync(animate);
        if(id===15)links.get('chicken-gorilla').access.sync(animate);
        links.get(id).access.sync(animate);
        if(id===8)links.get("berry-rabbit").access.sync(animate);
        if(id===10)links.get('garden-pig').access.sync(animate);
        update(0);
        return true;
    }
    function update(delta,clock=animalClock) {
        animalClock=clock;
        const p=props.player.position;
        p.y=floorY+elevation(p.x,p.z);
        let changed=false;
        for(const link of links.values()) {
            link.access.update(delta);
            if(!link.active && link.access.canTraverse()) {link.active=true;changed=true;}
        }
        if(changed) rebuildNavigation();
        shelters.update(clock);
        dogs.update(delta,playground.origin??p,clock);
        homestead.userData.house.update(delta,p,dogs);
        playground.update(delta,dogs.sheltered);
        jefe.update(delta);
        flyover(delta,p,sound,dogs.sheltered);
        ground.userData.updateRiver(delta,p,sound,dogs.sheltered);
        // Animate the flock only while the player is on the farm.
        if(getCurrentFarm()?.id===15)loadedFarms.get(15).animate(delta,props.player.position);
        if(getCurrentFarm()?.id===14)loadedFarms.get(14).animate(delta,props.player.position);
        if(shelters.active)return;
        const birdFarm=loadedFarms.get(6);
        if(birdFarm && findFarmAt(props.player.position.x,props.player.position.z)?.id===6)birdFarm.updateChickenVisuals(delta);
        const duckFarm=loadedFarms.get(7);
        if(duckFarm && findFarmAt(props.player.position.x,props.player.position.z)?.id===7)duckFarm.updateDuckVisuals(delta);
        const rabbitFarm=loadedFarms.get(8);
        if(rabbitFarm && findFarmAt(props.player.position.x,props.player.position.z)?.id===8)rabbitFarm.updateRabbitVisuals(delta);
        const sheepFarm=loadedFarms.get(9);
        if(sheepFarm && findFarmAt(props.player.position.x,props.player.position.z)?.id===9)sheepFarm.updateSheepVisuals(delta);
        const ranch=loadedFarms.get(12);
        if(ranch && findFarmAt(props.player.position.x,props.player.position.z)?.id===12)ranch.updateHorseVisuals(delta);
        const dairy=loadedFarms.get(11);
        if(dairy && findFarmAt(props.player.position.x,props.player.position.z)?.id===11)dairy.updateDairyVisuals(delta);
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
        homestead, dogs, jefe, playground,
        openRoads:()=>[...links.values()].filter(l=>l.active).map(l=>l.connection),
        get sheltered(){return dogs.sheltered;},
        onSound(fn){sound=fn;},
        isAtHome:()=>atHome(props.player.position.x,props.player.position.z),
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
