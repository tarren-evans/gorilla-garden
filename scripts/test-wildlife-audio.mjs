import assert from 'node:assert/strict';
import {recordings} from '../src/data/wildlife.js';
import {soundscape} from '../src/gameplay/soundscape.js';
const index=Object.fromEntries(recordings.map(r=>[r.id,r.key+'.wav']));
const played=[],events={};
let farm=1,engine;
globalThis.Audio=class{pause(){}};
globalThis.document={addEventListener(name,fn){events[name]=fn;}};
globalThis.location={hostname:'127.0.0.1'};
globalThis.fetch=async url=>({
 ok:url.startsWith('./wildlife/'),
 json:async()=>index,arrayBuffer:async()=>url.split('/').pop()
});
const gain=()=>({connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){}}});
globalThis.window={addEventListener(){},AudioContext:class{
 constructor(){engine=this;}
 state='running';sampleRate=8000;currentTime=0;
 createGain=gain;
 createBuffer(){return {getChannelData:()=>new Float32Array(8000)};}
 async decodeAudioData(name){return {name,numberOfChannels:1,duration:1,getChannelData:()=>[.9]};}
 createBufferSource(){return {connect(){},playbackRate:{},start(){played.push([this.buffer.name,this.playbackRate.value]);}};}
}};
let route;
const world={player:{position:{x:0,z:0}},getCurrentFarm:()=>({id:farm}),playground:{},onSound(fn){route=fn;}};
const sound=soundscape({temporary:true,getItem:()=>null},world,{rainLevel:0});
sound.play(true);await new Promise(ok=>setImmediate(ok));
assert.match(sound.settings(),/9 \/ 9/);
for(farm=6;farm<=12;farm++){
 sound.update(.05);assert.equal(played.at(-1)[0],index[farm]);
 engine.currentTime+=4;
 sound.cue(farm);assert.equal(played.at(-1)[0],index[farm]);
}
sound.cue('pet');route('geese',.8);sound.grunt();
assert.deepEqual(played.slice(-3).map(a=>a[0]),['dog.wav','geese.wav','pig.wav']);
assert.ok(played.at(-1)[1]<.75);
assert.equal(played.length,17);
engine.currentTime+=5;
events.input({target:{dataset:{mix:'effects'},value:'0'}});
sound.cue(7);sound.grunt();assert.equal(played.length,17);
console.log('PASS simulated nine recordings, animal farm arrivals, care, dog, flyover, night grunt and mute');
