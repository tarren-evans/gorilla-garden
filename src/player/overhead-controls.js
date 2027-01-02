import * as THREE from 'three';

export const OVERHEAD_SETTINGS = Object.freeze({
    minZoom: 0.45,
    maxZoom: 2.4,
    wheelSensitivity: 0.0015,
    dragThreshold: 3
});

export function createOverheadControls({
    camera,
    player,
    viewport,
    button,
    bounds,
    isOverhead,
    setFollowPlayer,
    isFollowingPlayer,
    recenterOnPlayer
}) {
    const offset = camera.position.clone();
    const focus = new THREE.Vector3();
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(
        new THREE.Vector3(0, 1, 0),
        0
    );

    const ndc = new THREE.Vector2();
    const pointers = new Map();

    let manual = false;
    let zoom = 1;
    let dragged = false;

    function clampZoom(value) {
        return THREE.MathUtils.clamp(
            value,
            OVERHEAD_SETTINGS.minZoom,
            OVERHEAD_SETTINGS.maxZoom
        );
    }

    function applyZoom(value) {
        if (!Number.isFinite(value)) return;

        zoom = clampZoom(value);
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
    }

    function applyFocus() {
        focus.x = THREE.MathUtils.clamp(
            focus.x,
            bounds.minX,
            bounds.maxX
        );

        focus.z = THREE.MathUtils.clamp(
            focus.z,
            bounds.minZ,
            bounds.maxZ
        );

        focus.y = 0;

        camera.position.copy(offset).add(focus);
        camera.lookAt(focus);
        camera.updateMatrixWorld();
    }

    function groundPoint(x, y) {
        const rect = viewport.getBoundingClientRect();

        if (rect.width <= 0 || rect.height <= 0) {
            return null;
        }

        ndc.set(
            (x - rect.left) / rect.width * 2 - 1,
            -(y - rect.top) / rect.height * 2 + 1
        );

        camera.updateMatrixWorld();
        raycaster.setFromCamera(ndc, camera);

        return raycaster.ray.intersectPlane(
            plane,
            new THREE.Vector3()
        );
    }

    function beginManual() {
        if (manual) return;

        focus.copy(camera.position).sub(offset);
        focus.y = 0;

        manual = true;
        setFollowPlayer(false);
    }

    function pan(fromX, fromY, toX, toY) {
        const from = groundPoint(fromX, fromY);
        const to = groundPoint(toX, toY);

        if (!from || !to) return;

        beginManual();

        focus.add(from.sub(to));
        applyFocus();
    }

    function clear() {
        const ids = [...pointers.keys()];

        pointers.clear();
        dragged = false;

        for (const id of ids) {
            if (viewport.hasPointerCapture(id)) {
                viewport.releasePointerCapture(id);
            }
        }
    }

    function recenter() {
        clear();

        manual = false;
        applyZoom(1);

        recenterOnPlayer();
        focus.copy(camera.position).sub(offset);
        focus.y = 0;
    }

    function update() {
        button.hidden = !isOverhead();

        if (!isOverhead()) return;

        if (manual) {
            applyFocus();
        }
    }

    function snapshot() {
        const values = [...pointers.values()];

        if (values.length < 2) return null;

        const [a, b] = values;

        return {
            x: (a.x + b.x) / 2,
            y: (a.y + b.y) / 2,
            distance: Math.hypot(
                a.x - b.x,
                a.y - b.y
            )
        };
    }

    viewport.addEventListener('pointerdown', event => {
        if (!isOverhead()) return;

        if (
            event.pointerType === 'mouse' &&
            event.button !== 0
        ) return;

        if (pointers.size >= 2) return;

        event.preventDefault();

        pointers.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY,
            startX: event.clientX,
            startY: event.clientY
        });

        try {
            viewport.setPointerCapture(event.pointerId);
        } catch {
            pointers.delete(event.pointerId);
        }

        if (pointers.size === 2) {
            dragged = true;
        }
    });

    viewport.addEventListener('pointermove', event => {
        if (!isOverhead()) return;

        const previous = pointers.get(event.pointerId);

        if (!previous) return;

        event.preventDefault();

        const before = snapshot();

        const next = {
            ...previous,
            x: event.clientX,
            y: event.clientY
        };

        pointers.set(event.pointerId, next);

        if (pointers.size === 2) {
            const after = snapshot();

            if (
                before &&
                after &&
                before.distance > 1 &&
                after.distance > 1
            ) {
                const nextZoom =
                    zoom * after.distance / before.distance;

                if (isFollowingPlayer()) {
                    applyZoom(nextZoom);
                } else {
                    beginManual();

                    const anchor = groundPoint(
                        before.x,
                        before.y
                    );

                    applyZoom(nextZoom);

                    const moved = groundPoint(
                        after.x,
                        after.y
                    );

                    if (anchor && moved) {
                        focus.add(anchor.sub(moved));
                        applyFocus();
                    }
                }
            }

            return;
        }

        if (!dragged) {
            const distance = Math.hypot(
                next.x - next.startX,
                next.y - next.startY
            );

            if (distance < OVERHEAD_SETTINGS.dragThreshold) {
                return;
            }

            dragged = true;

            pan(
                next.startX,
                next.startY,
                next.x,
                next.y
            );

            return;
        }

        pan(
            previous.x,
            previous.y,
            next.x,
            next.y
        );
    });

    function endPointer(event) {
        if (!pointers.has(event.pointerId)) return;

        pointers.delete(event.pointerId);

        if (viewport.hasPointerCapture(event.pointerId)) {
            viewport.releasePointerCapture(event.pointerId);
        }

        if (pointers.size <= 1) {
            dragged = false;

            for (const point of pointers.values()) {
                point.startX = point.x;
                point.startY = point.y;
            }
        }
    }

    viewport.addEventListener('pointerup', endPointer);
    viewport.addEventListener('pointercancel', endPointer);
    viewport.addEventListener('lostpointercapture', endPointer);

    viewport.addEventListener('wheel', event => {
        if (!isOverhead()) return;

        event.preventDefault();

        let delta = event.deltaY;

        if (event.deltaMode === 1) delta *= 16;

        if (event.deltaMode === 2) {
            delta *= viewport.clientHeight;
        }

        delta = THREE.MathUtils.clamp(delta, -250, 250);

        applyZoom(
            zoom * Math.exp(
                -delta * OVERHEAD_SETTINGS.wheelSensitivity
            )
        );
    }, { passive: false });

    button.addEventListener('click', recenter);

    return Object.freeze({
        clear,
        update,
        isOverhead,
        zoomBy(amount) {
            if (!isOverhead() || !Number.isFinite(amount)) return;
            applyZoom(zoom * Math.exp(amount));
        },
        panStick(stick, dt) {
            if (!isOverhead()) return;
            const rect = viewport.getBoundingClientRect();
            const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
            const step = rect.height * dt * .65;
            pan(x, y, x - stick.x * step, y - stick.y * step);
            applyFocus();
        },
        recenter,
        getZoom: () => zoom,
        isManual: () => manual
    });
}