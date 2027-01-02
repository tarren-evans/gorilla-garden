import {PIG_COLLECTION_CATALOG} from './pig-collections.js';
export const DAIRY_COLLECTION_CATALOG=Object.freeze(PIG_COLLECTION_CATALOG.map(entry=>
 entry.key==='animal:cow'?Object.freeze({...entry,key:'animal:milk',id:'milk',name:'Milk',implemented:true}):entry
));
