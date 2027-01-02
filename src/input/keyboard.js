const sprintKeys = new Set(['ShiftLeft', 'ShiftRight']);
const MOVEMENT_KEYS = new Set([
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight'
]);

export function createKeyboardInput(
    target = window,
    visibilityTarget = document
) {
    const pressed = new Set();

    function clear() {
        pressed.clear();
    }

    function onKeyDown(event) {
        if (!MOVEMENT_KEYS.has(event.code) && !sprintKeys.has(event.code)) return;

        const element = event.target;

        if (
            element?.isContentEditable ||
            ['INPUT', 'TEXTAREA', 'SELECT'].includes(element?.tagName)
        ) {
            return;
        }

        if (!sprintKeys.has(event.code)) event.preventDefault();
        pressed.add(event.code);
    }

    function onKeyUp(event) {
        if (!MOVEMENT_KEYS.has(event.code) && !sprintKeys.has(event.code)) return;

        pressed.delete(event.code);
    }

    function onVisibilityChange() {
        if (visibilityTarget.hidden) clear();
    }

    function getDirection() {
        const left =
            pressed.has('KeyA') || pressed.has('ArrowLeft');

        const right =
            pressed.has('KeyD') || pressed.has('ArrowRight');

        const forward =
            pressed.has('KeyW') || pressed.has('ArrowUp');

        const backward =
            pressed.has('KeyS') || pressed.has('ArrowDown');

        let x = Number(right) - Number(left);
        let y = Number(forward) - Number(backward);

        const length = Math.hypot(x, y);

        if (length > 1) {
            x /= length;
            y /= length;
        }

        const sprint = pressed.has('ShiftLeft') || pressed.has('ShiftRight');
        return sprint && length > 0 ? { x, y, sprint } : { x, y };
    }

    target.addEventListener('keydown', onKeyDown);
    target.addEventListener('keyup', onKeyUp);
    target.addEventListener('blur', clear);

    visibilityTarget.addEventListener(
        'visibilitychange',
        onVisibilityChange
    );

    function dispose() {
        clear();

        target.removeEventListener('keydown', onKeyDown);
        target.removeEventListener('keyup', onKeyUp);
        target.removeEventListener('blur', clear);

        visibilityTarget.removeEventListener(
            'visibilitychange',
            onVisibilityChange
        );
    }

    return {
        getDirection,
        clear,
        dispose
    };
}