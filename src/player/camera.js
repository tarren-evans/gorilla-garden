import * as THREE from 'three';

export function createCameraSystem({
    overhead,
    player,
    avatar,
    viewport,
    button,
    onChange
}) {
    const firstPerson = new THREE.PerspectiveCamera(
        68, 1, 0.08, 150
    );

    const target = new THREE.Vector3();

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

    function update() {
        if (mode !== 'first-person') return;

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
        firstPerson.updateProjectionMatrix();
    }

    function toggle() {
        clearLook();

        mode = mode === 'overhead'
            ? 'first-person'
            : 'overhead';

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

    viewport.addEventListener('pointerdown', event => {
        if (mode !== 'first-person') return;
        if (pointerId !== null) return;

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

        yaw -= dx * 0.0045;

        pitch = THREE.MathUtils.clamp(
            pitch - dy * 0.004,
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
        getCamera,
        resize,
        update,
        clearLook,
        toggle
    };
}