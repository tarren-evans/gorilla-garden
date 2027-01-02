import {farmerProfile} from './farmer-profile.js';
import {SAVE_SETTINGS} from './adventure-save.js';

// Old keys always belong to the first farmer. Each open tab keeps its original slot.
export function familySlots(memory){
 let store=memory;
 try{store??=globalThis.localStorage;}catch{}
 const key='gorilla-garden.active-slot';
 function read(k){try{return store?.getItem(k);}catch{return null;}}
 const valid=id=>[1,2,3].includes(id);
 const active=valid(Number(read(key)))?Number(read(key)):1;
 function scope(id){
  const prefix=id===1?'':'farmer-'+id+':';
  return {slot:id,temporary:!!memory,getItem:k=>read(prefix+k),setItem:(k,v)=>store.setItem(prefix+k,v),removeItem:k=>store.removeItem(prefix+k)};
 }
 function cards(){
  return [1,2,3].map(id=>{
   const s=scope(id),profile=farmerProfile(s).current;
   const raw=s.getItem(SAVE_SETTINGS.primaryKey)||s.getItem(SAVE_SETTINGS.recoveryKey);
   let count=0;
   try{count=JSON.parse(raw)?.unlockedFarms?.length||0;}catch{}
   return {id,name:profile.names[profile.style],status:count?count+' of 15 farms':raw?'Saved adventure':'New adventure'};
  });
 }
 function select(id){
  if(memory||!valid(id))return false;
  try{store.setItem(key,String(id));return read(key)===String(id);}catch{return false;}
 }
 return {active,storage:scope(active),cards,select};
}
