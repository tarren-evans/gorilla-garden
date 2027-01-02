import assert from 'node:assert/strict';
import {soundscape} from '../src/gameplay/soundscape.js';

const tracks = new Map();
globalThis.Audio = class {
    constructor(src) {
        Object.assign(this,{src,paused:true,readyState:4,currentTime:0,duration:180});
        tracks.set(src.slice(2,-4),this);
    }
    play(){ this.paused=false; return Promise.resolve(); }
    pause(){ this.paused=true; }
};
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(),{querySelector:()=>null});
const weather={clock:0,nightfall:false}, jefe={transformed:false};
const mix=soundscape({temporary:true,getItem:()=>null},{jefe},weather);
const track=name=>tracks.get(name);
const only=name=>{
    for(const [key,t] of tracks){
        assert.equal(t.paused,key!==name,key);
        assert.equal(t.volume,key === name ? 0.1 : 0,key);
        assert(t.loop);
    }
};
const fade=()=>{
    for(let i=0;i<45;i++){
        mix.blend(.1);
        const power=[...tracks.values()].reduce((total,t)=>total+t.volume**2,0);
        assert(Math.abs(power-.01)<1e-7);
    }
};
only('woodland-wonder');
track('morning').readyState=1;
mix.play(true);
mix.blend(.3);
assert.equal(track('woodland-wonder').volume,.1);
track('morning').readyState=4;
mix.blend(2);
assert(track('morning').volume>0 && track('woodland-wonder').volume>0);
fade();only('morning');
weather.clock=170;fade();only('evening-on-the-porch');
weather.nightfall=true;jefe.transformed=true;fade();only('antlered-presence');
mix.play(false);fade();only('woodland-wonder');
mix.play(true);fade();only('antlered-presence');
weather.clock=0;weather.nightfall=false;jefe.transformed=false;fade();only('morning');
console.log('PASS menu, delayed playback, farm, dusk, Bramble, Home, resume and dawn');
