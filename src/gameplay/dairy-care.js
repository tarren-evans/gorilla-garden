import {createAnimalCare} from './animal-care.js';
import {DAIRY_RESIDENTS,DAIRY_CARE} from '../data/dairy-residents.js';
// shared-ledger care. Permanent animals are never sold or removed.
export function createDairyCare({resources,isUnlocked}){
 const inventory={feed:0,produce:0,collected:0,sold:0};
 const care=createAnimalCare({residents:DAIRY_RESIDENTS,settings:DAIRY_CARE,inventory,resources,isUnlocked});
 return Object.freeze({...care,stock:()=>({...inventory})});
}
