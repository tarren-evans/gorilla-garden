import {room} from './farmhouse-art.js';
import {breeds,perks,species,flowers,decor,costs,catchFish,growthBonus} from '../gameplay/field-notes.js';
import {mapTrail} from '../world/map-trail.js';
import {sunGarden} from '../world/sun-garden.js';

const icons=['🥕','🥬','🍓','🍎','🎃','🐔','🦆','🐇','🐑','🐷','🐄','🐴','🍌','🌴','🦍'];
const tabs=['Map','Dogs','Fish','House','Garden'];
const btn=(cmd,text,off=false)=>'<button data-book="'+cmd+'" '+(off?'disabled':'')+'>'+text+'</button>';
export function createBook({app,world,weather,state,notes,save,stop}){
 const dialog=document.createElement('dialog');dialog.className='field-book';
 dialog.setAttribute('aria-label','My field book');app.append(dialog);
 const entry=document.createElement('button');entry.className='bag-toggle map-key';entry.textContent='Map';
 app.querySelector('.farming-inventory').prepend(entry);
 const trail=mapTrail(world),p=world.player.position,dogs=world.dogs;
 const house={name:'Farmhouse',x:60,z:-47.4},garden={name:'Friendship garden',x:60,z:-61.5};
 const bridge={name:'Fishing bridge',x:6,z:-19};
 let page='Map',sites=[],helper,water=0,petCooldown=0;
 world.playground.onCatch(()=>{
  const fish=catchFish(notes,dogs.walking);
  save();return fish;
 });
 function destination(site,label,locked=false){
  sites.push(site);return btn('go'+(sites.length-1),label,locked);
 }
 const home=()=>Math.hypot(p.x-house.x,p.z-house.z)<1.62;
 const inGarden=()=>Math.hypot(p.x-60,p.z+63)<3.1;
 function nearby(){
  if(world.playground.riding)return;
  if(home())return {type:'book',page:'House',label:'Go inside',hint:'Visit the farmhouse!',enabled:true};
  if(state.finale.earned&&inGarden())return {type:'book',page:'Garden',label:'Grow flowers',hint:'Garden with your gorilla friend.',enabled:true};
 }
 function map(){
  const dogPins=dogs.locations().map(d=>'<text x="'+(d.x+15)+'" y="'+(d.z+77)+'" font-size="7">🐾</text>').join('');
  return '<p>Tap an open place and follow the blue trail. The blue dot is you.</p>'+
   '<div class="atlas"><svg viewBox="0 0 150 150" preserveAspectRatio="none" aria-hidden="true">'+
   '<path d="M0 56 Q55 60 150 56" stroke="#59bcdc" stroke-width="6" fill="none"/>'+
   '<path d="M21 66 V51 Q21 47 34 47 L70 42 Q75 42 75 30" fill="none" stroke="#ffdf93" stroke-width="3"/>'+
   dogPins+'<circle cx="'+(p.x+15)+'" cy="'+(p.z+76)+'" r="3.3" fill="#1466cc" stroke="white" stroke-width="1.1"/></svg>'+
   '<div class="north">'+destination(bridge,'🎣 Bridge')+destination(house,'🏡 House')+destination({x:60,z:-66,name:'Backyard'},'🛝 Yard')+'</div>'+
   '<div class="tiles">'+[...world.tiles].sort((a,b)=>a.row-b.row||a.column-b.column).map(t=>{
    const f=world.getFarmStatus(t.id);
    return destination({...t,name:f.definition.name},'<b>'+t.id+' '+(f.unlocked?icons[t.id-1]:'🔒')+'</b><small>'+f.definition.name+'</small>',!f.unlocked);
   }).join('')+'</div></div>'+
   (trail.goal?btn('cancel','Stop trail to '+trail.goal.name):'');
 }
 function dogsPage(){
  return '<p>Walk up to a dog or take one along. Pet and feed them to fill five hearts!</p>'+breeds.map((name,i)=>{
   const dog=dogs.locations().find(d=>d.name===name),known=!dogs.waiting(name);
   const near=known&&(dogs.walking===name||dogs.nearest()===name);
   return '<article><div><b>'+name+'</b> '+('♥'.repeat(notes.hearts[i])+'♡'.repeat(5-notes.hearts[i]))+'<small>'+perks[i]+'</small></div>'+
   (near?btn('pet'+i,'Pet')+btn('feed'+i,'Treat × '+notes.treats,!notes.treats):dog?destination(dog,'Find '+name):'Keep exploring')+'</article>';
  }).join('')+'<p>Make treats in the farmhouse kitchen.</p>';
 }
 function fishPage(){
  return '<p>Catch and release all four fish to earn a shelf trophy.</p>'+species.map((name,i)=>{
   const f=notes.fish[i];
   return '<article><b>🐟 '+(f.count?name:'Mystery fish')+'</b>'+(f.count?f.count+' caught · Best '+f.best+' cm':'Undiscovered')+'</article>';
  }).join('')+destination(bridge,'Go fishing');
 }
 function housePage(){
  if(!home())return '<p>Come inside to rest, cook and decorate.</p>'+destination(house,'Show the way home');
  const coins=state.snapshot().coins;
  return '<p>Day '+notes.day+' · '+(notes.time<90?'Morning':notes.time<165?'Afternoon':notes.time<215?'Sunset':notes.time<343?'Night':'Dawn')+'</p>'+room(notes,state.finale.earned)+'<p>'+coins+' coins · '+notes.treats+' treats · '+notes.bouquets+' bouquets</p>'+
   btn('rest','Sleep until morning')+btn('bake','Bake 3 dog treats',notes.treats>6)+
   decor.map((name,i)=>'<article>'+name+btn('buy'+i,notes.decor[i]?'Owned':costs[i]+' coins',notes.decor[i]||coins<costs[i])+'</article>').join('')+
   '<small>Earn shelf trophies for the Golden Carrot, four fish and five full friendships.</small>';
 }
 function gardenPage(){
  if(!state.finale.earned)return '<p>Earn the Golden Carrot to grow a flower garden with your gorilla friend behind the house.</p>';
  if(!inGarden())return destination(garden,'Visit your friendship garden');
  return '<p>Choose three flowers. Your friend grows them for you! Make a bouquet to bring home.</p>'+
   notes.beds.map((id,i)=>'<article>Bed '+(i+1)+flowers.map((f,j)=>btn('plant'+i+j,f,id===j+1)).join('')+'</article>').join('')+
   btn('pick','Gather bouquet · '+notes.bouquets,!notes.beds.every(Boolean));
 }
 function draw(msg=''){
  sites=[];
  const body={Map:map,Dogs:dogsPage,Fish:fishPage,House:housePage,Garden:gardenPage}[page]();
  dialog.innerHTML='<header>'+tabs.map(t=>btn(t,t,t===page)).join('')+btn('close','Close')+'</header><section>'+body+'</section><footer role="status"></footer>';
  dialog.querySelector('footer').textContent=msg||'My field book';
 }
 function open(tab='Map'){
  if(dialog.open||app.querySelector('dialog[open]'))return false;
  stop();page=tab;draw();dialog.showModal();return true;
 }
 entry.onclick=()=>open();
 dialog.onclick=e=>{
  const cmd=e.target.closest('[data-book]')?.dataset.book;if(!cmd)return;
  if(cmd==='close')return dialog.close();
  if(tabs.includes(cmd)){page=cmd;return draw();}
  if(cmd==='cancel'||cmd.startsWith('go')){
   trail.set(cmd==='cancel'?null:sites[Number(cmd.slice(2))]);dialog.close();return;
  }
  const i=Number(cmd.at(-1)),before=structuredClone(notes),snapshot=state.exportSave();
  let msg='';
  if(page==='House'&&home()){
   if(cmd==='rest'){
    state.update(360-notes.time);state.refillWater();
    notes.time=0;notes.day=Math.min(99999,notes.day+1);
    msg='Good morning! Watered plants grew and your can is full.';
   }
   if(cmd==='bake'&&notes.treats<=6){notes.treats+=3;msg='Three warm treats for the dogs!';}
   if(cmd.startsWith('buy')&&!notes.decor[i]&&state.spendExpansion(costs[i])){notes.decor[i]=true;msg='Your new decoration is up!';}
  }else if(page==='Dogs'&&[dogs.walking,dogs.nearest()].includes(breeds[i])&&!dogs.waiting(breeds[i])){
   if(notes.hearts[i]>=5)return draw(breeds[i]+' loves you!');
   if(cmd.startsWith('pet')&&petCooldown>0)return draw('Take a little walk before the next pet.');
   if(cmd.startsWith('feed')&&notes.treats)notes.treats--;
   else if(cmd.startsWith('pet'))petCooldown=8;
   else return;
   notes.hearts[i]++;world.dogs.showLove(breeds[i]);msg=breeds[i]+' gained a heart!';
  }else if(page==='Garden'&&state.finale.earned&&inGarden()){
   if(cmd.startsWith('plant')){notes.beds[Number(cmd.at(-2))]=i+1;msg='Your friend grew '+flowers[i].toLowerCase()+'!';}
   if(cmd==='pick'&&notes.beds.every(Boolean)){notes.beds.fill(0);notes.bouquets=Math.min(99999,notes.bouquets+1);msg='A bouquet for the house!';}
   helper?.wave();
  }
  if(!msg)return;
  if(!save()){Object.assign(notes,before);state.restoreSave(snapshot);return draw('Could not save. Please try again.');}
  if(cmd==='rest')weather.reset();
  draw(msg);
  if(cmd==='rest')dialog.querySelector('.cutaway')?.animate([{filter:'brightness(.32)'},{filter:'brightness(1)'}],{duration:1050});
 };
 function update(dt){
  if(state.finale.earned){helper??=sunGarden(world,notes);helper.update(dt);}
  trail.update(dt);
  if(dialog.open)return;
  petCooldown=Math.max(0,petCooldown-dt);
  if(dogs.walking==='Kona'&&(water+=dt)>=15){water=0;state.addSplash();}
  const label=trail.goal?'Map ↗':'Map';if(entry.textContent!==label)entry.textContent=label;
 }
 return {open,nearby,update,bonus:()=>growthBonus(notes,dogs.walking),get active(){return dialog.open;},close:()=>dialog.close()};
}
