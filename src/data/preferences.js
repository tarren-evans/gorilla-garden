export const LOOK_SETTINGS = Object.freeze({
    minimum: 0.5,
    maximum: 2,
    defaultValue: 1,
    step: 0.05,
    horizontalRate: 0.0045,
    verticalRate: 0.004,
    fieldOfView: 68
});

export const PREFERENCES_KEY =
    'gorilla-garden:preferences:v1';

export function normalizeLookSensitivity(value) {
    if (
        typeof value !== 'number' ||
        !Number.isFinite(value)
    ) {
        return LOOK_SETTINGS.defaultValue;
    }

    const clamped = Math.min(
        LOOK_SETTINGS.maximum,
        Math.max(LOOK_SETTINGS.minimum, value)
    );

    return Math.round(
        clamped / LOOK_SETTINGS.step
    ) * LOOK_SETTINGS.step;
}

export function calculateLookDelta(dx, dy, sensitivity = 1) {
    const multiplier = normalizeLookSensitivity(sensitivity);

    return {
        yaw: Number.isFinite(dx)
            ? -dx * LOOK_SETTINGS.horizontalRate * multiplier
            : 0,

        pitch: Number.isFinite(dy)
            ? -dy * LOOK_SETTINGS.verticalRate * multiplier
            : 0
    };
}

export function createPreferences(storage) {
    if (storage === undefined) {
        try {
            storage = globalThis.localStorage;
        } catch {
            storage = null;
        }
    }

    let lookSensitivity = LOOK_SETTINGS.defaultValue;
    let controllerSensitivity = LOOK_SETTINGS.defaultValue;
    let persistent = false;

    try {
        const raw = storage?.getItem(PREFERENCES_KEY);

        if (raw) {
            const saved = JSON.parse(raw);

            if (saved?.version === 1) {
                lookSensitivity = normalizeLookSensitivity(
                    saved.lookSensitivity
                );
                controllerSensitivity = normalizeLookSensitivity(
                    saved.controllerSensitivity ?? lookSensitivity
                );
            }
        }
    } catch {
        lookSensitivity = LOOK_SETTINGS.defaultValue;
    }

    function persist() {
        try {
            if (!storage) {
                persistent = false;
                return false;
            }

            storage.setItem(
                PREFERENCES_KEY,
                JSON.stringify({
                    version: 1,
                    lookSensitivity,
                    controllerSensitivity
                })
            );

            persistent = true;
            return true;
        } catch {
            persistent = false;
            return false;
        }
    }

    function setLookSensitivity(value) {
        lookSensitivity = normalizeLookSensitivity(value);
        persist();

        return lookSensitivity;
    }

    return Object.freeze({
        getLookSensitivity: () => lookSensitivity,
        setLookSensitivity,
        getControllerSensitivity: () => controllerSensitivity,
        setControllerSensitivity(value) {
            controllerSensitivity = normalizeLookSensitivity(value);
            persist();
            return controllerSensitivity;
        },
        resetLookSensitivity: () =>
            setLookSensitivity(LOOK_SETTINGS.defaultValue),
        isPersistent: () => persistent
    });
}