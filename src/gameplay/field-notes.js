import {emberState} from './ember-watch.js';
export const breeds=['Rue','Ziggy','Fiona','Kona','Oakland'];
export const perks=['Plants grow faster','Animals get ready faster','Find bigger fish','Refill one splash every 15 seconds','Help both plants and animals'];
export const species=['Salmon','Rainbow trout','Bluegill','Golden carp','Sturgeon'];
export const flowers=['Daisies','Poppies','Lavender'];
export const colors=[0xfff6db,0xf64f53,0xb098fa];
export const decor=['Braided rug','Window flowers','Star garland'];
export const costs=[15,25,40];
export function fieldNotes(raw){
 const int=(v,max=99999)=>Number.isInteger(v)&&v>=0&&v<=max?v:0;
 return {
  dug:emberState({fires:raw?.dug}).fires,embers:emberState(raw?.embers),day:int(raw?.day)||1,time:int(raw?.time,359),
  hearts:breeds.map((_,i)=>int(raw?.hearts?.[i],5)),
  fish:species.map((_,i)=>({count:int(raw?.fish?.[i]?.count),best:int(raw?.fish?.[i]?.best,i===4?240:120)})),
  decor:decor.map((_,i)=>raw?.decor?.[i]===true),
  beds:flowers.map((_,i)=>int(raw?.beds?.[i],3)),
  treats:int(raw?.treats,9),bouquets:int(raw?.bouquets)
 };
}
export const sturgeonDue=notes=>notes.fish.reduce((n,f)=>n+f.count,0)%5===4;
export function catchFish(notes,friend,random=Math.random,giant=false){
 const first=notes.fish.slice(0,4).findIndex(f=>!f.count);
 const id=giant?4:first===0?0:first>0&&random()<.52?first:Math.floor(random()*4);
 const length=Math.round([35,21,10,27,112][id]+random()*[40,34,17,39,90][id]+(friend==='Fiona'?8:0));
 const f=notes.fish[id];f.count=Math.min(99999,f.count+1);
 const record=length>f.best;f.best=Math.max(length,f.best);
 return {id,name:species[id],length,record};
}
export function growthBonus(notes,name){
 const i=breeds.indexOf(name);
 const bonus=i<0?0:.1+.02*notes.hearts[i];
 return {plants:1+(i===0?bonus:i===4?bonus*.7:0),animals:1+(i===1?bonus:i===4?bonus*.7:0)};
}
