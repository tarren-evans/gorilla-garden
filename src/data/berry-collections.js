import { CROP_DEFINITIONS } from './crops.js';
import { BERRY_CROP_DEFINITIONS } from './berry-crops.js';
import { createCollectionCatalog, getCollectionEntries, getLegacyCollectionCounts, getFirstDiscovery } from './collections.js';
export const BERRY_COLLECTION_CATALOG = createCollectionCatalog({...CROP_DEFINITIONS,...BERRY_CROP_DEFINITIONS});
const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
export function berryCollectionCounts(resources) {
    return Object.fromEntries(Object.keys(BERRY_CROP_DEFINITIONS).map(id=>[`crop:${id}`,count(resources?.berries?.[id]?.harvested)]));
}
export function createBerryCollections({readFarming,readResources,readUnlockedFarms,saved}) {
    const counts = () => ({...getLegacyCollectionCounts(readFarming()),...berryCollectionCounts(readResources())});
    const valid = key => Object.hasOwn(BERRY_CROP_DEFINITIONS,key?.slice?.(5)) && key.startsWith('crop:') && counts()[key]>0;
    const unseen = new Set(Array.isArray(saved?.unseen)?saved.unseen.filter(key=>typeof key==='string' && valid(key)):[]);
    return Object.freeze({
        getEntries:()=>getCollectionEntries({counts:counts(),unlockedFarms:readUnlockedFarms(),catalog:BERRY_COLLECTION_CATALOG}),
        harvest(gameplay,plotId) {
            const id=gameplay.getPlot(plotId)?.cropType;
            if (!Object.hasOwn(BERRY_CROP_DEFINITIONS,id)) return null;
            const key=`crop:${id}`, before=counts()[key];
            if (!gameplay.harvest(plotId)) return null;
            const after=counts()[key], quantity=after-before;
            if (quantity<=0) return null;
            // Existing discovery helper expects a single-item transition; normalize presence, not lifetime quantity.
            const discovery=getFirstDiscovery(key,{[key]:Number(before>0)},{[key]:Number(after>0)},BERRY_COLLECTION_CATALOG);
            if(discovery) unseen.add(key);
            return Object.freeze({id,quantity,discovery:!!discovery,completed:false});
        },
        getUnseen:()=>Object.freeze([...unseen].filter(valid)),
        acknowledge(){const changed=unseen.size>0;unseen.clear();return changed;},
        exportSave:()=>({unseen:[...unseen].filter(valid)})
    });
}
