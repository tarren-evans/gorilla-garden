import {createAnimalCare,validateAnimalSave} from './animal-care.js';
import {HORSE_RESIDENTS as residents,HORSE_CARE as settings} from '../data/horse-residents.js';

export const STROKES=3;
export function validateHorseSave(data,unlocked=false){
 if(!unlocked)return data===undefined;
 if(!data || typeof data!=='object'||Array.isArray(data))return false;
 const {strokes,...base}=data;
 return validateAnimalSave(base,{residents,settings,unlocked}) &&
  !!strokes && typeof strokes==='object' && !Array.isArray(strokes) &&
  Object.keys(strokes).length===residents.length &&
  base.residents.every(({id,stage})=>Object.hasOwn(strokes,id)&&Number.isInteger(strokes[id])&&
   strokes[id]>=0&&strokes[id]<STROKES&&(stage==='ready'||strokes[id]===0));
}

export function createHorseCare({resources,isUnlocked}){
 const inventory={feed:0,produce:0,collected:0,sold:0};
 const {collect,snapshot,restore,...care}=createAnimalCare({residents,settings,inventory,resources,isUnlocked});
 const strokes=Object.fromEntries(residents.map(r=>[r.id,0]));
 function brush(id){
  if(care.getResident(id)?.stage!=='ready')return 0;
  if(strokes[id]+1<STROKES)return ++strokes[id];
  if(!collect(id))return 0;
  strokes[id]=0;
  return STROKES;
 }
 return Object.freeze({...care,brush,progress:id=>care.getResident(id)?strokes[id]:0,
  stock:()=>({...inventory}),
  snapshot:()=>({...snapshot(),strokes:{...strokes}}),
  restore(data){
   if(!validateHorseSave(data,isUnlocked()===true))return false;
   if(!restore(data && {residents:data.residents,inventory:data.inventory}))return false;
   for(const {id} of residents)strokes[id]=data?.strokes[id]??0;
   return true;
  }
 });
}
