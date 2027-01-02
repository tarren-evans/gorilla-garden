import assert from 'node:assert/strict';
import {soundscape} from '../src/gameplay/soundscape.js';

const sources=[],tones=[],events={};
const param=()=>({
 setTargetAtTime(value){this.target=value;},
 setValueAtTime(value){this.startValue=value;},exponentialRampToValueAtTime(){}
});
const node=()=>({
 connect(next){this.next=next;},frequency:param(),Q:param(),gain:param(),
 start(){},stop(time){this.stopTime=time;}
});
globalThis.Audio=class{pause(){}};
globalThis.document={addEventListener(name,f){events[name]=f;}};
globalThis.window={
 addEventListener(){},
 AudioContext:class{
  state='running';currentTime=0;sampleRate=8000;
  createGain=node;createBiquadFilter=node;createOscillator(){const osc=node();tones.push(osc);return osc;}
  createBuffer(_,size){return {getChannelData:()=>new Float32Array(size)};}
  createBufferSource(){const src=node();sources.push(src);return src;}
 }
};
const position={x:6,z:0},weather={rainLevel:0};
const sound=soundscape({temporary:true,getItem:()=>null},{
 player:{position},playground:{},getCurrentFarm:()=>({id:1})
},weather);
function advance(seconds){for(let i=0;i<seconds*20;i++)sound.update(.05);}
sound.play(true);
advance(15);
assert.equal(sources.length,0,'No ambient noise on dry land');
weather.rainLevel=.25;
advance(2);
const rain=sources[0],gain=rain.next.next.gain;
assert.ok(rain.loop);
const soft=gain.target;
weather.rainLevel=1;
advance(25);
assert.equal(sources.length,1);
assert.equal(gain.target,4*soft);
position.z=-19;
advance(10);
assert.equal(sources.length,2);
const river=sources[1];
assert.ok(river.loop);
weather.rainLevel=0;
advance(1);
assert.equal(gain.target,0);
assert.ok(rain.stopTime>0);
assert.equal(river.stopTime,undefined);
position.z=0;
advance(2);
assert.ok(river.stopTime>0);
sound.cue('water');
assert.equal(sources.length,3,'Action splash still plays');
weather.rainLevel=1;
advance(1);
events.input({target:{dataset:{mix:'effects'},value:'0'}});
assert.ok(sources[3].stopTime>0);
advance(10);
assert.equal(sources.length,4);
weather.rainLevel=0;
events.input({target:{dataset:{mix:'effects'},value:'55'}});
const walk=()=>{for(let i=0;i<4;i++){position.x+=.28;sound.update(.05);}};
// Random bird calls can overlap a step. Count only the wooden board's attack.
const boardSounds=()=>tones.filter(osc=>osc.frequency.startValue===178).length;
const count=boardSounds();
walk();
assert.equal(sources.length,5);
assert.equal(boardSounds(),count,'No kick under grass steps');
position.x=5.4;position.z=-19;sound.update(.05);
walk();
assert.equal(boardSounds(),count+1,'Soft board sound at the bridge');
events.input({target:{dataset:{mix:'steps'},value:'0'}});
const total=sources.length;
walk();
assert.equal(sources.length,total,'Footsteps mute separately');
sound.cue('water');
assert.equal(sources.length,total+1,'Other effects remain audible');
console.log('PASS dry land, rain, river, splash, grass, boards and independent mute');
const before=sources.length;
sound.grunt();
assert.ok(sources.length>before,'Missing WAV uses farm grunt');
const after=sources.length;
sound.grunt();
assert.equal(sources.length,after,'No stacked grunts');
events.input({target:{dataset:{mix:'effects'},value:'0'}});
sound.grunt();
assert.equal(sources.length,after);
console.log('PASS Jefe grunt fallback and cooldown');
