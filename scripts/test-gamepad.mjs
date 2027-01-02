import assert from 'node:assert/strict';
import {stick,samplePad,padLabels,connectPad} from '../src/input/gamepad.js';
assert.deepEqual(stick(.07,-.13),{x:0,y:0});
for(const pressed of [[0,10],[1,10]]){
 const pad={axes:[1,-1,.9,-.6],buttons:Array.from({length:16},(_,i)=>({pressed:pressed.includes(i)}))};
 const s=samplePad(pad,pressed[0]===1);
 assert(s.move.sprint&&s.move.y>0&&s.move.x>0);
 assert(s.confirm&&!s.back);
 assert(s.right.x>0&&s.right.y<0);
 assert(Math.hypot(s.move.x,s.move.y)<=1.00001);
}
for(const [index,key] of [[1,'back'],[2,'bag'],[3,'map'],[4,'camera'],[6,'zoomOut'],[7,'zoomIn'],[8,'home'],[9,'mix'],[5,'center']]){
 const buttons=[];buttons[index]={value:1};const sample=samplePad({axes:[],buttons});
 assert(sample[key]&&!sample.move.sprint);
 assert.equal(Object.values(sample).filter(v=>v===true).length,1);
}
console.log('PASS standard controller buttons, swap, deadzone, look and sprint');

assert.equal(padLabels('DualSense Wireless Controller').use,'✕');
assert.equal(padLabels('054c',true).use,'○');
assert.equal(padLabels('Xbox').use,'A');
assert.equal(padLabels('RG556',true).back,'A');
for (const [i,x,y] of [[12,0,1],[13,0,-1],[14,-1,0],[15,1,0]]){
 const buttons=[];buttons[i]={pressed:true};
 const m=samplePad({axes:[.8,.7],buttons}).move;
 assert(m.x===x && m.y===y);
}

// Run the real polling loop against a simulated controller.
let centers=0;
let tick, time=0, hits=0, connected;
const buttons=Array.from({length:16},()=>({pressed:false}));
const pad={buttons,axes:[0,0,0,0],id:'Xbox',index:0,connected:true};
globalThis.requestAnimationFrame=fn=>{tick=fn;};
globalThis.window=new EventTarget();
globalThis.document=Object.assign(new EventTarget(),{
 hasFocus:()=>true,querySelector:()=>null,getElementById:()=>null,
 body:{dataset:{},style:{setProperty(){}}}
});
Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
let overhead=true,zoom=0,toggles=0;
const input=connectPad({camera:{toggle(){overhead=!overhead;toggles++;}},overhead:{isOverhead:()=>overhead,zoomBy:n=>zoom+=n,recenter:()=>centers++},navigation:{isPlaying:()=>true},locked:()=>false,
 touch:{setControllerPresent:p=>{connected=p;}},farming:{interact:()=>hits++}});
const frame=()=>tick(time+=16);
frame();assert(connected);
pad.axes.splice(0,4,.2,-.2,-.25,.13);
buttons[11].pressed=true;frame();
assert.equal(centers,0);assert.equal(input.direction().x,0);assert.equal(input.direction().y,0);
buttons[11].pressed=false;buttons[5].pressed=true;frame();frame();
assert.equal(centers,1);buttons[5].pressed=false;pad.axes.fill(0);frame();
assert.equal(padLabels('DualSense').center,'R1');
assert.equal(stick(1,0).x,1);assert(stick(.31,0).x>0);
const hold=(index,n)=>{buttons[index].pressed=true;for(let i=0;i<n;i++)frame();buttons[index].pressed=false;frame();};
hold(7,30);assert(zoom>0);assert.equal(hits,0);
hold(6,30);assert(Math.abs(zoom)<1e-6);
buttons[6].pressed=buttons[7].pressed=true;frame();buttons[6].pressed=buttons[7].pressed=false;frame();
assert(Math.abs(zoom)<1e-6);
hold(4,3);assert(!overhead);hold(7,30);assert(Math.abs(zoom)<1e-6);
hold(4,3);assert(overhead);assert.equal(toggles,2);
assert.equal(hits,0);
hold(0,20);assert.equal(hits,1);hold(0,2);assert.equal(hits,2);
pad.id='retrogame_joypad';frame();
hold(1,10);assert.equal(hits,3);
hold(7,10);assert(zoom>0);assert.equal(hits,3);
hold(6,10);assert(Math.abs(zoom)<1e-6);
pad.id='Xbox';frame();
console.log('PASS RG556 A interaction, RT/LT zoom, RB recenter, LB view, first-person isolation');
pad.axes[1]=-1;buttons[10].pressed=true;frame();
buttons[10].pressed=false;frame();assert(input.direction().sprint);
pad.axes[1]=0;frame();pad.axes[1]=-1;frame();assert(!input.direction().sprint);
pad.connected=false;frame();assert(!connected);assert.equal(input.direction().y,0);
console.log('PASS held interact, click sprint, neutral and disconnect');

for(const id of ['retrogame_joypad','RG556','Android (Vendor: 484b Product: 1101)']){
 for(const [i,action] of ['back','confirm','map','bag'].entries()){
  const buttons=[];buttons[i]={pressed:true};
  const result=samplePad({id,buttons,axes:[]});
  assert(result[action],id+' '+action);
  assert.equal(Object.values(result).filter(v=>v===true).length,1);
 }
}
console.log('PASS Contact Imminent RG556 Xbox-mode printed buttons');

const clicks=[];
const play={disabled:false,dataset:{action:'game'},classList:{add(){},remove(){}},
 getClientRects:()=>[{}],focus(){},scrollIntoView(){},click:()=>clicks.push('play')};
globalThis.getComputedStyle=()=>({visibility:'visible'});
const menu={querySelectorAll:()=>[play],querySelector:()=>null,contains:b=>b===play,matches:()=>false};
document.querySelector=s=>s==='#garden-menu'?menu:null;
connectPad({touch:{setControllerPresent(){}},navigation:{isPlaying:()=>false}});
pad.id='retrogame_joypad';pad.connected=true;pad.axes.fill(0);
buttons.forEach(b=>b.pressed=false);
buttons[1].pressed=true;frame();frame();
assert.deepEqual(clicks,['play']);
buttons[1].pressed=false;frame();buttons[0].pressed=true;frame();
assert.deepEqual(clicks,['play']);
console.log('PASS first RG556 A press starts Play once, B never confirms');
