import {createSheepCare} from './sheep-care.js';
import {SHEEP_CARE} from '../data/sheep-residents.js';
// Only used by the developer sandbox. The supplied resources are the shared adventure ledger.
export function createSheepPreviewCare({resources,isUnlocked}){
 const inventory={feed:0,produce:0,collected:0,sold:0};
 const care=createSheepCare({inventory,resources,isUnlocked});
 function collect(id){return care.collect(id);}
 function fleece(id){
  const r=care.getResident(id);if(!r)return null;
  if(r.stage==='ready')return 1;
  return r.stage==='waiting'?0:Math.max(0,Math.min(1,r.elapsed/SHEEP_CARE.cycleSeconds));
 }
 return Object.freeze({...care,collect,fleece,stock:()=>({...inventory})});
}
