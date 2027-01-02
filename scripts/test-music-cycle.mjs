import assert from 'node:assert/strict';
import {soundscape} from '../src/gameplay/soundscape.js';
const tracks=[],events={};
globalThis.Audio=class {
 constructor(src){this.src=src;this.paused=true;tracks.push(this);}
 pause(){this.paused=true;}
 async play(){this.paused=false;}
};
globalThis.document={addEventListener(name,f){events[name]=f;}};
globalThis.window={addEventListener(){}};
const weather={nightfall:false};
const jefe={transformed:false};
const mix=soundscape({temporary:true,getItem:()=>null,setItem(){}},{jefe,player:{position:{x:1,z:1}},playground:{}},weather);
const [morning,hollow,evening,menu]=tracks;
morning.readyState=1;
assert.equal(menu.paused,false);
assert.equal(menu.volume,.1);
mix.play(true);
const tick=n=>{for(let i=0;i<n;i++)mix.update(.1);};
morning.readyState=1;tick(12);
assert.equal(menu.volume,.1);assert.equal(morning.volume,0);
morning.readyState=4;tick(20);
assert.ok(Math.abs(morning.volume**2+menu.volume**2-.01)<1e-6);
assert.ok(Math.abs(morning.volume-menu.volume)<.001);
tick(24);
assert.ok(menu.paused&&evening.paused&&!morning.paused);
evening.duration=178;evening.currentTime=168;weather.clock=172;tick(45);assert.equal(evening.currentTime,0);
assert.ok(!evening.paused&&morning.paused);
weather.nightfall=true;tick(45);
assert.ok(hollow.paused,'No Bramble when chase is disabled');
jefe.transformed=true;tick(9);assert.ok(hollow.volume>0&&evening.volume>0);
tick(11);assert.ok(!hollow.paused&&evening.paused);
morning.currentTime=156;weather.clock=0;weather.nightfall=false;tick(41);assert.equal(morning.currentTime,0);
assert.ok(!morning.paused&&hollow.paused);
weather.nightfall=true;jefe.transformed=false;tick(45);
assert.ok(!evening.paused&&morning.paused);
events.input({target:{dataset:{mix:'music'},value:0}});
assert.ok(tracks.every(t=>t.paused));
weather.nightfall=false;tick(45);
events.input({target:{dataset:{mix:'music'},value:40}});
assert.equal(morning.volume,.4);
mix.play(false);assert.equal(menu.volume,.4);assert.ok(morning.paused);
console.log('PASS menu, morning, dusk, Bramble appearance, dawn, peaceful night, mute and home');
