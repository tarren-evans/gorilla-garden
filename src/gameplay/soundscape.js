// One shared Web Audio context. Short, filtered noise bursts keep effects small.
export function soundscape(storage,world,weather){
 const read=(k,fallback)=>{try{const v=Number(storage.getItem('gg-'+k)??fallback);return v>=0&&v<=100?v:fallback;}catch{return fallback;}};
 const volume={music:read('music',26),effects:read('effects',55)};
 let ctx,bus,noise,active=false,oldX,oldZ,distance=0,bird=2,air=0,previous='',trackURL='';
 const song=new Audio();song.loop=true; song.volume=volume.music/100;
 const status=s=>{const el=document.querySelector('#track-status');if(el)el.textContent=s;};
 function playback(){
  if(active&&!document.hidden&&volume.music&&song.src)song.play().catch(()=>{});
  else song.pause();
 }
 function unlock(){
  try{
   if(!ctx){
    const AudioEngine=window.AudioContext||window.webkitAudioContext;
    if(!AudioEngine)return;
    ctx=new AudioEngine();bus=ctx.createGain();bus.gain.value=volume.effects/100;bus.connect(ctx.destination);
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
  tone.connect(amp);amp.connect(bus);src.start(t);src.stop(t+duration+.01);
 }
 function splash(){
  voice('noise',500,3800,.57,.18);
  for(let i=0;i<4;i++)voice('sine',280+i*87,650+i*132,.095,.042,.042*i);
 }
 function animal(id){
  if(id===6||id===7){
   for(let i=0;i<2;i++)voice('triangle',id===6?640:360,id===6?310:180,.15,.065,i*.185);
  }else if(id===11){
   voice('triangle',112,78,.92,.08);voice('sine',228,156,.95,.042);
  }else if(id===12){
   voice('triangle',460,260,.46,.056);voice('noise',860,250,.4,.08,.3);
  }else if(id===9||id===10){
   for(let i=0;i<3;i++)voice('triangle',id===9?340:143,id===9?240:105,.19,.055,i*.12);
  }else if(id===0){
   voice('triangle',370,133,.19,.075);voice('noise',800,170,.18,.065);
  }else{
   voice('sine',1600,2810,.12,.029);voice('sine',2550,1760,.16,.023,.15);
  }
 }
 function cue(id){
  if(id==='water')splash();
  if(id==='crop'){voice('noise',530,168,.22,.14);voice('sine',215,124,.12,.06);}
  if(id==='harvest'){voice('sine',376,814,.16,.07);voice('sine',743,998,.14,.04,.11);}
  if(id==='sale'){voice('sine',1240,1290,.25,.048);voice('sine',1780,1740,.32,.034,.065);}
  if(id==='pet')animal(0);
 }
 function update(dt){
  const {x,z}=world.player.position;
  const gap=Math.hypot(x-oldX,z-oldZ);oldX=x;oldZ=z;
  if(!active||!ctx||!volume.effects)return;
  if(gap<1&&!world.playground.riding)distance+=gap;
  if(distance>.91){distance=0;voice('noise',370,155,.13,.081);voice('sine',99,58,.093,.035);}
  if((bird-=dt)<0){
   bird=7+Math.random()*9;
   animal(world.getCurrentFarm()?.id);
  }
  if((air-=dt)<0){
   air=.49;
   if(weather.raining)voice('noise',2800,2600,.99,.041);
   if(Math.abs(z+19)<8)voice('noise',760,560,.94,.05);
   else voice('noise',370,505,.96,.016);
  }
  const phase=world.playground.soundPhase;
  if(phase!==previous){
   previous=phase;
   if(phase==='waiting')voice('noise',480,2800,.32,.104);
   if(phase==='bite')voice('sine',420,820,.19,.08);
   if(phase==='release')for(let i=0;i<8;i++)voice('triangle',740,270,.045,.026,i*.076);
   if(phase==='splash')splash();
  }
 }
 // Store only the user-selected local file. Never upload a farmer's music.
 const key='music/'+storage.slot;
 let revision=0;
 function select(file){
  song.pause();if(trackURL)URL.revokeObjectURL(trackURL);
  song.removeAttribute('src');trackURL='';
  if(file){trackURL=URL.createObjectURL(file);song.src=trackURL;}
  status(file?'Your track is ready.':'Choose a song on this device.');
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
 if(!storage.temporary)track();
 song.onerror=()=>status('This file could not play. Choose another song.');
 function settings(){
  return [['music','Background music'],['effects','Sound effects']].map(([k,title])=>
   '<label class="garden-setting-row">'+title+'<input type="range" min="0" max="100" data-mix="'+k+'" value="'+volume[k]+'"></label>').join('')+
   '<div class="garden-setting-row"><div><small id="track-status">'+(trackURL?'Your track is ready.':'Pick music for this garden. It stays on this device.')+'</small><input type="file" id="local-track" accept="audio/*"><button type="button" id="clear-track">Remove song</button></div></div>';
 }
 document.addEventListener('input',e=>{
  const k=e.target.dataset?.mix;if(!k)return;
  volume[k]=Number(e.target.value);
  try{storage.setItem('gg-'+k,String(volume[k]));}catch{}
  if(bus)bus.gain.value=volume.effects/100;
  song.volume=volume.music/100;
  if(k==='effects')voice('sine',560,780,.12,.06);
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
 document.addEventListener('visibilitychange',()=>{playback();if(document.hidden)ctx?.suspend().catch(()=>{});else if(active)unlock();});
 return {settings,update,cue,get enabled(){return !!volume.effects;},play(on){active=on;if(on)unlock();playback();}};
}
