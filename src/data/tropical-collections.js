import {HORSE_COLLECTION_CATALOG} from './horse-collections.js';
import {TROPICAL_CROP_DEFINITIONS as crops} from './tropical-crops.js';
export const TROPICAL_COLLECTION_CATALOG=Object.freeze(HORSE_COLLECTION_CATALOG.map(entry=>
 entry.kind==='crop'&&Object.hasOwn(crops,entry.id)?Object.freeze({...entry,name:crops[entry.id].name,implemented:true}):entry
));
