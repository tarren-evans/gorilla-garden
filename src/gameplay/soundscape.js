import {credits} from '../data/wildlife.js';
import {nearRiverDistance} from '../world/countryside-water-layout.js';
import {bridgeX} from '../world/homestead-layout.js';

// One shared Web Audio context. Short, filtered noise bursts keep effects small.
export function soundscape(storage,world,weather){
 const read=(k,fallback)=>{try{const v=Number(storage.getItem('gg-'+k)??fallback);return v>=0&&v<=100?v:fallback;}catch{return fallback;}};
 const volume={music:read('music',26),effects:read('effects',55),steps:read('steps',65)};
 let ctx,bus,noise,active=false,oldX,oldZ,distance=0,bird=2,previous='',trackURL='';
 const theme="./evening-on-the-porch.mp3";
 const song=new Audio(theme);song.loop=true; song.volume=volume.music/100;
 const status=s=>{const el=document.querySelector('#track-status');if(el)el.textContent=s;};
 function playback(){
  if(!document.hidden&&volume.music&&song.src){if(song.paused)song.play().catch(()=>{});}
  else song.pause();
 }
 const calls=new Map(),until=new Map();
 async function loadCalls(){
  if(!ctx.decodeAudioData)return;
  try{
   const response=await fetch('./wildlife/index.json');
   if(!response.ok)return;
   const index=await response.json();
   for(const [id,name] of Object.entries(index)){
    if(!/^[a-z]+\.(ogg|wav)$/.test(name))continue;
    try{
     const buffer=await ctx.decodeAudioData(await (await fetch('./wildlife/'+name)).arrayBuffer());
     let peak=.01;
     for(let i=0;i<buffer.numberOfChannels;i++){
      const data=buffer.getChannelData(i);
      for(let j=0;j<data.length;j++)peak=Math.max(peak,Math.abs(data[j]));
     }
     calls.set(id,{buffer,peak});
    }catch{/* Keep the local effect on devices without this codec. */}
   }
  }catch{/* Offline development builds can run without samples. */}
 }
 function recorded(id,amount=1){
  const call=calls.get(String(id));
  if(!call)return false;
  const now=ctx.currentTime;
  if(!active||document.hidden||ctx.state!=='running'||!volume.effects||now<(until.get(id)??0))return true;
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=call.buffer;
  const pitch={Rue:1.35,Ziggy:1.14,Fiona:1.03,Kona:1.18,Oakland:.89};
  const rate=(id===0?pitch[world.dogs.nearest()??world.dogs.walking]??1:1)*(.965+Math.random()*.07);
  src.playbackRate.value=rate;
  const length=id===8?Math.min(2,call.buffer.duration):call.buffer.duration;
  const duration=length/rate;
  const level=(id==='geese'?.18:id===8?.082:.195)*amount/call.peak;
  gain.gain.setValueAtTime(0,now);
  gain.gain.linearRampToValueAtTime(level,now+.008);
  gain.gain.setValueAtTime(level,now+Math.max(.01,duration-.09));
  gain.gain.linearRampToValueAtTime(0,now+duration);
  src.connect(gain);gain.connect(bus);src.start(0,0,length);
  until.set(id,now+duration+.25);
  return true;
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
   if(song.paused)playback();
  }catch{}
 }
 for(const event of ['pointerdown','keydown','touchend'])window.addEventListener(event,unlock,{passive:true});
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
   call(438,650,.29,.039);
   for(let j=0;j<6;j++)call(587-j*48,448-j*39,.16,.031,.19+j*.104);
   voice('noise',980,248,.36,.066,.82);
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
   const hz=205+Math.random()*48;
   voice('sawtooth',hz,hz*.7,.33,.021*amount);
   voice('triangle',hz*2.06,hz*1.42,.29,.036*amount);
   voice('noise',1280,740,.26,.049*amount);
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
  if(weather.nightfall){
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
   if(!weather.nightfall&&world.dogs?.locations().some(d=>Math.hypot(x-d.x,z-d.z)<5))animal(0);
  }
  const shore=nearRiverDistance(x,z);
  if(gap<1&&!world.playground.riding)distance+=gap;
  else distance=0;
  if(distance>=1.08){
   distance-=1.08;
   footstep(Math.abs(x-bridgeX)<1.6&&shore<1.45);
  }
  if((bird-=dt)<0){
   bird=7+Math.random()*9;
   if(!indoors)wildlife(world.getCurrentFarm()?.id);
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
  song.pause();if(trackURL)URL.revokeObjectURL(trackURL);
  song.removeAttribute('src');trackURL='';
  if(file){trackURL=URL.createObjectURL(file);song.src=trackURL;}else song.src=theme;
  status(file?'Your track is ready.':'Evening on the Porch · Choose a different song below.');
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
 function settings(){
  return [['music','Background music'],['effects','Sound effects'],['steps','Footsteps']].map(([k,title])=>
   '<label class="garden-setting-row">'+title+'<input type="range" min="0" max="100" data-mix="'+k+'" value="'+volume[k]+'"></label>').join('')+
   '<div class="garden-setting-row"><div><small id="track-status">'+(trackURL?'Your track is ready.':'Evening on the Porch · Your own song stays on this device.')+'</small><input type="file" id="local-track" accept="audio/*"><button type="button" id="clear-track">Restore farm theme</button></div></div>'+credits();
 }
 document.addEventListener('input',e=>{
  const k=e.target.dataset?.mix;if(!k)return;
  volume[k]=Number(e.target.value);
  try{storage.setItem('gg-'+k,String(volume[k]));}catch{}
  if(!volume.effects)quiet();
  if(bus)bus.gain.value=volume.effects/100;
  song.volume=volume.music/100;
  if(k==='effects')voice('sine',560,780,.12,.06);
  if(k==='steps')footstep(false);
  if(k==='music')playback();
 });
 document.addEventListener('change',e=>{
  if(e.target.id==='local-track'&&e.target.files?.length)track(e.target.files[0]);
 });
 document.addEventListener('click',e=>{
  if(e.target.id==='clear-track')track(null);
  if(e.target.closest('[data-book^=pet],[data-book^=feed]'))cue('pet');
  if(e.target.closest('.garden-market [data-item]'))cue('sale');
 });
 document.addEventListener('visibilitychange',()=>{playback();if(document.hidden)ctx?.suspend().catch(()=>{});else unlock();});
 return {settings,update,cue,get enabled(){return !!volume.effects;},play(on){active=on;if(on)unlock();else quiet();playback();}};
}
