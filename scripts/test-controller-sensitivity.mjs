import assert from 'node:assert/strict';
import {createPreferences,PREFERENCES_KEY} from '../src/data/preferences.js';
import {createCameraSystem} from '../src/player/camera.js';
import {createPlayerAnimation} from '../src/player/animation.js';
import {createWorldRuntime} from '../src/world/runtime.js';
import {Scene,OrthographicCamera} from 'three';
const storage={getItem(k){return this[k];},setItem(k,v){this[k]=v;}};
storage[PREFERENCES_KEY]=JSON.stringify({version:1,lookSensitivity:.75});
const prefs=createPreferences(storage);
assert.equal(prefs.getControllerSensitivity(),.75);
assert.equal(prefs.setControllerSensitivity(9),2);
assert.equal(prefs.setControllerSensitivity(0),.5);
prefs.setControllerSensitivity(1.25);
prefs.resetLookSensitivity();
assert.equal(createPreferences(storage).getControllerSensitivity(),1.25);
assert.equal(prefs.getLookSensitivity(),1);
const w=createWorldRuntime(new Scene());
createPlayerAnimation(w.player,w.avatar);
const viewport=Object.assign(new EventTarget(),{getBoundingClientRect:()=>({left:0,width:800}),setPointerCapture(){},hasPointerCapture(){return false;}});
const camera=createCameraSystem({player:w.player,avatar:w.avatar,overhead:new OrthographicCamera(),viewport,button:Object.assign(new EventTarget(),{setAttribute(){}}),onChange(){},getLookSensitivity:prefs.getLookSensitivity,getControllerSensitivity:prefs.getControllerSensitivity});
camera.toggle();
function motion(speed){
 prefs.setControllerSensitivity(speed);
 const a=camera.exportSave();
 camera.turn({x:.5,y:.5},.05);
 const b=camera.exportSave();
 return [a.yaw-b.yaw,a.pitch-b.pitch];
}
const low=motion(.5),high=motion(2);
for(const i of [0,1])assert(Math.abs(low[i]*4-high[i])<1e-8);
for(const [id,type] of ['mouse','touch'].entries()){
 const pointer=(name,x)=>viewport.dispatchEvent(Object.assign(new Event(name),{pointerId:id,pointerType:type,button:0,clientX:x,clientY:100}));
 const start=camera.exportSave();
 pointer('pointerdown',510);pointer('pointermove',610);pointer('pointerup',610);
 assert(Math.abs(start.yaw-camera.exportSave().yaw-.45)<1e-8);
}
console.log('PASS separate camera speeds, old preferences, persistence, bounds, touch and mouse');
