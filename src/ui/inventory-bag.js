import {JUNGLE_CLUES} from '../gameplay/jungle-clues.js';
import {itemIconMarkup} from './item-icons.js';

const supplies=[
 [],['carrotSeed','carrot','goldenCarrot'],
 ...[['lettuce','tomato'],['strawberry','blueberry'],['apple','pear'],['pumpkin','corn']].map(pair=>pair.flatMap(id=>[id+'Seed',id])),
 ['chickenFeed','egg'],['duckFeed','duckEgg'],['carrot','rabbitCompost'],
 ['sheepFeed','wool'],['pigFeed','pigCompost'],['dairyFeed','milk'],['horseFeed','horseHair'],
 ['bananaSeed','banana','pineappleSeed','pineapple']
];
export const localSupply=(farm,icon)=>icon==='water'||!!supplies[farm]?.includes(icon);

export function createInventoryBag(hud,items,slots,onChange,getJournal=()=>null,earned=()=>false,quest=()=>""){
 const bar=hud.querySelector('.farming-inventory');
 const button=document.createElement('button');
 button.className='bag-toggle';button.type='button';button.setAttribute('aria-haspopup','dialog');
 button.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6V4Q12 0 15 4V6M4 21V10Q4 5 12 5T20 10V21ZM7 20V14H17V20M8 10H16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>Bag';
 bar.prepend(button);
 const bag=document.createElement('dialog');
 bag.className='garden-bag';bag.setAttribute('aria-label','My inventory');
 bag.innerHTML='<header>My Bag<button type="button" autofocus>Done</button></header><div class="bag-grid"></div>';
 hud.appendChild(bag);
 const grid=bag.querySelector('.bag-grid');
 bag.querySelector('button').addEventListener('click',()=>bag.close());
 bag.addEventListener('close',()=>onChange(false));
 button.addEventListener('click',()=>{
  grid.replaceChildren();
  const guide=quest();
  if(guide){
   const card=document.createElement('section');card.className='bag-journal';
   card.innerHTML=guide;grid.append(card);
  }
  if(earned()){
   const prize=document.createElement('section');prize.className='bag-journal';
   prize.innerHTML=itemIconMarkup('goldenCarrot')+'<strong>Golden Carrot</strong> · A keepsake from your gorilla friend';
   grid.append(prize);
  }
  const journal=getJournal();
  if(journal){
   const page=document.createElement('section');page.className='bag-journal';
   const title=document.createElement('strong');title.textContent='Gorilla clues  '+journal.count()+'/5';
   page.append(title);
   for(const clue of JUNGLE_CLUES){
    const line=document.createElement('div');
    line.textContent=journal.has(clue.id)?'✓ '+clue.name+' — '+clue.story:'?  '+clue.hint;
    page.appendChild(line);
   }
   grid.append(page);
  }
  for(const [id,icon] of items){
   const {element,label}=slots.get(id);
   if(element.hidden)continue;
   const row=document.createElement('div');
   row.innerHTML=itemIconMarkup(icon)+'<span></span><strong></strong>';
   row.querySelector('span').textContent=label;
   row.querySelector('strong').textContent=element.querySelector('.inventory-count').textContent;
   grid.appendChild(row);
  }
  bag.showModal();grid.scrollTop=0;onChange(true);
 });
 let last=-1;
 return {isOpen:()=>bag.open,close:()=>bag.close(),showLocal(farm){
  if(last===farm)return;
  last=farm;
  for(const [id,icon] of items)slots.get(id).element.classList.toggle('bag-only',!localSupply(farm,icon));
 }};
}
