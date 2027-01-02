import assert from 'node:assert/strict';
import {createWorldNavigation} from '../src/world/navigation.js';
import {getFarmTile} from '../src/world/registry.js';
import {getConnectionBetween} from '../src/world/connections.js';
import {evaluateExpansion} from '../src/data/progression.js';
const farms=[1,2,3].map(id=>({tile:getFarmTile(id),obstacles:[]}));
const a=getConnectionBetween(1,2),b=getConnectionBetween(2,3);
for(const n of [1,2,3]) {
 const nav=createWorldNavigation(farms.slice(0,n),[a,b].slice(0,n-1));
 for(let i=0;i<n;i++) assert.equal(nav.isBlocked(farms[i].tile.x,0),false);
 assert.equal(nav.isBlocked(getFarmTile(n+1).x,0),true);
 if(n===3){assert.ok(Math.abs(nav.move(0,0,60,0).x-60)<.01);assert.ok(Math.abs(nav.move(60,0,-60,0).x)<.01);}
}
assert.equal(evaluateExpansion(2,{vegetables:9},125).eligible,false);
assert.equal(evaluateExpansion(2,{vegetables:10},124).eligible,false);
assert.equal(evaluateExpansion(2,{vegetables:10},125).eligible,true);
console.log('Three-farm navigation and progression PASS');
