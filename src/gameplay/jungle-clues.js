// Permanent discoveries. Clues can be inspected in any order.
export const CLUE_COINS=200;
export const JUNGLE_CLUES=Object.freeze([
 {id:'prints',name:'Muddy trail',x:-7,z:4.7,hint:'Look beside the red flowers.',story:'Five toes and a big heel. A gorilla walked here!'},
 {id:'peel',name:'Banana peel',x:-5.5,z:-6.8,hint:'Search beneath the banana leaves.',story:'Someone stopped here for a banana snack.'},
 {id:'hand',name:'Muddy handprint',x:1.4,z:7.7,hint:'Check the tall gray rock.',story:'A big muddy hand left a print on the rock.'},
 {id:'nest',name:'Leaf nest',x:6.4,z:-6.5,hint:'Look for a bed of leaves near the palms.',story:'The gorilla made a soft bed from folded leaves.'},
 {id:'carrot',name:'Carrot carving',x:8.4,z:2.8,hint:'Check the carved rock by the orange flowers.',story:'A carrot carved in stone! Is that what the gorilla is guarding?'}
].map(Object.freeze));
const ids=new Set(JUNGLE_CLUES.map(c=>c.id));
export function validateJungleSave(data,unlocked=false){
 if(!unlocked)return data===undefined;
 return !!data && typeof data==='object' && !Array.isArray(data) &&
  Array.isArray(data.found) &&
  (Object.keys(data).length===1 ||
   (Object.keys(data).length===2 && data.paid===data.found.length)) &&
  data.found.length<=ids.size && new Set(data.found).size===data.found.length &&
  Array.from(data.found).every(id=>ids.has(id));
}
export function createJungleClues(isUnlocked,credit){
 const found=new Set();
 return Object.freeze({
  inspect(id){
   if(!isUnlocked()||!ids.has(id)||found.has(id))return false;
   return !!credit(CLUE_COINS,()=>found.add(id));
  },
  has:id=>found.has(id),
  count:()=>found.size,
  next:()=>JUNGLE_CLUES.find(c=>!found.has(c.id)),
  snapshot:()=>({found:[...found],paid:found.size}),
  restore(data){
   if(!validateJungleSave(data,isUnlocked()))return false;
   // Old saves predate clue payouts. The next snapshot records the credit.
   if(data?.found.length && data.paid===undefined &&
      !credit(data.found.length*CLUE_COINS,()=>{}))return false;
   found.clear();
   for(const id of data?.found??[])found.add(id);
   return true;
  }
 });
}
