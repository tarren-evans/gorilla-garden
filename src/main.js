import {installFarmCulling} from './world/farm-culling.js';
import {createDisplay} from './ui/display.js';
import {daylightMeter} from './ui/daylight.js';
import {farmLighting} from './world/soft-light.js';
import {nightChase} from './world/night-chase.js';
import {soundscape} from './gameplay/soundscape.js';
import {connectPad} from './input/gamepad.js';
import {fishingCamera} from './player/fishing-camera.js';
import {createWeather} from './world/seasons.js';
import './field-book.css';
import {createBook} from './ui/field-book.js';
import {fieldNotes} from './gameplay/field-notes.js';
import {familySlots} from './data/family.js';
import {packStarter} from './gameplay/market.js';
import {createWelcome} from './world/welcome.js';
import {createFarmerPicker} from './ui/farmer-picker.js';
import {trophy} from './gameplay/gorilla-finale.js';
import { TROPICAL_COLLECTION_CATALOG } from './data/tropical-collections.js';
import { createHarvestBanners } from './ui/harvest-banners.js';
import { RABBIT_COLLECTION_CATALOG } from './data/rabbit-collections.js';
import { BERRY_COLLECTION_CATALOG } from "./data/berry-collections.js";
import { createLiveCollections, createDiscoveryTracker } from './data/collections.js';
import { itemIconMarkup } from './ui/item-icons.js';
import { createCountrysideSky } from './world/countryside-sky.js';
import * as THREE from 'three';
import { createWorldRuntime } from './world/runtime.js';
import { createKeyboardInput } from './input/keyboard.js';
import { createTouchInput, combineMovementInputs } from './input/touch.js';
import { createPlayerController } from './player/controller.js';

import { createPlayerAnimation } from './player/animation.js';
import { createCameraSystem } from './player/camera.js';
import { createOverheadControls } from './player/overhead-controls.js';
import { createGameNavigation } from './ui/navigation.js';
import {
    createFarmingSystem,
    validateAdventureFarming
} from './gameplay/farming.js';

import {
    SAVE_SETTINGS,
    createAdventureStore,
    getOfflineSeconds
} from './data/adventure-save.js';
import { createPreferences } from './data/preferences.js';
import { resolveDeveloperMode, createMemoryStorage } from './data/developer-mode.js';
import './styles.css';

const app = document.querySelector('#app');

if (!app) {
    throw new Error('Application root is missing.');
}

