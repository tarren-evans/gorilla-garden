import assert from 'node:assert/strict';
import {Scene,DirectionalLight,HemisphereLight} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {createCountrysideSky} from '../src/world/countryside-sky.js';
import {createWeather} from '../src/world/seasons.js';
import {homeActions} from '../src/world/home-actions.js';
const scene=new Scene(), world=createWorldRuntime(scene);
import {createPlayerAnimation} from '../src/player/animation.js';
createPlayerAnimation(world.player,world.avatar);
const sky=createCountrysideSky(scene),actions=homeActions(world.homestead,world.avatar);
world.player.position.set(56.5,4.96,-54);
for(const time of [40,190,270,340]){
 const notes={day:1,time};
 const weather=createWeather(scene,sky,new DirectionalLight(),new HemisphereLight(),world.player,notes);
 weather.update(0,true);
 const initial=scene.background.clone();
 notes.day++;notes.time=0;
 let resets=0,greetings=0,removed=false;
 const shade={style:{},remove(){removed=true;}};
 actions.start('bed',{shade,reset(){
  assert.equal(+shade.style.opacity,1);
  resets++;weather.reset();
 },greet(){greetings++;}});
 for(let i=0;i<23;i++)actions.update(.1);
 assert.equal(weather.clock,time);
 assert(scene.background.equals(initial));
 assert.equal(greetings,0);
 for(let i=0;i<16;i++)actions.update(.1);
 assert.equal(weather.clock,0);
 assert.equal(notes.day,2);
 assert.equal(resets,1);assert.equal(greetings,1);
 assert(!actions.active&&removed);
}
let count=0;
actions.start('bed',{shade:{style:{},remove(){}},reset(){count++;}});
actions.finish();actions.finish();
assert.equal(count,1);
console.log('PASS morning, dusk, night and dawn until blackout, single wake and early exit');
