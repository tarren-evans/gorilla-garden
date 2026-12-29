import {RABBIT_RESIDENTS,RABBIT_CARE} from '../data/rabbit-residents.js';
// The care-only adapter deliberately has no product, trade, or animal removal.
// Inventory is a staged adapter contract; Adventure will connect it to the real carrot ledger.
const count=n=>Number.isSafeInteger(n)&&n>=0;
export function createRabbitCare({inventory,resources,isUnlocked}){
 if(typeof isUnlocked!=='function'||!count(inventory?.carrots)||!count(inventory?.completed)||!count(resources?.water))throw new TypeError('Invalid rabbit ledger');
 const states=new Map(RABBIT_RESIDENTS.map(r=>[r.id,{id:r.id,stage:'waiting',elapsed:0}]));
 const open=()=>isUnlocked()===true;
 const get=id=>open()?states.get(id):undefined;
 function care(id){
  const s=get(id);
  if(!s||s.stage!=='waiting'||!count(inventory.carrots)||!count(resources.water)||inventory.carrots<RABBIT_CARE.carrotsPerCycle||resources.water<RABBIT_CARE.waterPerCycle)return false;
  inventory.carrots-=RABBIT_CARE.carrotsPerCycle;resources.water-=RABBIT_CARE.waterPerCycle;
  s.stage='growing';s.elapsed=0;return true;
 }
 function advance(seconds){
  if(!open()||!Number.isFinite(seconds)||seconds<0)return false;
  for(const s of states.values())if(s.stage==='growing'){
   s.elapsed+=Math.min(seconds,RABBIT_CARE.cycleSeconds-s.elapsed);
   if(s.elapsed>=RABBIT_CARE.cycleSeconds)s.stage='ready';
  }
  return true;
 }
 function complete(id){
  const s=get(id);
  if(!s||s.stage!=='ready'||!count(inventory.completed)||!count(inventory.completed+1))return false;
  inventory.completed++;s.stage='waiting';s.elapsed=0;return true;
 }
 function snapshot(){return {completed:inventory.completed,residents:Array.from(states.values(),s=>({...s}))};}
 function restore(data){
  if(!open()||!data||Object.keys(data).length!==2||!count(data.completed)||!Array.isArray(data.residents)||data.residents.length!==states.size)return false;
  const seen=new Set();
  for(const s of data.residents){
   if(!s||Object.keys(s).length!==3||!states.has(s.id)||seen.has(s.id)||!Number.isFinite(s.elapsed)||s.elapsed<0)return false;
   if(s.stage==='waiting'?s.elapsed!==0:s.stage==='growing'?s.elapsed>=RABBIT_CARE.cycleSeconds:s.stage==='ready'?s.elapsed!==RABBIT_CARE.cycleSeconds:true)return false;
   seen.add(s.id);
  }
  inventory.completed=data.completed;
  for(const s of data.residents)Object.assign(states.get(s.id),s);
  return true;
 }
 return Object.freeze({care,advance,complete,snapshot,restore,getResidents:()=>open()?Array.from(states.values(),s=>Object.freeze({...s})):[]});
}
