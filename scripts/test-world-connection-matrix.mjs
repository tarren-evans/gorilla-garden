import assert from 'node:assert/strict';
import { FARM_TILES } from '../src/world/registry.js';
import { FARM_CONNECTIONS, getConnectionBetween } from '../src/world/connections.js';
import { connectionGeometry, overlappingFootprints } from '../src/world/connection-geometry.js';
import { farmFenceOpenings, openingClearance } from '../src/world/fence-layout.js';
import { traversalLayout } from '../src/world/traversal-layout.js';
import { createConnectionAccess } from '../src/world/connection-access.js';
const expected = new Set();
for (const a of FARM_TILES) for (const b of FARM_TILES) {
 if (a.id < b.id && Math.abs(a.row-b.row)+Math.abs(a.column-b.column)===1) expected.add(`${a.id}:${b.id}`);
}
assert.equal(expected.size,22);
const actual = new Set(FARM_CONNECTIONS.map(c=>`${c.from}:${c.to}`));
assert.deepEqual(actual,expected);
assert.equal(FARM_CONNECTIONS.length,22);
for (const c of FARM_CONNECTIONS) {
 const g=connectionGeometry(c), t=traversalLayout(c);
 assert.equal(getConnectionBetween(c.to,c.from),c);
 assert.equal(openingClearance(farmFenceOpenings(c.from,[c.to])[c.direction]),2.7);
 assert.equal(openingClearance(farmFenceOpenings(c.to,[c.from])[c.reverseDirection]),2.7);
 assert.equal(overlappingFootprints(g.bridge,FARM_CONNECTIONS.filter(d=>d!==c).map(d=>d.bounds)).length,0);
 const cross=c.axis==='x'?'Z':'X';
 assert(Math.abs(t.regions[2]['max'+cross]-t.regions[2]['min'+cross]-2.7)<1e-9);
}
let scenarios=0;
for(let stage=1;stage<=15;stage++) {
 const unlocked=new Set(FARM_TILES.filter(f=>f.id<=stage).map(f=>f.id));
 const loaded=new Map([...unlocked].map(id=>[id,{}]));
 const reachable=new Set([1]);
 const edges=[];
 for(const c of FARM_CONNECTIONS) {
  let opened=false, calls=0;
  const gate={open(animate){calls++;opened=!animate;},update(){opened=true;},isOpen(){return opened;}};
  const access=createConnectionAccess(c,{isUnlocked:id=>unlocked.has(id)},loaded,gate);
  const eligible=unlocked.has(c.from)&&unlocked.has(c.to);
  assert.equal(access.sync(true),eligible);
  assert.equal(access.canTraverse(),false);
  access.update(1.2);
  assert.equal(access.canTraverse(),eligible);
  assert.equal(access.sync(),false);
  assert.equal(calls,Number(eligible));
  if(eligible) edges.push(c);
  scenarios++;
 }
 for(let i=0;i<15;i++) for(const c of edges) {
  if(reachable.has(c.from)) reachable.add(c.to);
  if(reachable.has(c.to)) reachable.add(c.from);
 }
 assert.deepEqual(reachable,unlocked,`Progression stage ${stage}`);
}
console.log(`World matrix: 15 farms, 22 exact adjacency pairs, 44 openings, ${scenarios} progression/connection scenarios, 15 reachable progression stages PASS`);
