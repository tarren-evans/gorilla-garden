import {marketRows} from '../gameplay/market.js';
import {itemIconMarkup,getItemIcon} from './item-icons.js';

export function createMarket({app,state,world,near,persist,progress,expand,fact,onChange}){
 const panel=document.createElement('dialog');
 panel.className='garden-market';
 panel.setAttribute('aria-labelledby','market-name');
 panel.innerHTML='<header><h2 id="market-name"></h2><strong class="market-balance">'+itemIconMarkup('credits')+'<span aria-hidden="true">&times;</span><span data-credit-count></span></strong><button data-cmd="close">Close</button></header><div class="market-scroll"></div><footer role="status"></footer>';
 app.append(panel);
 const balance=panel.querySelector('.market-balance'),amount=panel.querySelector('[data-credit-count]');
 const list=panel.querySelector('.market-scroll'),message=panel.querySelector('footer');
 let mode,local,tab,story,lastCoins;
 const rows=()=>marketRows(state,world.getLoadedFarmIds(),mode,local);
 const access=()=>panel.open&&near(mode,local);
 function close(){
  if(!panel.open)return;
  panel.close();onChange(false);
 }
 function draw(){
  const coins=state.snapshot().coins;
  lastCoins=coins;
  amount.textContent=String(coins);
  balance.setAttribute('aria-label',coins+' CamCam Credits');
  const offers=rows().filter(r=>r.action===tab);
  let content='';
  if(mode==='store')content='<nav>'+['buy','sell'].map((id,i)=>
   '<button data-cmd="'+id+'" aria-pressed="'+(id===tab)+'">'+(i?'Sell goods':'Buy supplies')+'</button>').join('')+'</nav>';
  if(mode==='jefe'){
   content+='<aside>'+story+' <button data-cmd="fact">Another fact</button></aside><h3>Jefe’s deals · Save at least 20%</h3>';
   offers.sort((a,b)=>Number(b.farm===local)-Number(a.farm===local));
  }
  if(tab==='sell'&&!offers.length)content+='<p>Bring your harvest here to earn coins.</p>';
  for(const r of offers){
   const label=getItemIcon(r.item)?.label??r.item;
   const button=(q,text,disabled)=>'<button data-item="'+r.item+'" data-q="'+q+'" '+(disabled?'disabled':'')+'>'+text+'</button>';
   content+='<article>'+itemIconMarkup(r.item)+'<div><b>'+label+'</b><small>In bag · '+(r.held??r.amount)+'</small></div>'+
    (tab==='sell'?button(r.amount,'Sell '+r.amount+' · +'+r.value+' coins',false):
     [1,5].map(q=>button(q,'Buy '+q+' · '+r.cost(q)+(r.cost(q)===1?' coin':' coins'),coins<r.cost(q)||r.held+q>99)).join(''))+'</article>';
  }
  if(tab==='buy'&&state.snapshot().seeds===0)content+='<button data-cmd="free">Free carrot seeds</button>';
  if(mode!=='jefe'){
   const status=progress(local);
   if(!status.alreadyUnlocked){
    const name=world.getFarmStatus(status.nextFarmId).definition.name;
    content+='<aside><h3>Next · '+name+'</h3>'+status.objectives.map(o=>'<div>'+o.label+' · '+Math.min(o.current,o.target)+' / '+o.target+'</div>').join('')+
     '<button data-cmd="unlock" '+(status.eligible?'':'disabled')+'>Open for '+status.cost+' coins</button></aside>';
   }
  }
  list.innerHTML=content;
 }
 function open(kind,id){
  if(panel.open||!near(kind,id))return false;
  mode=kind;local=id;tab=mode==='crate'?'sell':'buy';
  panel.querySelector('h2').textContent=mode==='jefe'?'Jefe':mode==='crate'?'Selling crate':'General Store';
  story=mode==='jefe'?fact(id):'';
  message.textContent=mode==='crate'?'Need supplies? Visit Jefe or the General Store in Farm 1.':'Replant with the seed you get back at harvest.';
  draw();list.scrollTop=0;
  panel.showModal();onChange(true);
  return true;
 }
 panel.oncancel=e=>{e.preventDefault();close();};
 panel.onclick=e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  const {cmd,item,q}=b.dataset;
  if(cmd==='close'||!access())return close();
  if(cmd==='fact'&&mode==='jefe')story=fact(local);
  else if(mode==='store'&&(cmd==='buy'||cmd==='sell'))tab=cmd;
  else if(cmd==='unlock'&&mode!=='jefe'){
   if(expand(local)){close();return;}
   message.textContent='Could not open the gate. Try again.';
  }else if(cmd==='free'&&tab==='buy'){
   message.textContent=persist(()=>state.collectSeeds())?'Carrot seeds added!':'Could not add seeds.';
  }else if(item){
   const r=rows().find(r=>r.item===item&&r.action===tab);
   if(!r||(tab==='sell'&&r.amount!==Number(q)))return draw();
   const paid=persist(()=>r.run(Number(q)));
   message.textContent=!paid?'Could not save this trade. Try again.':tab==='buy'?
    'Added '+q+' to your bag!':'Sold! You earned '+paid+' coins.';
  }
  draw();
 };
 return {open,close,isOpen:()=>panel.open,refresh(){
  if(!access())close();
  else if(state.snapshot().coins!==lastCoins)draw();
 }};
}
