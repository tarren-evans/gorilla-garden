import * as THREE from 'three';
import { createWorldRuntime } from './world/runtime.js';
import { createKeyboardInput } from './input/keyboard.js';
import { createTouchInput, combineMovementInputs } from './input/touch.js';
import { createPlayerController } from './player/controller.js';

import { createPlayerAnimation } from './player/animation.js';
import { createCameraSystem } from './player/camera.js';
import { createOverheadControls } from './player/overhead-controls.js';
import { createGameNavigation } from './ui/navigation.js';
import { createFarmingSystem } from './gameplay/farming.js';
import './styles.css';

const app = document.querySelector('#app');

if (!app) {
    throw new Error('Application root is missing.');
}

function initialize() {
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

    const world = createWorldRuntime(scene, {
        testExpansion
    });

    const {
        level,
        garden,
        props,
        collisions
    } = world.firstFarm;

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

    const playerAnimation = createPlayerAnimation(props.player, props.avatar);

    const keyboard = createKeyboardInput();



    const playerController = createPlayerController(
        props.player,
        world.movementBounds,
        undefined,
        world.navigation
    );

    if (garden.plots.length !== level.world.plotRows * level.world.plotColumns) {
        throw new Error('Garden plot count mismatch.');
    }

    app.innerHTML = `
        <div id="game-viewport"></div>

        <header class="game-header">
            <div class="game-brand">GORILLA GARDEN</div>
            <div class="level-badge">LEVEL ${level.id} | Coins: ${level.startingCoins}</div>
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
            v0.0.1 // FIRST HARVEST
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
        onChange() {
            suspendMovement();
            overheadControls.update();
            render();
        }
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

    const farming = createFarmingSystem({
        app,
        world,
        isPlaying: () => navigation?.isPlaying() === true,
        onShopChange() {
            suspendMovement();
        }
    });

    function suspendMovement() {
        keyboard.clear();
        touch.clear();
        cameraSystem.clearLook();
        overheadControls.clear();
        playerController.stop();
        playerAnimation.reset();
        previousFrame = null;
    }

    function frame(timestamp) {
        frameRequest = null;

        if (
            contextLost ||
            document.hidden ||
            !navigation?.isPlaying()
        ) {
            previousFrame = null;
            return;
        }

        synchronizeViewport();

        const delta = previousFrame === null
            ? 0
            : (timestamp - previousFrame) / 1000;

        previousFrame = timestamp;

        if (farming.isShopOpen()) {
            playerController.stop();
        } else {
            playerController.update(
                delta,
                combineMovementInputs(
                    keyboard.getDirection(),
                    touch.getDirection()
                ),
                cameraSystem.getCamera()
            );
        }

        playerAnimation.update(delta);
        cameraSystem.update(delta);
        overheadControls.update();
        farming.update(delta);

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
        } else {
            previousFrame = null;
            scheduleFrame();
        }
    });

    function render() {
        if (contextLost) return;

        if (navigation?.isPlaying()) {
            renderer.render(scene, cameraSystem.getCamera());
            return;
        }

        // The avatar may be hidden during first-person gameplay.
        // Restore its exact visibility after rendering the menu.
        const previousVisibility = props.avatar.visible;

        try {
            props.avatar.visible = true;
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
            1.5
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

    navigation = createGameNavigation({
        app,
        world,

        onEnterGame() {
            suspendMovement();
            synchronizeViewport();
            overheadControls.update();
            render();
            scheduleFrame();
        },

        onLeaveGame() {
            farming.closeShop();
            pauseFrames();
            framePresentationFarm();
            render();
        },

        onNewAdventure() {
            // Persistent progress will be integrated with farming.
            // At this stage a new adventure resets only this session.
            window.location.reload();
        }
    });

    framePresentationFarm();
    resize();
    render();

    console.info('[Gorilla Garden] Renderer initialized');
    console.info('[Gorilla Garden] Three.js revision:', THREE.REVISION);
    console.info('[Gorilla Garden] Garden plots:', garden.plots.length);
    console.info('[Gorilla Garden] Loaded farms:', world.getLoadedFarmIds());
    console.info('[Gorilla Garden] Expansion test:', testExpansion);
    console.info('[Gorilla Garden] Draw calls:', renderer.info.render.calls);
    console.info('[Gorilla Garden] Triangles:', renderer.info.render.triangles);
    console.info('[Gorilla Garden] Pixel ratio:', renderer.getPixelRatio());
}

try {
    initialize();
} catch (error) {
    console.error('[Gorilla Garden]', error);

    app.textContent = 'The garden could not load. Please refresh.';

    app.classList.add('startup-error');
}