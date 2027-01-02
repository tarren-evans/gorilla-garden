import {credits,recordings} from '../data/wildlife.js';
import {nearRiverDistance} from '../world/countryside-water-layout.js';
import {bridgeX} from '../world/homestead-layout.js';

// One shared Web Audio context. Short, filtered noise bursts keep effects small.
export function soundscape(storage,world,weather){
 const read=(k,fallback)=>{try{const v=Number(storage.getItem('gg-'+k)??fallback);return v>=0&&v<=100?v:fallback;}catch{return fallback;}};
 const volume={music:read('music',10),effects:read('effects',55),steps:read('steps',65)};
 let ctx,bus,noise,active=false,oldX,oldZ,distance=0,bird=2,previous='',trackURL='';
 const theme="./evening-on-the-porch.mp3";
 const morning=new Audio('./morning.mp3');morning.loop=true;
 const hollow=new Audio('./antlered-presence.mp3');hollow.loop=true;
 const song=new Audio(theme);song.loop=true; song.volume=volume.music/100;
 const status=s=>{const el=document.querySelector('#track-status');if(el)el.textContent=s;};
 const menu=new Audio("./woodland-wonder.mp3");menu.loop=true;
 const MENU=3;
 const tracks=[song,morning,hollow,menu],weights=[0,0,0,1];
 let target=MENU,menuFrame=0;
 for(const track of tracks)track.preload='auto';
 // A browser can defer a media element until play(). Prime at zero volume
 // while the outgoing track holds its level, then fade by power.
 function prime(track){
  if(volume.music&&!document.hidden&&track.src&&track.paused){
   track.volume=0;track.play().catch(()=>{});
  }
 }
 function menuFade(){
  if(menuFrame)cancelAnimationFrame(menuFrame);
  if(!globalThis.requestAnimationFrame){blend(4);return;}
  let last=performance.now();
  const step=now=>{
   if(active||document.hidden)return;
   blend(Math.min(.1,(now-last)/1000));last=now;
   if(weights[target]<1&&!tracks[target].error)menuFrame=requestAnimationFrame(step);
  };
  menuFrame=requestAnimationFrame(step);
 }
 function playback(){
  for(const [i,track] of tracks.entries()){
   track.volume=Math.sqrt(weights[i])*volume.music/100;
   if(!document.hidden&&volume.music&&weights[i]>0&&track.src){
    if(track.paused)track.play().catch(()=>{});
   }else track.pause();
  }
 }
 function blend(dt){
  const haunting=weather.nightfall&&world.jefe?.transformed&&!hollow.error;
  const dusk=weather.clock>=165&&weather.clock<334;
  let next=!active?MENU:haunting?2:trackURL||dusk||weather.nightfall?0:1;
  if(tracks[next].error)next=tracks.findIndex(track=>!track.error);
  if(next<0)return;
  const incoming=tracks[next];
  // Start a fresh morning after sleep. Leave enough of the porch theme
  // to cover the whole sunset without reaching its quiet tail.
  if(next!==target&&weights[next]===0&&(next!==0||!trackURL)&&
     (next===2||next===1&&weather.clock<2||incoming.duration-incoming.currentTime<(next===0?55:12))){
   incoming.currentTime=0;
  }
  target=next;
  if(volume.music&&!document.hidden&&incoming.src){
   prime(incoming);
   if(incoming.readyState<3||incoming.seeking||incoming.paused)return;
  }
  if(weights[next]===1)return;
  const delta=Math.min(1,dt/(next===2?1.8:4));
  let rest=0;
  for(let i=0;i<tracks.length;i++)if(i!==target){
   weights[i]=Math.max(0,weights[i]-delta);rest+=weights[i];
  }
  weights[target]=Math.max(0,1-rest);
  playback();
 }
 const calls=new Map(),until=new Map();
 let loading=false,lastFarm,previewCall;
 function soundStatus(){
  const count=recordings.filter(r=>calls.has(String(r.id))).length;
  return (loading?'Loading animal calls… ': 'Animal recordings · ')+count+' / '+recordings.length+
    (loading||count===recordings.length?'':' · Built-in effects cover missing calls.');
 }
 function refreshStatus(){
  const out=document.querySelector?.('#animal-status');
  if(out)out.textContent=soundStatus();
  for(const btn of document.querySelectorAll?.('[data-call]')??[])btn.disabled=!calls.has(btn.dataset.call);
 }
 async function loadCalls(){
  if(!ctx.decodeAudioData)return;
  loading=true;
  async function load(id,url){
   if(calls.has(String(id)))return;
   try{
    const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)return;
    const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
    // The bundled PCM clips are already trimmed and balanced offline.
    calls.set(String(id),buffer);
    refreshStatus();
   }catch{/* Unsupported formats use the game's built-in calls. */}
  }
  async function pack(base){
   try{
    const response=await fetch(base+'index.json',{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)return;
    const index=await response.json();
    await Promise.all(recordings.map(({id,key})=>{
     const name=key+'.wav';
     if(index[id]===name)return load(id,base+name);
    }));
   }catch{/* Missing local manifest or offline. */}
  }
  if(typeof __BRAMBLE_CALL__!=='undefined'&&__BRAMBLE_CALL__)await load('bramble','./bramble.wav');
  await pack('./wildlife/');
  loading=false;refreshStatus();
 }
 function recorded(id,amount=1,preview=false){
  const shared=id==='bramble'&&!calls.has('bramble');
  const call=calls.get(shared?'10':String(id));
  if(!call)return false;
  const now=ctx.currentTime;
  if((!active&&!preview)||document.hidden||ctx.state!=='running'||!volume.effects||!preview&&now<(until.get(id)??0))return true;
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=call;
  if(preview){
   previewCall?.stop();
   previewCall=src;
   src.onended=()=>{if(previewCall===src)previewCall=null;};
  }
  const pitch={Rue:1.35,Ziggy:1.14,Fiona:1.03,Kona:1.18,Oakland:.89};
  const rate=(shared ? .68 : id===0?pitch[world.dogs?.nearest?.()??world.dogs?.walking]??1:1)*(.965+Math.random()*.07);
  src.playbackRate.value=rate;
  const length=shared?Math.min(.94,call.duration):call.duration;
  const duration=length/rate;
  const level=(shared?.7:id==='geese'?.35:.42)*amount;
  gain.gain.setValueAtTime(0,now);
  gain.gain.linearRampToValueAtTime(level,now+.004);
  gain.gain.setValueAtTime(level,now+Math.max(.01,duration-.022));
  gain.gain.linearRampToValueAtTime(0,now+duration);
  src.connect(gain);gain.connect(bus);src.start(0,0,length);
  if(!preview)until.set(id,now+duration+.25);
  return true;
 }
 function grunt(preview=false,amount=1){
  if(!ctx||(!active&&!preview)||document.hidden||!volume.effects||ctx.state!=='running')return;
  if(ctx.currentTime<(until.get('bramble')??0))return;
  if(!recorded('bramble',amount,preview)){
   const pitch=.9+.2*Math.random();
   for(const t of [0,.34]){
    voice('sawtooth',95*pitch,44*pitch,.39,.036*amount,t);
    voice('sine',134*pitch,54*pitch,.45,.16*amount,t);
    voice('noise',420,115,.38,.16*amount,t);
   }
   until.set('bramble',ctx.currentTime+1.1);
  }
 }
 function unlock(){
  try{
   if(!ctx){
    const AudioEngine=window.AudioContext||window.webkitAudioContext;
    if(!AudioEngine)return;
    ctx=new AudioEngine();bus=ctx.createGain();bus.gain.value=volume.effects/100;bus.connect(ctx.destination);
    loadCalls();
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   playback();
  }catch{}
 }
 for(const event of ['pointerdown','keydown','touchend','garden-pad-active'])window.addEventListener(event,unlock,{passive:true});
 function voice(type,start,end,duration,level,delay=0){
  if(!ctx||!bus||ctx.state!=='running'||!volume.effects||document.hidden)return;
  const t=ctx.currentTime+delay,amp=ctx.createGain(),hiss=type==='noise';
  const src=hiss?ctx.createBufferSource():ctx.createOscillator();
  let tone=src;
  if(hiss){
   src.buffer=noise;tone=ctx.createBiquadFilter();tone.type='bandpass';tone.Q.value=.85;src.connect(tone);
  }else src.type=type;
  tone.frequency.setValueAtTime(start,t);tone.frequency.exponentialRampToValueAtTime(end,t+duration);
  amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(level,t+Math.min(.035,duration*.18));
  amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
  tone.connect(amp);amp.connect(bus);if(hiss)src.start(t,Math.random()*Math.max(0,.99-duration));else src.start(t);
  src.stop(t+duration+.01);
 }
 function splash(){
  voice('noise',500,3800,.57,.18);
  for(let i=0;i<4;i++)voice('sine',280+i*87,650+i*132,.095,.042,.042*i);
 }
 function animal(id){
  if(recorded(id))return;
  // Short breath and voiced components. Vary pitch between calls.
  const k=.92+Math.random()*.16;
  const call=(a,b,t,v,at=0)=>{
   voice('triangle',a*k,b*k,t,v,at);
   voice('sine',a*k*2,b*k*2,t,v*.47,at);
   voice('noise',a*4,b*3,Math.min(.87,t),v*.42,at);
  };
  if(id===6){
   for(const t of [0,.14,.48])call(t?590:470,300,t===.48?.25:.114,.046,t);
  }else if(id===7){
   for(const t of [0,.32]){
    call(335,148,.26,.056,t);voice('sawtooth',644,310,.21,.014,t+.02);
   }
  }else if(id===8){
   for(const t of [0,.14,.28])voice('noise',2900,960,.091,.034,t);
   voice('noise',290,155,.145,.053,.52);
  }else if(id===9){
   call(330,222,.71,.047);
   for(let j=0;j<5;j++)voice('sine',590-j*20,480-j*16,.16,.021,j*.098);
  }else if(id===10){
   for(const t of [0,.34]){
    call(165,94,.195,.059,t);voice('noise',590,255,.17,.091,t);
   }
  }else if(id===11){
   call(133,83,1.42,.083);voice('sine',363,232,1.16,.021,.07);
  }else if(id===12){
   voice('triangle',312*k,685*k,.37,.08);
   voice('sine',622*k,1310*k,.35,.024);
   for(let j=0;j<6;j++){
    const f=(640-j*49)*k,t=.21+j*.115;
    voice('triangle',f,f*.79,.225,.065-j*.006,t);
    voice('sine',f*2,f*1.57,.18,.022,t);
   }
   voice('noise',720,230,.31,.046,.86);
  }else if(id===0){
   call(359,135,.205,.069);voice('noise',1030,235,.15,.092);
   if(Math.random()<.48)call(303,119,.18,.045,.32);
  }else{
   const call=1350+Math.random()*420;
   voice('sine',call,call*1.52,.12,.011);
   voice('sine',call*1.45,call*1.1,.16,.009,.16);
  }
 }
 function cue(id,amount=1){
  if(!active)return;
  if(typeof id==='number'){animal(id);bird=9;}
  if(id==='brush')voice('noise',1800,430,.23,.052);
  if(id==='geese'&&!recorded(id,amount)){
   // Nasal, rough call when a device cannot decode the field recording.
   const hz=277+Math.random()*35;
   for(const [n,v] of [[1,.061],[2,.082],[3,.041],[4,.019]]){
    voice('sine',hz*n,hz*1.29*n,.13,v*amount);
    voice('sine',hz*1.29*n,hz*.81*n,.36,v*amount,.067);
   }
   voice('noise',1020,580,.28,.027*amount,.045);
  }
  if(id==='salmon'){
   voice('noise',720,3500,.38,.126*amount);
   voice('noise',2400,680,.35,.069*amount,.17);
   voice('sine',290,656,.14,.032*amount,.086);
  }
  if(id==='water')splash();
  if(id==='crop'){voice('noise',530,168,.22,.14);voice('sine',215,124,.12,.06);}
  if(id==='harvest'){voice('sine',376,814,.16,.07);voice('sine',743,998,.14,.04,.11);}
  if(id==='sale'){voice('sine',1240,1290,.25,.048);voice('sine',1780,1740,.32,.034,.065);}
  if(id==='pet')animal(0);
 }
 world.onSound?.(cue);
 let dogTimer=5,fireTimer=0;
 // Keep the short attack envelope for actions only. Each ambient source
 // runs continuously while audible and fades out before stopping.
 function ambience(cutoff){
  let layer;
  return level=>{
   if(!layer){
    if(!level||!bus||ctx.state!=='running')return;
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
    src.buffer=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);
    const data=src.buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    src.loop=true;
    filter.type='lowpass';filter.frequency.value=cutoff;filter.Q.value=-3;
    amp.gain.value=0;
    src.connect(filter);filter.connect(amp);amp.connect(bus);
    src.start();
    layer={src,amp,level:0};
   }
   if(level===layer.level)return;
   layer.level=level;
   layer.amp.gain.setTargetAtTime(level,ctx.currentTime,level ? .32 : .12);
   if(!level){
    layer.src.stop(ctx.currentTime+1);
    layer=null;
   }
  };
 }
 const rain=ambience(2200),river=ambience(870);
 function quiet(){rain(0);river(0);}
 let stride=0;
 function footstep(onBridge){
  if(!volume.steps)return;
  const weight=volume.steps/100*(stride++%2 ? .87 : 1)*(.94+Math.random()*.12);
  if(onBridge){
   voice('noise',480,225,.12,.019*weight);
   voice('sine',178,133,.087,.006*weight);
  }else{
   // One soft scuff, with no low kick drum underneath.
   voice('noise',790+Math.random()*220,335,.155,.014*weight);
  }
 }
 function wildlife(id){
  if(weather.raining)return;
  if(weather.nightfall||world.sheltered){
   // Sparse, short cricket calls in the grass.
   const hz=3150+Math.random()*380;
   for(let i=0;i<3;i++)voice('sine',hz,hz*.985,.055,.0027,i*.084);
  }else if(id===14||id===15){
   voice('sine',820,510,.29,.012);
   voice('sine',710,460,.33,.009,.38);
  }else animal(id);
 }
 function playground(event){
  if(event==='sand')voice('noise',2250,580,.35,.023);
  if(event==='jump')voice('sine',190,405,.21,.014);
  if(event==='rock')voice('triangle',245,185,.18,.006);
  if(event==='swing')voice('noise',800,1400,.4,.012);
 }
 function update(dt){
  blend(dt);
  const {x,z}=world.player.position;
  const gap=Math.hypot(x-oldX,z-oldZ);oldX=x;oldZ=z;
  const event=world.playground.takeSound?.();
  if(!active||!ctx||!volume.effects||document.hidden)return;
  playground(event);
  const indoors=world.homestead?.userData.house?.inside(world.player.position);
  if(indoors&&(fireTimer-=dt)<=0){
   fireTimer=.65+Math.random()*2.6;
   const heat=Math.max(0,1-Math.hypot(x-58.12,z+56.25)/5);
   if(heat>.05)voice('noise',1190,450,.067,.031*heat);
  }
  if((dogTimer-=dt)<=0){
   dogTimer=15+Math.random()*14;
   if(!world.sheltered&&!weather.nightfall&&world.dogs?.locations().some(d=>Math.hypot(x-d.x,z-d.z)<5))animal(0);
  }
  const shore=nearRiverDistance(x,z);
  if(gap<1&&!world.playground.riding)distance+=gap;
  else distance=0;
  if(distance>=1.08){
   distance-=1.08;
   footstep(Math.abs(x-bridgeX)<1.6&&shore<1.45);
  }
  const farm=world.getCurrentFarm()?.id;
  if(farm!==lastFarm){
   lastFarm=farm;
   if(farm>=6&&farm<=12&&!world.sheltered&&!weather.nightfall&&!indoors){
    animal(farm);bird=9;
   }
  }
  if((bird-=dt)<0){
   bird=7+Math.random()*9;
   if(!indoors)wildlife(farm);
  }
  rain((indoors?.003:.013)*weather.rainLevel);
  const bank=Math.max(0,Math.min(1,(6.35-shore)/5));
  river(.022*bank*bank*(3-2*bank));
  const phase=world.playground.soundPhase;
  if(phase!==previous){
   previous=phase;
   if(phase==='waiting')voice('noise',480,2800,.32,.104);
   if(phase==='bite')voice('sine',420,820,.19,.08);
   if(phase==='pull'||phase==='release'){
    voice('noise',920,1860,.66,.027);
    for(let i=0;i<13;i++){
     voice('noise',2700,1240,.038,.052,i*.063);
     voice('triangle',719,407,.025,.015,i*.063);
    }
   }
   if(phase==='splash')splash();
  }
 }
 // Store only the user-selected local file. Never upload a farmer's music.
 const key='music/'+storage.slot;
 let revision=0;
 function select(file){
  // A saved farm song must never replace the title music on startup.
  song.pause();if(trackURL)URL.revokeObjectURL(trackURL);
  song.removeAttribute('src');trackURL='';
  if(file){trackURL=URL.createObjectURL(file);song.src=trackURL;}else song.src=theme;
  status(file?'Your track is ready.':'Woodland Wonder / Morning on the Farm / Evening on the Porch / Antlered Presence · Choose a different song below.');
  playback();
 }
 async function track(file){
  const request=++revision;
  if(file!==undefined)select(file);
  try{
   if(storage.temporary)throw Error();
   const db=await new Promise((resolve,reject)=>{
    const r=indexedDB.open('gorilla-garden-music',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('songs');
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
   });
   const tx=db.transaction('songs',file===undefined?'readonly':'readwrite');
   const songs=tx.objectStore('songs');
   const req=file===undefined?songs.get(key):file?songs.put(file,key):songs.delete(key);
   await new Promise((ok,bad)=>{tx.oncomplete=ok;tx.onabort=bad;});db.close();
   if(request===revision&&file===undefined&&req.result)select(req.result);
  }catch{
   if(request===revision&&file!==undefined)status(file?'Music available this session only.':'Song removed for this session.');
  }
 }
 // Music continues across the menu/game boundary. Retry after user activation.
 playback();
 if(!storage.temporary)track();
 let lastHover=-Infinity;
 function menuCue(e){
  const button=e.target.closest?.('#garden-menu button:enabled');
  if(!button||button.contains(e.relatedTarget)||e.pointerType==='touch'&&e.type==='pointerover')return;
  if(e.type==='click'){
   unlock();
   const click=()=>{
    voice('noise',1230,410,.063,.039);
    voice('sine',492,289,.109,.043);
   };
   if(ctx?.state==='suspended')ctx.resume().then(click).catch(()=>{});else click();
  }else if(performance.now()-lastHover>90){
   lastHover=performance.now();
   voice('sine',678,560,.071,.022);
  }
 }
 for(const event of ['pointerover','focusin','click'])document.addEventListener(event,menuCue,true);

 song.onerror=()=>status('This file could not play. Choose another song.');
 function settings(compact=false){
  const sliders=[['music','Background music'],['effects','Sound effects'],['steps','Footsteps']].map(([k,title])=>
   '<label class="garden-setting-row">'+title+'<input type="range" min="0" max="100" data-mix="'+k+'" value="'+volume[k]+'">'+(compact?'<output>'+volume[k]+'%</output>':'')+'</label>').join('');
  if(compact)return sliders;
  return sliders+
   '<details><summary>Listen to animal calls</summary><div class="call-sampler">'+
   recordings.map(({id,key})=>'<button type="button" class="garden-menu-button secondary" data-call="'+id+'" '+(calls.has(String(id))?'':'disabled')+'>'+key[0].toUpperCase()+key.slice(1)+'</button>').join('')+'</div></details>'+
   '<small id="animal-status" role="status">'+soundStatus()+'</small>'+
   '<button type="button" class="garden-menu-button secondary" id="test-grunt">Hear Bramble’s grunt</button><div class="garden-setting-row"><div><small id="track-status">'+(trackURL?'Your track is ready.':'Woodland Wonder / Morning on the Farm / Evening on the Porch / Antlered Presence · Your own song stays on this device.')+'</small><input type="file" id="local-track" accept="audio/*"><button type="button" id="clear-track">Restore farm theme</button></div></div>'+credits();
 }
 document.addEventListener('input',e=>{
  const k=e.target.dataset?.mix;if(!k)return;
  volume[k]=Number(e.target.value);
  const output=e.target.nextElementSibling;
  if(output?.tagName==='OUTPUT')output.value=volume[k]+'%';
  try{storage.setItem('gg-'+k,String(volume[k]));}catch{}
  if(!volume.effects)quiet();
  if(bus)bus.gain.value=volume.effects/100;
  if(k==='effects')voice('sine',560,780,.12,.06);
  if(k==='steps')footstep(false);
  if(k==='music')playback();
 });
 document.addEventListener('change',e=>{
  if(e.target.id==='local-track'&&e.target.files?.length)track(e.target.files[0]);
 });
 document.addEventListener('click',e=>{
  if(e.target.dataset?.call){
   const clip=recordings.find(r=>String(r.id)===e.target.dataset.call);
   if(clip){
    unlock();
    const hear=()=>recorded(clip.id,1,true);
    if(ctx?.state==='suspended')ctx.resume().then(hear).catch(()=>{});else hear();
   }
  }
  if(e.target.id==='test-grunt'){
   unlock();
   if(ctx?.state==='suspended')ctx.resume().then(()=>grunt(true)).catch(()=>{});
   else grunt(true);
  }
  if(e.target.id==='clear-track')track(null);
  if(e.target.closest('[data-book^=pet],[data-book^=feed]'))cue('pet');
  if(e.target.closest('.garden-market [data-item]'))cue('sale');
 });
 document.addEventListener('visibilitychange',()=>{playback();if(document.hidden)ctx?.suspend().catch(()=>{});else {unlock();if(!active&&weights[MENU]<1)menuFade();}});
 return {grunt,settings,update,blend,cue,get enabled(){return !!volume.effects;},play(on){active=on;if(menuFrame)cancelAnimationFrame(menuFrame);if(on){unlock();blend(.001);}else {quiet();playback();menuFade();}}};
}
