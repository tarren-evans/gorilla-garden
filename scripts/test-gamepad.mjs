import assert from 'node:assert/strict';
import {stick,samplePad} from '../src/input/gamepad.js';
assert.deepEqual(stick(.07,-.13),{x:0,y:0});
for(const pressed of [[0,7],[1,5],[0,10]]){
 const pad={axes:[1,-1,.9,-.6],buttons:Array.from({length:16},(_,i)=>({pressed:pressed.includes(i)}))};
 const s=samplePad(pad,pressed[0]===1);
 assert(s.move.sprint&&s.move.y>0&&s.move.x>0);
 assert(s.confirm&&!s.back);
 assert(s.right.x>0&&s.right.y<0);
 assert(Math.hypot(s.move.x,s.move.y)<=1.00001);
}
for(const [index,key] of [[1,'back'],[2,'bag'],[3,'map'],[4,'camera'],[6,'mix'],[8,'map'],[9,'home'],[11,'center']]){
 const buttons=[];buttons[index]={value:1};assert(samplePad({axes:[],buttons})[key]);
}
console.log('PASS standard controller buttons, swap, deadzone, look and sprint');
