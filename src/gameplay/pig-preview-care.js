import {createAnimalCare} from './animal-care.js';
import {PIG_RESIDENTS,PIG_CARE} from '../data/pig-residents.js';
// Developer-only shared-ledger care. Permanent animals are never sold or removed.
export function createPigPreviewCare({resources,isUnlocked}){
 const inventory={feed:0,produce:0,collected:0,sold:0};
 const care=createAnimalCare({residents:PIG_RESIDENTS,settings:PIG_CARE,inventory,resources,isUnlocked});
 return Object.freeze({...care,stock:()=>({...inventory})});
}
