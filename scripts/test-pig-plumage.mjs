import assert from 'node:assert/strict';
import {makePigCoatPixels} from '../src/world/pig-plumage.js';
const a=makePigCoatPixels(0xf3c4b9,0x775954),b=makePigCoatPixels(0xf3c4b9,0x775954);
assert.deepEqual(a,b);assert.notEqual(a,b);assert.equal(a.length,128*128*4);
let spots=0,base=0;
for(let i=0;i<a.length;i+=4){
 assert.equal(a[i+3],255);
 if(a[i]===0x77&&a[i+1]===0x59&&a[i+2]===0x54)spots++;
 else {assert.equal(a[i],0xf3);assert.equal(a[i+1],0xc4);assert.equal(a[i+2],0xb9);base++;}
}
assert.ok(spots>1000&&base>1000);a[0]=1;assert.notEqual(a[0],b[0]);
assert.throws(()=>makePigCoatPixels(0,0,0),RangeError);
console.log('Pig spots: flat opaque body UV pixels, deterministic pattern and texture isolation PASS');
