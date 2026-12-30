import {RABBIT_COLLECTION_CATALOG} from './rabbit-collections.js';
// Wool is the renewable discovery; residents remain permanent.
export const SHEEP_COLLECTION_CATALOG=Object.freeze(RABBIT_COLLECTION_CATALOG.map(entry=>
 entry.key==='animal:sheep'?Object.freeze({...entry,key:'animal:wool',id:'wool',name:'Wool',implemented:true}):entry
));
