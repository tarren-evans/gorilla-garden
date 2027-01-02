export const farmers = Object.freeze({classic:'John', daisy:'Joanne'});
const key = 'gorilla-garden.farmer.v1';

function normalize(value) {
    const style = value?.style === 'daisy' ? 'daisy' : 'classic';
    const names = {};
    for (const [id, fallback] of Object.entries(farmers)) {
        const raw = value?.names?.[id];
        const clean = typeof raw === 'string'
            ? raw.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim() : '';
        names[id] = Array.from(clean).slice(0, 18).join('') || fallback;
    }
    return {style, names};
}

// A cosmetic preference shared across adventures, independent of the farm ledger.
export function farmerProfile(storage) {
    let current = normalize();
    try {
        if (storage === undefined) storage = globalThis.localStorage;
        current = normalize(JSON.parse(storage.getItem(key)));
    } catch { /* Defaults for unavailable storage or damaged preferences. */ }
    return {
        get current() { return current; },
        save(value) {
            current = normalize(value);
            try {
                const raw = JSON.stringify(current);
                storage.setItem(key, raw);
                return storage.getItem(key) === raw;
            } catch { return false; }
        }
    };
}
