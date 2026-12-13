export function resolveDeveloperMode(location, developmentBuild) {
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    return developmentBuild === true && local &&
        new URLSearchParams(location.search).get('dev') === '1';
}

export function createMemoryStorage() {
    const values = new Map();
    return Object.freeze({
        getItem(key) { return values.get(String(key)) ?? null; },
        setItem(key, value) { values.set(String(key), String(value)); },
        removeItem(key) { values.delete(String(key)); }
    });
}
