import assert from 'node:assert/strict';
import {rabbitFarmLayout} from '../src/world/rabbit-layout.js';
import {berryFarmLayout} from '../src/world/berry-layout.js';
import {getConnectionBetween,isConnectionOpen,CONNECTION_SETTINGS} from '../src/world/connections.js';
import {farmFenceOpenings} from '../src/world/fence-layout.js';
import {connectionGeometry,overlappingFootprints} from '../src/world/connection-geometry.js';
const rabbit=rabbitFarmLayout({berryShortcut:true}),berry=berryFarmLayout();
assert.deepEqual(rabbit.openings,{east:2,north:2});
assert.deepEqual(rabbitFarmLayout().openings,{east:2});
assert.deepEqual(farmFenceOpenings(3,[2,4,8]),{west:2,east:2,south:2});
const bridge=getConnectionBetween(3,8);assert.equal(bridge.from,3);assert.equal(bridge.to,8);assert.equal(bridge.axis,'z');
assert.equal(getConnectionBetween(7,8).axis,'x');
const geometry=connectionGeometry(bridge);assert.equal(overlappingFootprints(geometry.corridor,[...rabbit.obstacles,...berry.obstacles]).length,0);
const r=CONNECTION_SETTINGS.playerRadius;
for(const f of [rabbit,berry]){
 for(let z=-10.8;z<=10.8;z+=.1){
  // Berry shop occupies the north interior; shortcut approach is south-to-middle only.
  if(f===berry&&z<0)continue;
  const x=f.tile.x,zz=f.tile.z+z;
  assert.equal(overlappingFootprints({minX:x-r,maxX:x+r,minZ:zz-r,maxZ:zz+r},f.obstacles).length,0,`farm ${f.tile.id}, z ${z}`);
 }
}
let owned=new Set([1,2,3,4,5,6,7]);const state={isUnlocked:id=>owned.has(id)};
assert.equal(isConnectionOpen(bridge,state),false);owned.add(8);assert.equal(isConnectionOpen(bridge,state),true);owned.delete(3);assert.equal(isConnectionOpen(bridge,state),false);
console.log('Rabbit shortcut: reciprocal Farm 03 south / Farm 08 north gates, clear centerline and dual ownership policy PASS');
