import {createAnimalCare,validateAnimalSave} from './animal-care.js';
import {SHEEP_RESIDENTS,SHEEP_CARE} from '../data/sheep-residents.js';
// Staged adapter: shares the production engine, never creates resident sales or an independent wallet.
export function createSheepCare({inventory,resources,isUnlocked}){
 return createAnimalCare({residents:SHEEP_RESIDENTS,settings:SHEEP_CARE,inventory,resources,isUnlocked});
}
export function validateSheepSave(data,unlocked){
 return validateAnimalSave(data,{residents:SHEEP_RESIDENTS,settings:SHEEP_CARE,unlocked});
}
