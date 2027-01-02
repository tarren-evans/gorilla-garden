export const SAVE_SETTINGS = Object.freeze({
    version: 1,
    primaryKey: 'gorilla-garden:adventure:v1',
    recoveryKey: 'gorilla-garden:adventure:recovery:v1',
    autosaveMilliseconds: 5000,
    maximumOfflineSeconds: 86400
});

export function getSaveKeys(testExpansion = false) {
    const suffix = testExpansion ? ':expansion-test' : '';

    return Object.freeze({
        primary: SAVE_SETTINGS.primaryKey + suffix,
        recovery: SAVE_SETTINGS.recoveryKey + suffix
    });
}

export function getOfflineSeconds(savedAt, now = Date.now()) {
    if (
        !Number.isFinite(savedAt) ||
        !Number.isFinite(now)
    ) {
        return 0;
    }

    return Math.min(
        SAVE_SETTINGS.maximumOfflineSeconds,
        Math.max(0, (now - savedAt) / 1000)
    );
}

export function validateAdventureEnvelope(data) {
    if (
        !data ||
        data.version !== SAVE_SETTINGS.version ||
        !Number.isSafeInteger(data.savedAt) ||
        data.savedAt < 0 ||
        !data.farming ||
        !data.player ||
        !Number.isFinite(data.player.x) ||
        !Number.isFinite(data.player.z) ||
        !data.camera ||
        !['overhead', 'first-person'].includes(data.camera.mode) ||
        !Number.isFinite(data.camera.yaw) ||
        !Number.isFinite(data.camera.pitch) ||
        data.camera.pitch < -1.15 ||
        data.camera.pitch > 1.15 ||
        !Array.isArray(data.unlockedFarms) ||
        data.unlockedFarms.length < 1 ||
        data.unlockedFarms.length > 15
    ) {
        return false;
    }

    return data.unlockedFarms.every(
        (id, index) => id === index + 1
    );
}

export function createAdventureStore({
    storage,
    testExpansion = false,
    validate = () => true,
    now = Date.now
} = {}) {
    if (storage === undefined) {
        try {
            storage = globalThis.localStorage;
        } catch {
            storage = null;
        }
    }

    const keys = getSaveKeys(testExpansion);

    let lastError = '';

    function isValid(data) {
        try {
            return validateAdventureEnvelope(data) &&
                validate(data) === true;
        } catch {
            return false;
        }
    }

    function read(key) {
        try {
            const raw = storage?.getItem(key);

            if (!raw) return null;

            const data = JSON.parse(raw);

            return isValid(data)
                ? { raw, data }
                : null;
        } catch {
            return null;
        }
    }

    function load() {
        const primary = read(keys.primary);

        if (primary) {
            return {
                data: primary.data,
                recovered: false
            };
        }

        const recovery = read(keys.recovery);

        if (recovery) {
            return {
                data: recovery.data,
                recovered: true
            };
        }

        return null;
    }

    function save(payload) {
        try {
            if (!storage) {
                throw new Error('Storage unavailable.');
            }

            const data = {
                ...payload,
                version: SAVE_SETTINGS.version,
                savedAt: now()
            };

            if (!isValid(data)) {
                throw new Error('Invalid adventure state.');
            }

            const raw = JSON.stringify(data);
            const previous = read(keys.primary);

            // Never replace a valid recovery copy with
            // malformed or unsupported primary data.
            if (previous) {
                storage.setItem(
                    keys.recovery,
                    previous.raw
                );
            }

            storage.setItem(keys.primary, raw);

            if (storage.getItem(keys.primary) !== raw) {
                throw new Error('Save verification failed.');
            }

            if (!read(keys.recovery)) {
                // The primary is already committed and verified. Do not roll
                // gameplay back if there is only room for one copy.
                try {
                    storage.setItem(keys.recovery, raw);
                } catch {
                    lastError = 'Saved without a recovery copy.';
                    return true;
                }
            }

            lastError = '';
            return true;
        } catch (error) {
            lastError = error.message;
            return false;
        }
    }

    function clear() {
        try {
            if (!storage) {
                throw new Error('Storage unavailable.');
            }

            storage.removeItem(keys.recovery);
            storage.removeItem(keys.primary);

            if (
                storage.getItem(keys.primary) !== null ||
                storage.getItem(keys.recovery) !== null
            ) {
                throw new Error('Save reset verification failed.');
            }

            lastError = '';
            return true;
        } catch (error) {
            lastError = error.message;
            return false;
        }
    }

    return Object.freeze({
        keys,
        load,
        save,
        clear,
        getLastError: () => lastError
    });
}