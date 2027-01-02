import {TITLES,SUPPLIES,BEDS} from '../gameplay/gorilla-finale.js';
import {itemIconMarkup} from './item-icons.js';

const instructions={
 meet:['Say hello','Help the hungry gorilla.','friend'],
 feed:['Give 2 bananas','Share your bananas with the gorilla.','banana'],
 fix:['Repair bed','Fit the boards and pack in the mud.','wood'],
 plant:['Plant flowers','Plant a packet in a fixed bed.','flower'],
 water:['Water flowers','Help a flower bed bloom.','water'],
 fertilize:['Add manure','Feed the soil by the gorilla.','manure'],
 seed:['Plant gold seed','Plant the special seed with your friend.','goldenCarrot'],
 grow:['Water carrot','Water the Golden Carrot.','water'],
 pull:['Pull together!','One tap and you both pull!','goldenCarrot'],
 refill:['Refill','Fill your can at the blue pool.','water'],
 wait:['Growing','Watch your carrot grow!','goldenCarrot'],
 visit:['Say hello','Look what you grew together!','friend']
};
const symbols={
 friend:'<circle cx="20" cy="22" r="16" fill="#50353a"/><rect x="9" y="12" width="22" height="20" rx="8" fill="#be8974"/><path d="M4 11H36M12 6H28" stroke="#ffca30" stroke-width="6"/><path d="M15 18v4m10-4v4m-10 4q5 5 10 0" fill="none" stroke="#39252c" stroke-width="3"/>',
 wood:'<g fill="#edb772" stroke="#7e4a26" stroke-width="2" transform="rotate(-20 20 20)"><rect x="3" y="8" width="34" height="11"/><rect x="3" y="20" width="34" height="11"/><path d="M11 7v25M29 7v25" stroke-width="4"/></g>',
 flower:'<path fill="#73cb69" d="M19 39V16h3v15l12-7-3 9-10 6L9 31l-4-8 14 7Z"/><path fill="#ff808e" d="M14 9a6 6 0 1 1 12 0 6 6 0 1 1 3 11 6 6 0 1 1-9 5 6 6 0 1 1-9-5A6 6 0 1 1 14 9"/><circle cx="20" cy="16" r="6" fill="#ffdf42"/>',
 mud:'<path fill="#dd9b54" d="M4 13h32l-4 23H8Z"/><ellipse cx="20" cy="13" rx="16" ry="7" fill="#81513a" stroke="#ffc88c" stroke-width="3"/>'
};
symbols.manure=symbols.mud.replace('#81513a','#452617')+'<path fill="#92da63" d="M20 17Q6 13 10 3Q21 5 20 17Q20 3 33 3Q32 15 20 17"/>';
export function questIcon(icon){
 return symbols[icon]?'<svg aria-hidden="true" width="28" height="28" viewBox="0 0 40 40">'+symbols[icon]+'</svg>':itemIconMarkup(icon);
}
export function task(id){
 const item=SUPPLIES.find(s=>s.id===id);
 if(item)return {id,label:item.label,hint:item.label+'.',icon:item.icon,farm:item.farm};
 const key=id.startsWith('grow')?'grow':id.split('-')[0];
 const [label,hint,icon]=instructions[key];
 return {id,label,hint,icon,farm:15};
}
export function nextTasks(f,water){
 if(f.earned)return [];
 if(f.wait)return ['wait'];
 const ids=f.pending();
 if(!water&&(ids[0]?.startsWith('water-')||ids[0]?.startsWith('grow')))return ['refill'];
 return ids;
}
export function describeQuest(f,water,world){
 const ids=nextTasks(f,water);
 if(!ids.length)return null;
 const t=task(ids[0]);
 const where=world.getFarmStatus(t.farm).definition.name;
 const title=f.stage+'/7  '+TITLES[f.stage-1];
 let detail=t.label;
 if(t.id==='wait')detail='Growing ... '+Math.ceil(f.wait)+'s';
 else if(t.id.startsWith('grow'))detail+=' '+(f.growth+1)+'/3';
 else if(t.icon==='wood'&&t.farm!==15)detail+=' ('+(6-ids.length*2)+'/6)';
 else if(ids[0].includes('-')||t.icon==='flower')detail+=' ('+(3-ids.length)+'/3)';
 return {title,detail,icon:t.icon,where,ids};
}
export function journal(f,water,world){
 if(!f.met||f.earned)return '';
 const q=describeQuest(f,water,world);
 const count=icon=>SUPPLIES.filter(s=>s.icon===icon&&f.has(s.id)).length;
 const beds=prefix=>BEDS.filter(id=>f.has(prefix+'-'+id)).length;
 return '<strong>'+q.title+'</strong><div>'+questIcon(q.icon)+' '+q.detail+' &middot; '+q.where+'</div>'+
  '<div>Bananas '+(f.has('feed')?'shared':f.snack?'packed':'needed')+' &middot; Boards '+count('wood')*2+'/6 &middot; Mud '+count('mud')+'/1</div>'+
  '<div>Fixed '+beds('fix')+'/3 &middot; Seeds '+count('flower')+'/3 &middot; Flowers '+f.count+'/3</div>'+
  '<div>Manure '+count('manure')+'/1 &middot; Carrot watered '+f.growth+'/3</div>';
}
