import {dayPhase} from './daylight.js';
import {emberState} from '../gameplay/ember-watch.js';
import {homeActions} from '../world/home-actions.js';
import {breeds,perks,species,flowers,decor,costs,sturgeonDue,catchFish,growthBonus} from '../gameplay/field-notes.js';
import {mapTrail} from '../world/map-trail.js';
import {sunGarden} from '../world/sun-garden.js';

const icons=['🥕','🥬','🍓','🍎','🎃','🐔','🦆','🐇','🐑','🐷','🐄','🐴','🍌','🌴','🦍'];
const tabs=['Map','Dogs','Fish','House','Garden'];
const btn=(cmd,text,off=false)=>'<button data-book="'+cmd+'" '+(off?'disabled':'')+'>'+text+'</button>';
export function createBook({app,world,weather,state,notes,save,stop}){
 const dialog=document.createElement('dialog');dialog.className='field-book';
 dialog.setAttribute('aria-label','My field book');app.append(dialog);
 const entry=document.createElement('button');entry.className='bag-toggle map-key';entry.textContent='Map';
 entry.type='button';
 app.querySelector('.level-badge').before(entry);
 const trail=mapTrail(world),p=world.player.position,dogs=world.dogs;
 const house={name:'Farmhouse',x:60,z:-47.4},garden={name:'Friendship garden',x:60,z:-61.5};
 const bridge={name:'Fishing bridge',x:6,z:-19};
 let page='Map',sites=[],helper,water=0,petCooldown=0;
 world.playground.onCatch(giant=>{
  const fish=catchFish(notes,dogs.walking,Math.random,giant);
  save();return fish;
 },()=>sturgeonDue(notes));
 function destination(site,label,locked=false){
  sites.push(site);return btn('go'+(sites.length-1),label,locked);
 }
 const actions3D=homeActions(world.homestead,world.avatar);
 const living=world.homestead.userData.house;
 const home=()=>living.inside(p);
 const dress=()=>living.dress(notes,state.finale.earned);
 dress();
 const actions={
  bed:['Sleep','Sleep to protect your crops.'],
  kitchen:['Bake treats','Make three dog treats.'],
  dresser:['Decorate','Choose decorations for your home.'],
  hearth:['Warm up','Rest beside the fireplace.'],
  sofa:['Sit down','Take a break by the window.']
 };
 function use(id,notify){
  if(actions3D.active||id!==living.station(p))return false;
  if(id==='dresser')return open('House');
  if(id==='sofa'||id==='hearth'){
   stop();actions3D.start(id);
   notify(id==='sofa'?'A cozy spot to rest!':'Toasty warm!');
   return true;
  }
  const before=structuredClone(notes),snapshot=state.exportSave();
  if(id==='bed'){
   notes.embers=emberState();
   state.update(360-notes.time);state.refillWater();
   notes.time=0;notes.day=Math.min(99999,notes.day+1);
  }else if(id==='kitchen'&&notes.treats<=6)notes.treats+=3;
  else return false;
  if(!save()){Object.assign(notes,before);state.restoreSave(snapshot);notify('Could not save. Try again.');return false;}
  stop();
  if(id==='bed'){
   const shade=document.createElement('div');
   shade.style.cssText='position:absolute;inset:0;background:#080f1c;opacity:0;pointer-events:none';
   app.querySelector('#game-viewport').append(shade);
   actions3D.start(id,{shade,reset:()=>weather.reset(),
    greet:()=>notify('Good morning! Your watering can is full.')});
  }else{
   actions3D.start(id,{ready:()=>notify('Three warm treats for the dogs!')});
  }
  return true;
 }
 const inGarden=()=>Math.hypot(p.x-60,p.z+63)<3.1;
 function nearby(){
  if(world.playground.riding)return;
  const station=living.station(p);
  if(station){
   const [label,hint]=actions[station],full=station==='kitchen'&&notes.treats>6;
   return {type:'book',station,label,hint:full?'Share treats with your dogs first.':hint,enabled:!full};
  }
  if(!world.sheltered&&state.finale.earned&&inGarden())return {type:'book',page:'Garden',label:'Grow flowers',hint:'Garden with your gorilla friend.',enabled:true};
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
  if(dogs.sheltered)return '<p>The dogs are tucked in for the night. '+(dogs.companion?dogs.companion+' will join you again in the morning!':'Visit them in the morning!')+'</p>';
  return '<p>Walk up to a dog or take one along. Pet and feed them to fill five hearts!</p>'+breeds.map((name,i)=>{
   const dog=dogs.locations().find(d=>d.name===name),known=!dogs.waiting(name);
   const near=known&&(dogs.walking===name||dogs.nearest()===name);
   return '<article><div><b>'+name+'</b> '+('♥'.repeat(notes.hearts[i])+'♡'.repeat(5-notes.hearts[i]))+'<small>'+perks[i]+'</small></div>'+
   (near?btn('pet'+i,'Pet')+btn('feed'+i,'Treat × '+notes.treats,!notes.treats):dog?destination(dog,'Find '+name):'Keep exploring')+'</article>';
  }).join('')+'<p>Make treats in the farmhouse kitchen.</p>';
 }
 function fishPage(){
  return '<p>Catch the first four kinds for a trophy. Every fifth catch is a sturgeon. Reel three times!</p>'+species.map((name,i)=>{
   const f=notes.fish[i];
   return '<article><b>🐟 '+(f.count?name:'Mystery fish')+'</b>'+(f.count?f.count+' caught · Best '+f.best+' cm':'Undiscovered')+'</article>';
  }).join('')+destination(bridge,'Go fishing');
 }
 function housePage(){
  if(!home())return '<p>Come inside to rest, cook and decorate.</p>'+destination(house,'Show the way home');
  const coins=state.snapshot().coins;
  return '<p>Day '+notes.day+' · '+dayPhase(notes.time)+'</p>'+'<p>Use the bed to sleep and the oven to bake treats.</p>'+'<p>'+coins+' coins · '+notes.treats+' treats · '+notes.bouquets+' bouquets</p>'+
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
  if(actions3D.active||dialog.open||app.querySelector('dialog[open]'))return false;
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
  dress();draw(msg);
 };
 function update(dt){
  if(state.finale.earned){helper??=sunGarden(world,notes);helper.update(dt);}
  actions3D.update(dt);
  app.classList.toggle("home-scene",actions3D.active);
  if(home())dress();
  trail.update(dt);
  if(dialog.open)return;
  petCooldown=Math.max(0,petCooldown-dt);
  if(dogs.walking==='Kona'&&(water+=dt)>=15){water=0;state.addSplash();}
  const label=trail.goal?'Map ↗':'Map';if(entry.textContent!==label)entry.textContent=label;
 }
 return {get day(){return notes.day;},open,use,nearby,update,bonus:()=>growthBonus(notes,dogs.walking),actions3D,get active(){return dialog.open||actions3D.active;},close(){actions3D.finish();app.classList.remove("home-scene");dialog.close();}};
}
