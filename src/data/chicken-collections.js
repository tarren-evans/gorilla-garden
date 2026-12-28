import { PUMPKIN_COLLECTION_CATALOG } from './pumpkin-collections.js';
// The family chickens are permanent residents, not collectible inventory.
// Their renewable product is the discovery card, in the existing animal category.
export const CHICKEN_COLLECTION_CATALOG=Object.freeze(PUMPKIN_COLLECTION_CATALOG.map(entry=>
    entry.key==='animal:chicken'?Object.freeze({...entry,key:'animal:egg',id:'egg',name:'Egg',implemented:true}):entry
));
