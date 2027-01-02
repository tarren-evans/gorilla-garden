export const TOUCH_SETTINGS = Object.freeze({
    deadZone: 0.12,
    travelRatio: 0.32,
    sprintStart: 0.50,
    sprintEnd: 0.40
});

export function calculateJoystickDirection(
    dx,
    dy,
    radius,
    deadZone = TOUCH_SETTINGS.deadZone
) {
    if (
        ![dx, dy, radius, deadZone].every(Number.isFinite) ||
        radius <= 0 ||
        deadZone < 0 ||
        deadZone >= 1
    ) {
        return { x: 0, y: 0 };
    }

    const distance = Math.hypot(dx, dy);

    if (distance === 0) {
        return { x: 0, y: 0 };
    }

    const fraction = Math.min(distance / radius, 1);

    if (fraction <= deadZone) {
        return { x: 0, y: 0 };
    }

    const magnitude =
        (fraction - deadZone) / (1 - deadZone);

    return {
        x: dx / distance * magnitude,
        y: -dy / distance * magnitude
    };
}

export function createTouchInput(root) {
    const base = document.createElement('div');
    const thumb = document.createElement('div');

    base.id = 'movement-joystick';
    base.className = 'movement-joystick';
    base.setAttribute('role', 'group');
    base.setAttribute('aria-label', 'Move. Drag to the outer edge to sprint.');

    thumb.className = 'joystick-thumb';
    thumb.setAttribute('aria-hidden', 'true');

    base.appendChild(thumb);
    root.appendChild(base);

    let pointerId = null;
    let direction = { x: 0, y: 0 };

    function clear() {
        const previousPointer = pointerId;

        pointerId = null;
        direction = { x: 0, y: 0 };

        thumb.style.transform = 'translate(-50%, -50%)';
        base.classList.remove('joystick-active', 'joystick-sprint');

        if (
            previousPointer !== null &&
            base.hasPointerCapture(previousPointer)
        ) {
            base.releasePointerCapture(previousPointer);
        }
    }

    function update(event) {
        const bounds = base.getBoundingClientRect();

        const diameter = Math.min(bounds.width, bounds.height);
        const radius = diameter * TOUCH_SETTINGS.travelRatio;

        if (radius <= 0) {
            clear();
            return;
        }

        const dx =
            event.clientX - bounds.left - bounds.width / 2;

        const dy =
            event.clientY - bounds.top - bounds.height / 2;

        // Hysteresis keeps small thumb movements from toggling the gait.
        const threshold = direction.sprint ? TOUCH_SETTINGS.sprintEnd : TOUCH_SETTINGS.sprintStart;
        direction = calculateJoystickDirection(
            dx,
            dy,
            radius
        );

        const distance = Math.hypot(dx, dy);

        const sprint = distance >= diameter * threshold;
        if (sprint) direction.sprint = true;
        base.classList.toggle('joystick-sprint', sprint);

        const scale =
            distance > radius ? radius / distance : 1;

        const visualX = dx * scale;
        const visualY = dy * scale;

        thumb.style.transform =
            `translate(-50%, -50%) translate(${visualX}px, ${visualY}px)`;
    }

    function onPointerDown(event) {
        if (pointerId !== null) return;

        if (
            event.pointerType === 'mouse' &&
            event.button !== 0
        ) {
            return;
        }

        event.preventDefault();

        pointerId = event.pointerId;

        try {
            base.setPointerCapture(pointerId);
        } catch {
            clear();
            return;
        }

        base.classList.add('joystick-active');

        update(event);
    }

    function onPointerMove(event) {
        if (event.pointerId !== pointerId) return;

        event.preventDefault();
        update(event);
    }

    function onPointerEnd(event) {
        if (event.pointerId !== pointerId) return;

        clear();
    }

    base.addEventListener('pointerdown', onPointerDown);
    base.addEventListener('pointermove', onPointerMove);
    base.addEventListener('pointerup', onPointerEnd);
    base.addEventListener('pointercancel', onPointerEnd);
    base.addEventListener('lostpointercapture', onPointerEnd);

    base.addEventListener('contextmenu', event => {
        event.preventDefault();
    });

    return {
        setControllerPresent(present) {
            if (base.hidden === present) return;
            if (present) clear();
            base.hidden = present;
        },
        getDirection() {
            return direction;
        },
        clear
    };
}

export function combineMovementInputs(keyboard, touch) {
    let x = keyboard.x + touch.x;
    let y = keyboard.y + touch.y;

    const length = Math.hypot(x, y);

    if (length > 1) {
        x /= length;
        y /= length;
    }

    return length > 0 && (keyboard.sprint || touch.sprint)
        ? { x, y, sprint: true }
        : { x, y };
}
