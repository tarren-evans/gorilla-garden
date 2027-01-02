import { CROP_DEFINITIONS } from './crops.js';
import { FARM_DEFINITIONS } from './farms.js';

// Catalog identity is independent of inventory and presentation.
export function createCollectionCatalog(crops = CROP_DEFINITIONS, farms = FARM_DEFINITIONS) {
    const entries = new Map();
    const rareIds = new Set(Object.values(crops).map(crop => crop.rareVariant).filter(Boolean));
    if(crops.goldenCarrot)rareIds.add('goldenCarrot'); // Historical harvests
    function add(kind, id, farmId, name, implemented = false, rare = false) {
        const key = `${kind}:${id}`;
        const previous = entries.get(key);
        const farmIds = [...new Set([...(previous?.farmIds ?? []), farmId])].sort((a,b) => a-b);
        entries.set(key, Object.freeze({ key, kind, id, name, implemented, rare, farmIds: Object.freeze(farmIds) }));
    }
    for (const farm of farms) {
        for (const id of farm.crops) {
            const crop = Object.hasOwn(crops, id) ? crops[id] : null;
            add('crop', id, farm.id, crop?.name ?? id, Boolean(crop), rareIds.has(id));
        }
        for (const id of farm.animals) add('animal', id, farm.id, id);
    }
    for (const crop of Object.values(crops)) {
        add('crop', crop.id, crop.farmId, crop.name, true, rareIds.has(crop.id));
    }
    return Object.freeze([...entries.values()]);
}

export const COLLECTION_CATALOG = createCollectionCatalog();

const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;

// Adapt the existing farming save without modifying it or creating another store.
export function getLegacyCollectionCounts(farming) {
    const inventory = farming?.inventory;
    const total = count(inventory?.harvested);
    const golden = Math.min(total, count(inventory?.goldenHarvested));
    const counts = { 'crop:carrot': total - golden, 'crop:goldenCarrot': golden };
    for (const crop of Object.values(CROP_DEFINITIONS)) {
        if (crop.id === 'carrot' || crop.id === 'goldenCarrot') continue;
        counts[`crop:${crop.id}`] = count(farming?.vegetables?.inventory?.[crop.id]?.harvested);
    }
    return Object.freeze(counts);
}

export function getCollectionEntries({ unlockedFarms = [], counts = {}, catalog = COLLECTION_CATALOG } = {}) {
    const unlocked = new Set(unlockedFarms);
    return Object.freeze(catalog.map(entry => {
        const collected = count(Object.hasOwn(counts, entry.key) ? counts[entry.key] : 0);
        const available = entry.implemented && entry.farmIds.some(id => unlocked.has(id));
        return Object.freeze({ ...entry, count: collected, status: collected > 0 ? 'collected' : available ? 'available' : 'locked' });
    }));
}

// Read on demand from the active adventure; never retain or persist a second inventory.
export function createLiveCollections({ readFarming, readUnlockedFarms, readCounts = () => ({}), catalog = COLLECTION_CATALOG }) {
    return Object.freeze({
        getEntries() {
            return getCollectionEntries({
                counts: {...getLegacyCollectionCounts(readFarming()),...readCounts()},
                catalog,
                unlockedFarms: readUnlockedFarms()
            });
        }
    });
}

// Called only after a successful collection transaction. Historical counts are
// the source of truth, so restoring a save never emits a discovery event.
export function getFirstDiscovery(key, before, after, catalog = COLLECTION_CATALOG) {
    const item = catalog.find(entry => entry.key === key && entry.implemented);
    if (!item || count(before[key]) !== 0 || count(after[key]) !== 1) return null;
    return Object.freeze({ key: item.key, id: item.id, name: item.name, rare: item.rare, kind: item.kind });
}

// Optional save metadata: malformed or obsolete keys never invalidate farming progress.
export function createDiscoveryTracker(saved, readFarming, readCounts = () => ({}), catalog = COLLECTION_CATALOG) {
    const unseen = new Set();
    function valid(key) {
        return typeof key === 'string' && catalog.some(item => item.key === key && item.implemented) &&
            (({...getLegacyCollectionCounts(readFarming()),...readCounts()})[key] ?? 0) > 0;
    }
    if (Array.isArray(saved?.unseen)) {
        for (const key of saved.unseen) if (valid(key)) unseen.add(key);
    }
    return Object.freeze({
        record(event) { if (valid(event?.key)) unseen.add(event.key); },
        getUnseen() { return Object.freeze([...unseen].filter(valid)); },
        acknowledge() { const changed = unseen.size > 0; unseen.clear(); return changed; },
        exportSave() { return { unseen: [...unseen].filter(valid) }; }
    });
}
