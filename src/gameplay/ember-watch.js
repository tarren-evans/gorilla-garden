// Only the current growing cycle is at risk. Inventory, roots and mission totals stay safe.
export const cropFarm={plot:1,'vegetable-plot':2,'berry-plot':3,'orchard-plot':4,'pumpkin-plot':5,'rabbit-plot':8,'tropical-plot':13};
const key=t=>cropFarm[t.type]+'/'+t.id;
export function emberState(raw){
 const count=(v,max)=>Number.isInteger(v)&&v>0?Math.min(max,v):0;
 return {work:count(raw?.work,100),wave:count(raw?.wave,13),
  fires:Array.isArray(raw?.fires)?[...new Set(raw.fires.filter(v=>typeof v==='string'&&v.length<=80))].slice(0,64):[]};
}
export function emberWatch(notes,state,targets){
 notes.dug??=[];
 const damaged=t=>!!t&&notes.dug.includes(key(t));
 function dig(t){
  if(!t||damaged(t)||!state.scorch(t))return false;
  notes.dug.push(key(t));
  notes.embers.fires=notes.embers.fires.filter(k=>k!==key(t));
  return true;
 }
 function replant(t){
  if(!damaged(t)||!state.replant(t))return false;
  notes.dug=notes.dug.filter(k=>k!==key(t));
  return true;
 }
 const beds=()=>targets.filter(t=>Object.hasOwn(cropFarm,t.type));
 const level=()=>Math.min(4,Math.floor(notes.embers.work/6));
 const burning=t=>!!t&&notes.embers.fires.length>0&&notes.embers.fires.includes(key(t));
 function active(){return beds().filter(burning);}
 function work(){notes.embers.work=Math.min(100,notes.embers.work+1);}
 function spread(){
  const e=notes.embers;
  const available=beds().filter(t=>!damaged(t)&&!burning(t)&&state.atRisk(t));
  // Rotate between farms before adding more fires on the same farm.
  const groups=[...new Set(available.map(t=>cropFarm[t.type]))];
  if(!groups.length)return;
  const start=(notes.day+e.wave)%groups.length;
  const amount=level()===4?Math.ceil(available.length/Math.max(1,13-e.wave)):1;
  for(let i=0;i<Math.max(amount,Math.min(groups.length,3+Math.floor(level()/2)),1+Math.floor(level()/2));i++){
   const farm=groups[(start+i)%groups.length];
   const t=available.find(t=>cropFarm[t.type]===farm&&!burning(t))??available.find(t=>!burning(t));
   if(!t)break;
   e.fires.push(key(t));
  }
 }
 function douse(t){
  if(!burning(t))return 0;
  const e=notes.embers,n=e.fires.length;
  e.fires=e.fires.filter(k=>!k.startsWith(cropFarm[t.type]+'/'));
  return n-e.fires.length;
 }
 function update(enabled){
  const e=notes.embers,time=notes.time;
  if(!enabled){if(e.wave||e.fires.length||e.work)notes.embers=emberState();return 0;}
  if(time>=85&&time<212&&e.wave){
   let lost=0;
   for(const t of active())if(dig(t))lost++;
   notes.embers=emberState();
   return lost;
  }
  if(time<212||time>=334)return 0;
  // First wave marks the distant warning. Busier days shorten the safe interval.
  const due=1+Math.floor((time-212)/(32-level()*5.5));
  if(e.wave<due){e.wave=due;if(due>1)spread();}
  return 0;
 }
 function knock(farm,p){
  const dist=t=>Math.hypot(t.x-p.x,t.z-p.z);
  return dig(beds().filter(t=>cropFarm[t.type]===farm&&!damaged(t)&&state.hasCrop(t)).sort((a,b)=>dist(a)-dist(b))[0]);
 }
 return {level,work,active,burning,douse,update,damaged,knock,replant};
}