function initialize() {
    const developerMode = resolveDeveloperMode(location, import.meta.env.DEV);
    const developerStorage = developerMode ? createMemoryStorage() : undefined;
    const slots=familySlots(developerStorage);
    const preferences = createPreferences(developerStorage);

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'default'
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 1.5)
    );

    renderer.setClearColor(0xb9e5fa);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const sky = createCountrysideSky(scene);

    const camera = new THREE.OrthographicCamera(
        -15, 15, 15, -15, 0.1, 150
    );

    camera.position.set(25, 32, 36);
    camera.lookAt(0, 0, 0);

    const ambient = new THREE.HemisphereLight(
        0xffffff,
        0x77995b,
        2.0
    );

    scene.add(ambient);

    const sunlight = new THREE.DirectionalLight(
        0xfff3d4,
        2.2
    );

    sunlight.position.set(-15, 25, 12);
    scene.add(sunlight);

    const localHost =
        location.hostname === '127.0.0.1' ||
        location.hostname === 'localhost';

    const testExpansion =
        localHost &&
        new URLSearchParams(location.search).get('expansion') === '1';

    const orchardEnabled = !testExpansion;
    const world = createWorldRuntime(scene, {
        testExpansion, sheepPreview: orchardEnabled, pigPreview: orchardEnabled, dairyPreview: orchardEnabled, horsePreview: orchardEnabled, tropicalPreview: orchardEnabled, junglePreview: orchardEnabled, finalePreview: orchardEnabled
    });

    installFarmCulling(scene,world);
    const {
        level,
        garden,
        props,
        collisions
    } = world.firstFarm;

    const blendFishing=fishingCamera();

    const plotIds = garden.plots.map(plot => plot.id);

    const adventureStore = createAdventureStore({
        storage: slots.storage,
        testExpansion,

        validate(data) {
            return validateAdventureFarming(data,plotIds,level.mission.target,testExpansion,developerMode);
        }
    });

    // Vegetable playtest is deliberately ephemeral, including legacy test saves.
    const loadedAdventure = testExpansion ? null : adventureStore.load();
    const savedAdventure = loadedAdventure?.data ?? null;

    if (savedAdventure?.unlockedFarms.includes(2) && !world.getFarmStatus(2).unlocked) {
        world.commitExpansion(world.prepareExpansion(), false);
    }
    if (savedAdventure?.unlockedFarms.includes(3)) world.commitExpansion(world.prepareExpansion(3), false);
    if (orchardEnabled && savedAdventure?.unlockedFarms.includes(4)) world.commitExpansion(world.prepareExpansion(4), false);
    if (orchardEnabled && savedAdventure?.unlockedFarms.includes(5)) world.commitExpansion(world.prepareExpansion(5), false);
    if (orchardEnabled && savedAdventure?.unlockedFarms.includes(6)) world.commitExpansion(world.prepareExpansion(6), false);
    if (orchardEnabled && savedAdventure?.unlockedFarms.includes(7)) world.commitExpansion(world.prepareExpansion(7), false);
    if (orchardEnabled && savedAdventure?.unlockedFarms.includes(8)) world.commitExpansion(world.prepareExpansion(8), false);
    if (orchardEnabled && savedAdventure?.unlockedFarms.includes(9)) world.commitExpansion(world.prepareExpansion(9), false);
    if (orchardEnabled && savedAdventure?.unlockedFarms.includes(10)) world.commitExpansion(world.prepareExpansion(10), false);
    if (orchardEnabled && savedAdventure?.unlockedFarms.includes(11)) world.commitExpansion(world.prepareExpansion(11), false);
    if (orchardEnabled && savedAdventure?.unlockedFarms.includes(12)) world.commitExpansion(world.prepareExpansion(12), false);
    if (orchardEnabled && savedAdventure?.unlockedFarms.includes(13)) world.commitExpansion(world.prepareExpansion(13), false);
    if (orchardEnabled && savedAdventure?.unlockedFarms.includes(14)) world.commitExpansion(world.prepareExpansion(14), false);
    if (orchardEnabled && savedAdventure?.unlockedFarms.includes(15)) world.commitExpansion(world.prepareExpansion(15), false);
    let firstVisit=!testExpansion && (!savedAdventure || savedAdventure.player.intro===true);
    if(!testExpansion && (!savedAdventure || Array.isArray(savedAdventure.player.friends))){
        world.dogs.search(savedAdventure?.player.friends??[]);
    }
    let adventureStarted = savedAdventure !== null;
    let resettingAdventure = false;
    let lastSaveTime = 0;
    let pausedAt = null;

    // Menu presentation is independent of gameplay camera state.
    const presentationCamera = camera.clone();
    const presentationOffset = camera.position.clone();
    const presentationFocus = new THREE.Vector3();

    function framePresentationFarm() {
        const farm = world.getCurrentFarm() ?? world.firstFarm;
        const tile = farm.tile;

        presentationFocus.set(tile.x, 0, tile.z);

        presentationCamera.position
            .copy(presentationOffset)
            .add(presentationFocus);

        presentationCamera.lookAt(presentationFocus);
        presentationCamera.zoom = 1;
        presentationCamera.updateProjectionMatrix();
        presentationCamera.updateMatrixWorld();
    }

    function resizePresentationCamera(width, height) {
        const aspect = width / height;
        const viewHeight = Math.max(33, 39 / aspect);

        presentationCamera.left = -viewHeight * aspect / 2;
        presentationCamera.right = viewHeight * aspect / 2;
        presentationCamera.top = viewHeight / 2;
        presentationCamera.bottom = -viewHeight / 2;

        presentationCamera.updateProjectionMatrix();
    }

    let reach=0;
    const playerAnimation = createPlayerAnimation(props.player, props.avatar);

    const keyboard = createKeyboardInput();



    const playerController = createPlayerController(
        props.player,
        world.movementBounds,
        undefined,
        world.navigation
    );

    if (savedAdventure) {
        const { x, z } = savedAdventure.player;

        const bounds = playerController.limits;

        const withinBounds =
            x >= bounds.minX &&
            x <= bounds.maxX &&
            z >= bounds.minZ &&
            z <= bounds.maxZ;

        if (
            withinBounds &&
            !world.navigation.isBlocked(x, z)
        ) {
            props.player.position.x = x;
            props.player.position.z = z;
            world.dogs.restore(savedAdventure.player.dog);
            world.update(0);
        }
    }

    if (garden.plots.length !== level.world.plotRows * level.world.plotColumns) {
        throw new Error('Garden plot count mismatch.');
    }

    app.innerHTML = `
        <div id="game-viewport"></div>

        <header class="game-header">
            <div class="game-brand">GORILLA GARDEN</div>
            <div class="level-badge">LEVEL ${level.id} <span class="credit-balance">${itemIconMarkup('credits')}<span class="credit-count">${level.startingCoins}</span></span></div>
        </header>

        <section class="mission-card">
            <div class="mission-title">My First Garden</div>
            <div class="mission-description">
                Grow and harvest 3 carrots!
            </div>
            <div class="mission-progress">
                Carrots: 0 / ${level.mission.target}
            </div>
        </section>

        <div class="game-footer">
            v0.0.17 // WOODLAND WONDER
        </div>

        <button
            id="camera-toggle"
            class="camera-toggle"
            type="button"
            aria-pressed="false"
        >First Person</button>

        <button
            id="camera-recenter"
            class="camera-recenter"
            type="button"
            aria-label="Recenter overhead camera"
        >Recenter</button>

        <div id="runtime-status" role="status"></div>
    `;

    const viewport = document.querySelector('#game-viewport');
    const runtimeStatus = document.querySelector('#runtime-status');

    viewport.appendChild(renderer.domElement);

    const touch = createTouchInput(app);

    let navigation = null;
    let contextLost = false;
    let previousFrame = null;
    let frameRequest = null;

    const cameraSystem = createCameraSystem({
        overhead: camera,
        player: props.player,
        avatar: props.avatar,
        viewport,
        button: document.querySelector('#camera-toggle'),
        getLookSensitivity: preferences.getLookSensitivity,
        getControllerSensitivity: preferences.getControllerSensitivity,
        onChange() {
            suspendMovement();
            overheadControls.update();
            render();
        }
    });

    const welcome=createWelcome(world,()=>{
        suspendMovement();
        cameraSystem.recenterOnPlayer();
        farming.refresh();
        saveAdventure();
    });
    const overheadControls = createOverheadControls({
        camera,
        player: props.player,
        viewport,
        button: document.querySelector('#camera-recenter'),
        bounds: world.movementBounds,
        isOverhead: () => cameraSystem.getCamera() === camera,
        setFollowPlayer: cameraSystem.setFollowPlayer,
        isFollowingPlayer: cameraSystem.isFollowingPlayer,
        recenterOnPlayer: cameraSystem.recenterOnPlayer
    });

    cameraSystem.setFollowPlayer(true);

    if (savedAdventure) {
        cameraSystem.restoreSave(savedAdventure.camera);
    }

    // Keep native browser magnification separate from the
    // application's overhead pinch-to-zoom controls.
    function blockNativeGameGesture(event) {
        if (navigation?.isPlaying() && event.cancelable) {
            event.preventDefault();
        }
    }

    for (const type of [
        'gesturestart',
        'gesturechange',
        'gestureend'
    ]) {
        app.addEventListener(
            type,
            blockNativeGameGesture,
            { passive: false }
        );
    }

    app.addEventListener('touchmove', event => {
        if (
            navigation?.isPlaying() &&
            event.touches.length > 1 &&
            event.cancelable
        ) {
            event.preventDefault();
        }
    }, { passive: false });

    viewport.addEventListener('dblclick', event => {
        if (navigation?.isPlaying()) {
            event.preventDefault();
        }
    });

    viewport.addEventListener('wheel', event => {
        if (
            cameraSystem.getCamera() !== camera ||
            event.ctrlKey ||
            event.metaKey
        ) {
            event.preventDefault();
        }
    }, { passive: false });

    const notes=fieldNotes(savedAdventure?.notes);
    const weather=createWeather(scene,sky,sunlight,ambient,props.player,notes);
    const audio=soundscape(slots.storage,world,weather);
    const lighting=farmLighting(scene,world,ambient,sunlight,slots.storage);
    const dial=daylightMeter(app);
    const chase=nightChase(app,world,notes,weather,lighting,audio);
    const harvestBanners = createHarvestBanners(app,()=>audio.enabled);
    let discoveryTracker,book;
    const farming = createFarmingSystem({
        chase,getBook:()=>book,weather,cue:audio.cue,
        getView:()=>cameraSystem.getCamera(),
        app,
        world,
        isPlaying: () => navigation?.isPlaying() === true && !navigation.mixing() && !chase.toss.active && !welcome.active && !book?.active,

        testVegetables: testExpansion,
        developer: developerMode,
        savedFarming: savedAdventure?.farming ?? null,

        offlineSeconds: savedAdventure
            ? getOfflineSeconds(savedAdventure.savedAt)
            : 0,

        onHarvest(event) { if(!event.discovery)audio.cue('harvest');reach=.48;harvestBanners.push(event); },
        onDiscovery(discovery) {
            discoveryTracker?.record(discovery);
        },
        onProgressChange() {
            return saveAdventure();
        },
        onExpansionPurchase(status, state) {
            if (!adventureStarted || resettingAdventure || testExpansion || !status.eligible || ![2,3,4,5,6,7,8,9,10,11,12,13,14,15].includes(status.nextFarmId) || world.getFarmStatus(status.nextFarmId).unlocked) return false;
            let prepared;
            try { prepared = world.prepareExpansion(status.nextFarmId); } catch (error) { console.error(error); return false; }
            if (!prepared) return false;
            const before = state.exportSave();
            if (!state.spendExpansion(status.cost)) return false;
            const ownership=[...world.getLoadedFarmIds(),status.nextFarmId];
            const nextSave=packStarter(farmSnapshot(ownership),status.nextFarmId);
            if (!saveAdventure(ownership,nextSave)) {
                state.restoreSave(before);
                return false;
            }
            world.commitExpansion(prepared);
            if(!state.restoreSave(nextSave))throw Error("Invalid starter inventory");
            return true;
        },

        onShopChange() {
            suspendMovement();
        }
    });

    const collectionCatalog = [
        ...(orchardEnabled ? TROPICAL_COLLECTION_CATALOG : BERRY_COLLECTION_CATALOG)
            .filter(entry=>entry.key!=='crop:goldenCarrot'||savedAdventure?.farming.inventory.goldenHarvested)
            .map(entry=>entry.key==='crop:goldenCarrot'?{...entry,name:'Golden Carrot (legacy)'}:entry),
        trophy
    ];
    const collectionCounts = () => orchardEnabled ? {...farming.state.berryCounts(),...farming.state.orchardCounts(),...farming.state.pumpkinCounts(),...farming.state.chickenCounts(),...farming.state.duckCounts(),...farming.state.rabbitCounts(),...farming.state.sheepCounts(),...farming.state.pigCounts(),...farming.state.dairyCounts(),...farming.state.horseCounts(),...farming.state.tropicalCounts(),[trophy.key]:Number(farming.state.finale.earned)} : farming.state.berryCounts();
    discoveryTracker = createDiscoveryTracker(savedAdventure?.collections, () => farming.state.exportSave(), collectionCounts, collectionCatalog);
    const collections = createLiveCollections({
        readFarming: () => farming.state.exportSave(),
        readUnlockedFarms: () => world.getLoadedFarmIds(),
        readCounts: collectionCounts,
        catalog: collectionCatalog
    });

    function farmSnapshot(ownership){return farming.state.exportSave({berryUnlocked:ownership.includes(3),orchardUnlocked:ownership.includes(4),pumpkinUnlocked:ownership.includes(5),chickenUnlocked:ownership.includes(6),duckUnlocked:ownership.includes(7),rabbitUnlocked:ownership.includes(8),sheepUnlocked:ownership.includes(9),pigUnlocked:ownership.includes(10),dairyUnlocked:ownership.includes(11),horseUnlocked:ownership.includes(12),tropicalUnlocked:ownership.includes(13),jungleUnlocked:ownership.includes(14),finaleUnlocked:ownership.includes(15)});}
    function saveAdventure(ownership = world.getLoadedFarmIds(),snapshot=null) {
        if (testExpansion) return false;
        if (!adventureStarted || resettingAdventure) {
            return false;
        }

        const success = adventureStore.save({
            notes,
            farming: snapshot??farmSnapshot(ownership),
            collections: discoveryTracker.exportSave(),

            player: {
                x: (world.playground.origin??props.player.position).x,
                z: (world.playground.origin??props.player.position).z,
                dog: world.dogs.companion,
                friends: world.dogs.friends,
                intro: welcome.active
            },

            camera: cameraSystem.exportSave(),
            unlockedFarms: ownership
        });

        lastSaveTime = performance.now();

        if (!success) {
            console.warn(
                '[Gorilla Garden] Save unavailable:',
                adventureStore.getLastError()
            );

            runtimeStatus.textContent =
                'Progress could not be saved on this device.';
        } else if (
            runtimeStatus.textContent ===
            'Progress could not be saved on this device.'
        ) {
            runtimeStatus.textContent = '';
        }

        return success;
    }

    function pauseGrowth() {
        if (pausedAt === null) {
            pausedAt = Date.now();
        }
    }

    function resumeGrowth() {
        if (pausedAt === null) return;

        const elapsed = getOfflineSeconds(pausedAt);
        pausedAt = null;

        farming.state.update(elapsed);
        farming.refresh();
    }

    function suspendMovement() {
        keyboard.clear();
        touch.clear();
        cameraSystem.clearLook();
        overheadControls.clear();
        playerController.stop();
        playerAnimation.reset();
        previousFrame = null;
    }

    const devOptions = { credits: false, seeds: false, water: false, growth: false };
    const display = createDisplay(app, slots.storage);
    let devFps = null;
    let devSampleTime = 0, devSampleFrames = 0, devSampleSeconds = 0;
    function frame(timestamp) {
        frameRequest = null;

        if (
            contextLost ||
            document.hidden ||
            (!navigation?.isPlaying() || navigation.mixing())
        ) {
            previousFrame = null;
            return;
        }

        synchronizeViewport();

        const delta = previousFrame === null
            ? 0
            : (timestamp - previousFrame) / 1000;

        previousFrame = timestamp;
        display.tick(delta,renderer.info.render,cameraSystem.getCamera()!==camera);

        if(chase.toss.active){
            chase.update(Math.min(.1,delta),false);
            if(chase.toss.active){
                render();scheduleFrame();return;
            }
            app.classList.remove('bramble-flight');
            suspendMovement();cameraSystem.recenterOnPlayer();
            farming.refresh();
        }
        if(welcome.active)welcome.update(delta);
        else if (book.active||farming.isShopOpen()||farming.harvest?.active||world.playground.riding) {
            playerController.stop();
        } else {
            playerController.update(
                delta,
                combineMovementInputs(
                    combineMovementInputs(keyboard.getDirection(),pad.direction()),
                    touch.getDirection()
                ),
                cameraSystem.getCamera()
            );
        }

        world.update(delta,weather.clock);
        sky.setCloudVisibility(cameraSystem.getCamera() !== camera);
        sky.update(delta);
        const paused=welcome.active||book.active||farming.isShopOpen()||farming.harvest?.active||!!app.querySelector('dialog[open]');
        if(!paused)weather.update(delta,lighting.spooky);
        dial.update(weather.clock,paused);
        lighting.update(weather.clock,weather.rainLevel);
        chase.update(Math.min(.1,delta),paused,cameraSystem.getCamera());
        if(chase.toss.active){
            app.classList.add('bramble-flight');
            suspendMovement();render();scheduleFrame();return;
        }
        playerAnimation.update(delta);
        if(reach>0&&!welcome.active&&!farming.harvest?.active){
            reach=Math.max(0,reach-delta);
            const motion=Math.sin(Math.PI*reach/.48);
            props.avatar.getObjectByName('Right Shoulder').rotation.x-=motion*1.22;
            props.avatar.getObjectByName('Walk Rig').rotation.x+=motion*.19;
        }
        cameraSystem.update(delta);
        overheadControls.update();
        if (developerMode) {
            farming.state.developerTick({ ...devOptions, vegetables: world.getLoadedFarmIds().includes(2) });
            if (devFps && delta > 0) {
                devSampleFrames++; devSampleSeconds += delta;
                if (performance.now() - devSampleTime >= 500) {
                    devFps.textContent = `${Math.round(devSampleFrames / devSampleSeconds)} FPS | ${renderer.info.render.calls} calls | ${renderer.info.render.triangles} tris`;
                    devSampleTime = performance.now(); devSampleFrames = 0; devSampleSeconds = 0;
                }
            }
        }
        if(!welcome.active)book.update(Math.min(.1,delta));
        farming.update(delta);
        if(welcome.active)audio.blend(Math.min(delta,.1));
        else audio.update(Math.min(delta,.1));

        if (
            performance.now() - lastSaveTime >=
            SAVE_SETTINGS.autosaveMilliseconds
        ) {
            if(display.diagnostics && !testExpansion && adventureStarted && !resettingAdventure){
                const start=performance.now();
                const success=saveAdventure();
                display.autosave(performance.now()-start,success);
            }else saveAdventure();
        }

        render();

        scheduleFrame();
    }

    function scheduleFrame() {
        if (
            frameRequest === null &&
            !contextLost &&
            !document.hidden &&
            navigation?.isPlaying()
        ) {
            frameRequest = requestAnimationFrame(frame);
        }
    }

    function pauseFrames() {
        suspendMovement();

        if (frameRequest !== null) {
            cancelAnimationFrame(frameRequest);
            frameRequest = null;
        }
    }

    window.addEventListener('blur', suspendMovement);

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            pauseFrames();
            resumeGrowth();
            saveAdventure();
            pauseGrowth();
        } else {
            resumeGrowth();
            saveAdventure();

            if (!navigation?.isPlaying()) {
                pauseGrowth();
            }

            previousFrame = null;
            render();
            scheduleFrame();
        }
    });

    window.addEventListener('pagehide', () => {
        resumeGrowth();
        saveAdventure();
        pauseGrowth();
    });

    window.addEventListener('pageshow', event => {
        if (event.persisted) {
            resumeGrowth();
            saveAdventure();

            if (!navigation?.isPlaying()) {
                pauseGrowth();
            }
        }
    });

    let indoorZoom=1;
    function render() {
        if (contextLost) return;

        if (navigation?.isPlaying()) {
            sky.setCloudVisibility(cameraSystem.getCamera() !== camera);
            world.homestead.userData.cutaway(props.player.position,cameraSystem.getCamera()===camera&&!welcome.active&&!book?.actions3D.active);
            if(book?.actions3D.active)return book.actions3D.render(renderer,scene,viewportWidth/viewportHeight);
            if(chase.toss.active)return chase.toss.render(renderer,scene,sky,viewportWidth/viewportHeight);
            if(welcome.active)return welcome.render(renderer,scene,sky,viewportWidth/viewportHeight);
            if(farming.harvest?.active){
                farming.harvest.render(renderer,scene,props.player,viewportWidth/viewportHeight);
                return;
            }
            if(world.playground.fishingView){
                const mix=world.playground.fishingBlend;
                const view=blendFishing(cameraSystem.getCamera(),world.playground.fishingView(viewportWidth/viewportHeight),mix);
                const visible=props.avatar.visible;
                props.avatar.visible=visible&&mix<.78;
                sky.setCloudVisibility(true);
                sky.follow(view);
                try {renderer.render(scene,view);}
                finally {props.avatar.visible=visible;}
                return;
            }
            sky.follow(cameraSystem.getCamera());
            const view=cameraSystem.getCamera();
            if(view===camera){
                const base=view.zoom;
                const indoor=world.homestead.userData.house.inside(props.player.position);
                indoorZoom+=((indoor?2.65:1)-indoorZoom)*.14;
                if(Math.abs(indoorZoom-1)<.001)indoorZoom=1;
                view.zoom=base*indoorZoom;view.updateProjectionMatrix();
                try{renderer.render(scene,view);}finally{view.zoom=base;view.updateProjectionMatrix();}
            }else sky.renderFirstPerson(renderer,view,display.distance);
            return;
        }

        // The avatar may be hidden during first-person gameplay.
        // Restore its exact visibility after rendering the menu.
        const previousVisibility = props.avatar.visible;

        try {
            props.avatar.visible = true;
            sky.setCloudVisibility(true);
            sky.follow(presentationCamera);
            renderer.render(scene, presentationCamera);
        } finally {
            props.avatar.visible = previousVisibility;
        }
    }

    let viewportWidth = 0;
    let viewportHeight = 0;
    let viewportPixelRatio = 0;

    function synchronizeViewport(force = false) {
        if (contextLost || document.hidden) return false;

        const width = viewport.clientWidth;
        const height = viewport.clientHeight;

        if (width <= 0 || height <= 0) return false;

        const pixelRatio = Math.min(
            window.devicePixelRatio || 1,
            Math.sqrt(2300000/(width*height)),1.5
        );

        const dimensionsChanged =
            width !== viewportWidth ||
            height !== viewportHeight;

        if (
            !force &&
            !dimensionsChanged &&
            pixelRatio === viewportPixelRatio
        ) {
            return false;
        }

        if (dimensionsChanged) {
            suspendMovement();
        }

        cameraSystem.resize(width, height);
        resizePresentationCamera(width, height);

        if (renderer.getPixelRatio() !== pixelRatio) {
            renderer.setPixelRatio(pixelRatio);
        }

        renderer.setSize(width, height, false);

        viewportWidth = width;
        viewportHeight = height;
        viewportPixelRatio = pixelRatio;

        return true;
    }

    function resize() {
        if (synchronizeViewport()) {
            render();
        }
    }

    renderer.domElement.addEventListener(
        'webglcontextlost',
        (event) => {
            event.preventDefault();
            contextLost = true;
            pauseFrames();
            runtimeStatus.textContent =
                'Garden graphics paused. Please wait...';
        }
    );

    renderer.domElement.addEventListener(
        'webglcontextrestored',
        () => {
            contextLost = false;
            runtimeStatus.textContent = '';
            synchronizeViewport(true);
            render();
            scheduleFrame();
        }
    );

    window.addEventListener('resize', resize);

    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', resize);
    }

    if (typeof ResizeObserver !== 'undefined') {
        const viewportObserver = new ResizeObserver(resize);
        viewportObserver.observe(viewport);
    }

    window.addEventListener('pageshow', resize);

    book=createBook({app,world,weather,state:farming.state,notes,save:()=>testExpansion||saveAdventure(),stop:suspendMovement});
    navigation = createGameNavigation({
        display,
        audio,
        lighting,
        onMix(open){
            if(open)pauseFrames();
            else {suspendMovement();scheduleFrame();}
        },
        farmerPicker: createFarmerPicker({app, world, renderer, storage: slots.storage, slots: developerMode||testExpansion?null:slots, temporaryMode: developerMode, redraw: render}),
        app,
        world,
        preferences,
        hasSavedAdventure: savedAdventure !== null,
        getCollections: () => {
            const unseen = new Set(discoveryTracker.getUnseen());
            return collections.getEntries().map(entry => ({ ...entry, isNew: unseen.has(entry.key) }));
        },
        onCollectionViewed() {
            if (discoveryTracker.acknowledge()) saveAdventure();
        },

        onEnterGame() {
            display.enter();
            audio.play(true);
            if(firstVisit){
                firstVisit=false;
                welcome.start();
            }
            adventureStarted = true;
            resumeGrowth();
            saveAdventure();
            suspendMovement();
            synchronizeViewport();
            overheadControls.update();
            render();
            scheduleFrame();
        },

        onLeaveGame() {
            audio.play(false);chase.hide();dial.hide();app.classList.remove('bramble-flight');
            harvestBanners.clear();
            book.close();
            farming.closeShop();
            pauseFrames();
            saveAdventure();
            pauseGrowth();
            framePresentationFarm();
            render();
        },

        onNewAdventure() {
            resettingAdventure = true;

            if (!testExpansion && !adventureStore.clear()) {
                resettingAdventure = false;

                window.alert(
                    'Your adventure could not be reset. Please try again.'
                );

                return;
            }

            window.location.reload();
        }
    });

    const pad=connectPad({touch,navigation,book,farming,camera:cameraSystem,overhead:overheadControls,
        storage:slots.storage,locked:()=>chase.toss.active||welcome.active||book.actions3D.active||farming.harvest?.active});
    if (developerMode) {
        const badge = document.createElement('div');
        badge.textContent = 'DEV SANDBOX - no persistent progress';
        badge.setAttribute('role', 'status');
        Object.assign(badge.style, {
            position: 'fixed', top: '0', left: '50%', transform: 'translateX(-50%)',
            zIndex: '9999', background: '#78350f', color: '#fff',
            padding: '4px 10px', fontSize: '12px', pointerEvents: 'none'
        });
        document.body.append(badge);
        const panel = document.createElement('details');
        Object.assign(panel.style, {position:'fixed', top:'28px', right:'8px', zIndex:'10000', background:'#25351f', color:'white', padding:'8px', maxHeight:'70vh', overflow:'auto', fontSize:'14px'});
        const summary = document.createElement('summary');
        summary.textContent = 'DEV TOOLS'; panel.append(summary);
        for (const [key,label] of Object.entries({credits:'Infinite credits',seeds:'Unlimited seeds',water:'Unlimited water',growth:'Instant watered growth'})) {
            const row = document.createElement('label'); row.style.display = 'block';
            const input = document.createElement('input'); input.type = 'checkbox';
            input.addEventListener('change', () => { devOptions[key] = input.checked; });
            row.append(input, label); panel.append(row);
        }
        const button = (label, action) => {
            const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
            b.style.display = 'block'; b.style.margin = '6px 0';
            b.addEventListener('click', () => { if (navigation?.isPlaying()) action(); }); panel.append(b);
        };
        const select = document.createElement('select');
        function refreshFarms() {
            select.replaceChildren(...world.getLoadedFarmIds().map(id => new Option(`Farm ${id}`, String(id))));
        }
        button('Unlock through Berry Garden', () => {
            if (!world.getLoadedFarm(2)) world.commitExpansion(world.prepareExpansion(), false);
            if (!world.getLoadedFarm(3)) world.commitExpansion(world.prepareExpansion(3), false);
            farming.refresh(); refreshFarms(); saveAdventure();
        });
        button('Unlock through Duck Pond', () => {
            if(!orchardEnabled)return;
            for(let id=2;id<=7;id++){
                if(world.getLoadedFarm(id))continue;
                const prepared=world.prepareExpansion(id);
                if(!prepared||!world.commitExpansion(prepared,false))break;
            }
            farming.refresh();refreshFarms();saveAdventure();
        });
        button('Unlock through Rabbit Garden', () => {
            if(!orchardEnabled)return;
            for(let id=2;id<=8;id++){
                if(world.getLoadedFarm(id))continue;
                const prepared=world.prepareExpansion(id);
                if(!prepared||!world.commitExpansion(prepared,false))break;
            }
            farming.refresh();refreshFarms();saveAdventure();
        });
        button('Unlock all built farms', () => {
            if (!world.getLoadedFarm(2)) world.commitExpansion(world.prepareExpansion(), false);
            if (!world.getLoadedFarm(3)) world.commitExpansion(world.prepareExpansion(3), false);
            if (orchardEnabled && !world.getLoadedFarm(4)) world.commitExpansion(world.prepareExpansion(4), false);
            if (orchardEnabled && !world.getLoadedFarm(5)) {
                const prepared=world.prepareExpansion(5);
                if(prepared)world.commitExpansion(prepared,false);
            }
            if (orchardEnabled && !world.getLoadedFarm(6)) {
                const prepared=world.prepareExpansion(6);
                if(prepared)world.commitExpansion(prepared,false);
            }
            if (orchardEnabled && !world.getLoadedFarm(7)) {
                const prepared=world.prepareExpansion(7);
                if(prepared)world.commitExpansion(prepared,false);
            }
            if (orchardEnabled && !world.getLoadedFarm(8)) {
                const prepared=world.prepareExpansion(8);
                if(prepared)world.commitExpansion(prepared,false);
            }
            if (orchardEnabled && !world.getLoadedFarm(9)) {
                const prepared=world.prepareExpansion(9);
                if(prepared)world.commitExpansion(prepared,false);
            }
            if (orchardEnabled && !world.getLoadedFarm(10)) {
                const prepared=world.prepareExpansion(10);
                if(prepared)world.commitExpansion(prepared,false);
            }
            if (orchardEnabled && !world.getLoadedFarm(11)) {
                const prepared=world.prepareExpansion(11);
                if(prepared)world.commitExpansion(prepared,false);
            }
            if (orchardEnabled && !world.getLoadedFarm(12)) {
                const prepared=world.prepareExpansion(12);
                if(prepared)world.commitExpansion(prepared,false);
            }
            if (orchardEnabled && !world.getLoadedFarm(13)) {
                const prepared=world.prepareExpansion(13);
                if(prepared)world.commitExpansion(prepared,false);
            }
            if (orchardEnabled && !world.getLoadedFarm(14)) {
                const prepared=world.prepareExpansion(14);
                if(prepared)world.commitExpansion(prepared,false);
            }
            if (orchardEnabled && !world.getLoadedFarm(15)) {
                const prepared=world.prepareExpansion(15);
                if(prepared)world.commitExpansion(prepared,false);
            }
            farming.refresh(); refreshFarms(); saveAdventure();
        });
        refreshFarms(); panel.append(select);
        button('Travel to farm', () => {
            const farm = world.getLoadedFarm(Number(select.value));
            if (!farm) return;
            const bounds = playerController.limits;
            for (let radius = 0; radius <= 8; radius++) {
                for (let dx = -radius; dx <= radius; dx++) for (let dz = -radius; dz <= radius; dz++) {
                    const x = farm.tile.x + dx, z = farm.tile.z + dz;
                    if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ || world.navigation.isBlocked(x,z)) continue;
                    farming.closeShop(); suspendMovement(); world.playground.finish(); props.player.position.x = x; props.player.position.z = z;
                    farming.refresh(); saveAdventure(); return;
                }
            }
        });
        const fpsLabel = document.createElement('label'); const fpsToggle = document.createElement('input'); fpsToggle.type = 'checkbox';
        const fps = document.createElement('span'); fpsToggle.addEventListener('change', () => { devFps = fpsToggle.checked ? fps : null; devSampleFrames = 0; devSampleSeconds = 0; devSampleTime = performance.now(); fps.textContent = ''; });
        fpsLabel.append(fpsToggle, 'FPS ', fps); panel.append(fpsLabel);
        button('Reset sandbox', () => location.reload());
        document.body.append(panel);
    }
    if (savedAdventure) {
        saveAdventure();
    }

    pauseGrowth();
    if (testExpansion) runtimeStatus.textContent = "VEGETABLE PLAYTEST - progress is not saved";

    framePresentationFarm();
    resize();
    render();

    console.info(
        '[Gorilla Garden] Adventure:',
        loadedAdventure?.recovered
            ? 'Recovery save restored'
            : savedAdventure
                ? 'Saved adventure restored'
                : 'New adventure'
    );

    console.info('[Gorilla Garden] Renderer initialized');
    console.info('[Gorilla Garden] Three.js revision:', THREE.REVISION);
    console.info('[Gorilla Garden] Garden plots:', garden.plots.length);
    console.info('[Gorilla Garden] Loaded farms:', world.getLoadedFarmIds());
    console.info('[Gorilla Garden] Expansion test:', testExpansion);
    console.info('[Gorilla Garden] Draw calls:', renderer.info.render.calls);
    console.info('[Gorilla Garden] Triangles:', renderer.info.render.triangles);
    console.info('[Gorilla Garden] Pixel ratio:', renderer.getPixelRatio());
}

const boot = document.getElementById('garden-boot');
try {
    initialize();
    // Keep the splash over the canvas until the menu has painted.
    if (boot) requestAnimationFrame(() => requestAnimationFrame(() => {
        boot.classList.add('ready');
        boot.addEventListener('transitionend', () => boot.remove(), { once: true });
        setTimeout(() => boot.remove(), 250);
    }));
} catch (error) {
    boot?.remove();
    console.error('[Gorilla Garden]', error);

    app.textContent = 'The garden could not load. Please refresh.';

    app.classList.add('startup-error');
}
