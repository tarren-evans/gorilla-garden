import * as THREE from 'three';
import { createFirstPersonLimbs } from './first-person-limbs.js';
import {
    LOOK_SETTINGS,
    calculateLookDelta
} from '../data/preferences.js';

export function createCameraSystem({
    overhead,
    player,
    avatar,
    viewport,
    button,
    onChange,
    getLookSensitivity = () => LOOK_SETTINGS.defaultValue,
    getControllerSensitivity = () => LOOK_SETTINGS.defaultValue
}) {
    const firstPerson = new THREE.PerspectiveCamera(
        LOOK_SETTINGS.fieldOfView, 1, 0.08, 150
    );

    const limbs = createFirstPersonLimbs(player, avatar);
    firstPerson.layers.enable(1);

    function enforceFirstPersonProjection() {
        if (
            firstPerson.zoom !== 1 ||
            firstPerson.fov !== LOOK_SETTINGS.fieldOfView
        ) {
            firstPerson.zoom = 1;
            firstPerson.fov = LOOK_SETTINGS.fieldOfView;
            firstPerson.updateProjectionMatrix();
        }
    }

    const target = new THREE.Vector3();
    const overheadOffset = overhead.position.clone();

    const followFocus = new THREE.Vector3();

    const followSettings = Object.freeze({
        deadZone: 0.65,
        responsiveness: 8,
        maxDelta: 0.05
    });

    let followPlayer = false;

    function applyFollowFocus() {
        overhead.position.copy(overheadOffset).add(followFocus);
        overhead.lookAt(followFocus);
        overhead.updateMatrixWorld();
    }

    function recenterOnPlayer() {
        followFocus.set(
            player.position.x,
            player.position.y,
            player.position.z
        );

        followPlayer = true;
        applyFollowFocus();
    }

    function setFollowPlayer(enabled) {
        if (enabled === true) {
            recenterOnPlayer();
        } else {
            followPlayer = false;
        }
    }

    function isFollowingPlayer() {
        return followPlayer;
    }

    let mode = 'overhead';
    let yaw = Math.PI;
    let pitch = -0.12;

    let pointerId = null;
    let lastX = 0;
    let lastY = 0;

    function getCamera() {
        return mode === 'first-person'
            ? firstPerson
            : overhead;
    }

    function clearLook() {
        const previous = pointerId;
        pointerId = null;

        if (
            previous !== null &&
            viewport.hasPointerCapture(previous)
        ) {
            viewport.releasePointerCapture(previous);
        }
    }

    function update(delta = 0) {
        if (mode === 'overhead') limbs.update(false, firstPerson, pitch);
        if (mode === 'overhead') {
            if (followPlayer) {
                const dt = Number.isFinite(delta)
                    ? THREE.MathUtils.clamp(
                        delta,
                        0,
                        followSettings.maxDelta
                    )
                    : 0;

                const dx = player.position.x - followFocus.x;
                const dz = player.position.z - followFocus.z;
                const distance = Math.hypot(dx, dz);

                if (
                    dt > 0 &&
                    distance > followSettings.deadZone
                ) {
                    const travel =
                        distance - followSettings.deadZone;

                    const blend = 1 - Math.exp(
                        -followSettings.responsiveness * dt
                    );

                    const scale = travel / distance * blend;

                    followFocus.y = player.position.y;
                    followFocus.x += dx * scale;
                    followFocus.z += dz * scale;

                    applyFollowFocus();
                }
            }

            return;
        }

        enforceFirstPersonProjection();

        firstPerson.position.set(
            player.position.x,
            player.position.y + 1.85,
            player.position.z
        );

        const horizontal = Math.cos(pitch);

        target.set(
            firstPerson.position.x +
                Math.sin(yaw) * horizontal,
            firstPerson.position.y +
                Math.sin(pitch),
            firstPerson.position.z +
                Math.cos(yaw) * horizontal
        );

        firstPerson.lookAt(target);
        firstPerson.updateMatrixWorld();
        limbs.update(true, firstPerson, pitch);
    }

    function resize(width, height) {
        const aspect = width / height;

        // Keep the original farm comfortably framed.
        const viewHeight = Math.max(33, 39 / aspect);

        overhead.left = -viewHeight * aspect / 2;
        overhead.right = viewHeight * aspect / 2;
        overhead.top = viewHeight / 2;
        overhead.bottom = -viewHeight / 2;
        overhead.updateProjectionMatrix();

        firstPerson.aspect = aspect;
        firstPerson.zoom = 1;
        firstPerson.fov = LOOK_SETTINGS.fieldOfView;
        firstPerson.updateProjectionMatrix();
    }

    function toggle() {
        clearLook();

        mode = mode === 'overhead'
            ? 'first-person'
            : 'overhead';

        enforceFirstPersonProjection();

        avatar.visible = mode !== 'first-person';

        button.textContent = mode === 'first-person'
            ? 'Overhead'
            : 'First Person';

        button.setAttribute(
            'aria-pressed',
            String(mode === 'first-person')
        );

        update();
        onChange();
    }

    function exportSave() {
        return {
            mode,
            yaw,
            pitch
        };
    }

    function restoreSave(data) {
        if (
            !data ||
            !['overhead', 'first-person'].includes(data.mode) ||
            !Number.isFinite(data.yaw) ||
            !Number.isFinite(data.pitch)
        ) {
            return false;
        }

        clearLook();

        mode = data.mode;
        yaw = data.yaw % (Math.PI * 2);

        pitch = THREE.MathUtils.clamp(
            data.pitch, -1.15, 1.15
        );

        avatar.visible = mode !== 'first-person';

        button.textContent = mode === 'first-person'
            ? 'Overhead'
            : 'First Person';

        button.setAttribute(
            'aria-pressed',
            String(mode === 'first-person')
        );

        recenterOnPlayer();
        enforceFirstPersonProjection();
        update();

        return true;
    }

    viewport.addEventListener('pointerdown', event => {
        if (mode !== 'first-person') return;

        if (pointerId !== null) {
            event.preventDefault();
            return;
        }

        if (
            event.pointerType === 'mouse' &&
            event.button !== 0
        ) return;

        const bounds = viewport.getBoundingClientRect();

        if (
            event.pointerType === 'touch' &&
            event.clientX < bounds.left + bounds.width * 0.5
        ) return;

        event.preventDefault();

        pointerId = event.pointerId;
        lastX = event.clientX;
        lastY = event.clientY;

        try {
            viewport.setPointerCapture(pointerId);
        } catch {
            clearLook();
        }
    });

    viewport.addEventListener('pointermove', event => {
        if (event.pointerId !== pointerId) return;

        event.preventDefault();

        const dx = event.clientX - lastX;
        const dy = event.clientY - lastY;

        lastX = event.clientX;
        lastY = event.clientY;

        const look = calculateLookDelta(
            dx,
            dy,
            getLookSensitivity()
        );

        yaw += look.yaw;

        pitch = THREE.MathUtils.clamp(
            pitch + look.pitch,
            -1.15,
            1.15
        );

        update();
    });

    function endLook(event) {
        if (event.pointerId === pointerId) {
            clearLook();
        }
    }

    viewport.addEventListener('pointerup', endLook);
    viewport.addEventListener('pointercancel', endLook);
    viewport.addEventListener('lostpointercapture', endLook);

    viewport.addEventListener('contextmenu', event => {
        event.preventDefault();
    });

    button.addEventListener('click', toggle);

    return {
        turn(stick,dt){
            if(mode!=='first-person')return;
            const speed=getControllerSensitivity()*dt;
            yaw-=stick.x*2.7*speed;
            pitch=THREE.MathUtils.clamp(pitch-stick.y*1.85*speed,-1.15,1.15);
        },
        setFollowPlayer,
        isFollowingPlayer,
        recenterOnPlayer,
        getCamera,
        resize,
        update,
        clearLook,
        toggle,
        exportSave,
        restoreSave
    };
}
