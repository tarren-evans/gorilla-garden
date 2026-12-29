import {DUCK_COLLECTION_CATALOG} from './duck-collections.js';
// Permanently resident animals are not inventory. The renewable compost is collectible.
export const RABBIT_COLLECTION_CATALOG=Object.freeze(DUCK_COLLECTION_CATALOG.map(entry=>
    entry.key==='animal:rabbit'?Object.freeze({...entry,key:'animal:rabbitCompost',id:'rabbitCompost',name:'Garden compost',implemented:true}):entry
));
