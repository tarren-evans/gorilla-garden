import {DAIRY_COLLECTION_CATALOG} from './dairy-collections.js';
export const HORSE_COLLECTION_CATALOG=Object.freeze(DAIRY_COLLECTION_CATALOG.map(entry=>
 entry.key==='animal:horse'?Object.freeze({...entry,key:'animal:horseHair',id:'horseHair',name:'Horse hair bundle',implemented:true}):entry
));
