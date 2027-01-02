import assert from 'node:assert/strict';
import {Scene,PerspectiveCamera,OrthographicCamera} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {lane} from '../src/world/homestead-layout.js';
import {createPlayerController} from '../src/player/controller.js';
import {createPlayerAnimation} from '../src/player/animation.js';
import {createKeyboardInput} from '../src/input/keyboard.js';
import {combineMovementInputs,createTouchInput} from '../src/input/touch.js';

const keys=new EventTarget(),doc=new EventTarget();
const keyboard=createKeyboardInput(keys,doc);
const key=(code,type='keydown')=>keys.dispatchEvent(Object.assign(new Event(type),{code}));
const idle={x:0,y:0};
for(const shift of ['ShiftLeft','ShiftRight']){
 key(shift);
 assert.deepEqual(keyboard.getDirection(),idle);
 key('ArrowUp');key('KeyD');
 const direction=combineMovementInputs(keyboard.getDirection(),idle);
 assert.ok(direction.sprint&&Math.abs(Math.hypot(direction.x,direction.y)-1)<1e-6);
 key(shift,'keyup');
 assert.ok(!keyboard.getDirection().sprint);
 key(shift);keys.dispatchEvent(new Event('blur'));
 assert.deepEqual(keyboard.getDirection(),idle);
}
keyboard.dispose();

class Pad extends EventTarget {
 style={};
 classList={add(){},remove(){},toggle(){}};
 setAttribute(){}
 appendChild(child){this.child=child;}
 getBoundingClientRect(){return {left:0,top:0,width:100,height:100};}
 setPointerCapture(){}
 hasPointerCapture(){return false;}
}
globalThis.document={createElement:()=>new Pad()};
const root=new Pad(),touch=createTouchInput(root);
const drag=(x,type='pointermove')=>root.child.dispatchEvent(Object.assign(new Event(type),{
 pointerId:1,pointerType:'touch',clientX:50+x,clientY:50
}));
drag(33,'pointerdown');
assert.deepEqual(touch.getDirection(),{x:1,y:-0});
drag(51);assert.ok(combineMovementInputs(idle,touch.getDirection()).sprint);
drag(44);assert.ok(touch.getDirection().sprint);
drag(38);assert.ok(!touch.getDirection().sprint);
drag(55);drag(55,'pointercancel');assert.deepEqual(touch.getDirection(),idle);
delete globalThis.document;

const scene=new Scene(),world=createWorldRuntime(scene);
const {player,avatar,navigation:nav}=world,p=player.position;
const anim=createPlayerAnimation(player,avatar);
const camera=new PerspectiveCamera();
for(const cam of [camera,new OrthographicCamera()]){
 const free=createPlayerController(player,{minX:-100,maxX:100,minZ:-100,maxZ:100});
 p.set(0,.1,0);anim.reset();
 for(const sprint of [false,true,false]){
  for(let i=0;i<60;i++){
   free.update(1/60,{x:1,y:1,sprint},cam);
   anim.update(1/60);
  }
  assert.ok(Math.abs(free.getSpeed()-(sprint?6.3:3.5))<.001);
  assert.equal(avatar.getObjectByName('Walk Rig').rotation.x>.05,sprint);
 }
 free.stop();anim.reset();assert.equal(free.getSpeed(),0);
}
const run=createPlayerController(player,world.movementBounds,undefined,nav);
p.set(9,.1,0);
for(let i=0;i<50;i++)run.update(.05,{x:1,y:0,sprint:true},camera);
assert.ok(p.x<15,'locked gate');
world.commitExpansion(world.prepareExpansion(2),false);
for(let i=0;i<42;i++)run.update(.05,{x:1,y:0,sprint:true},camera);
assert.ok(p.x>19,'open gate');
for(const fps of [20,60]){
 run.stop();p.set(6,.1,-9);
 world.dogs.restore('Rue');
 const dog=scene.getObjectByName('Rue'),dt=1/fps;
 const goals=[{x:6,z:-22},...lane.filter((_,i)=>i%8===0),{x:60,z:-44}];
 for(const q of goals){
  let frames=0;
  while(Math.hypot(q.x-p.x,q.z-p.z)>.45){
   assert.ok(frames++<fps*4,'route stuck at '+JSON.stringify(q));
   const before=dog.position.clone();
   const dist=Math.hypot(q.x-p.x,q.z-p.z);
   run.update(dt,{x:(q.x-p.x)/dist,y:(p.z-q.z)/dist,sprint:true},camera);
   world.update(dt);
   assert.ok(!nav.isBlocked(p.x,p.z)&&!nav.isBlocked(dog.position.x,dog.position.z));
   assert.ok(before.distanceTo(dog.position)<8*dt,'dog teleported');
   assert.ok(p.distanceTo(dog.position)<3.5,'dog fell behind');
  }
 }
 const at=p.clone();
 for(let i=0;i<fps;i++)run.update(dt,idle,camera);
 assert.ok(p.distanceTo(at)<.6 && run.getSpeed()===0);
}
console.log('PASS sprint speed, controls, both cameras, gates, hill, braking and companion at 20/60 fps');
