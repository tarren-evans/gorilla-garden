import {CHICKEN_COLLECTION_CATALOG} from './chicken-collections.js';
export const DUCK_COLLECTION_CATALOG=Object.freeze(CHICKEN_COLLECTION_CATALOG.map(entry=>
    entry.key==='animal:duck'?Object.freeze({...entry,key:'animal:duckEgg',id:'duckEgg',name:'Duck egg',implemented:true}):entry
));
