import {SHEEP_COLLECTION_CATALOG} from './sheep-collections.js';
// The renewable compost, not the permanent pig, is the collectible.
export const PIG_COLLECTION_CATALOG=Object.freeze(SHEEP_COLLECTION_CATALOG.map(entry=>
 entry.key==='animal:pig'?Object.freeze({...entry,key:'animal:pigCompost',id:'pigCompost',name:'Pig compost',implemented:true}):entry
));
