import assert from 'node:assert/strict';
import { FARM_CONNECTIONS } from '../src/world/connections.js';
import { farmFenceOpenings, openingClearance, FENCE_POST } from '../src/world/fence-layout.js';
for (const c of FARM_CONNECTIONS) {
    assert.deepEqual(farmFenceOpenings(c.from,[c.to]), {[c.direction]: c.width/2});
    assert.deepEqual(farmFenceOpenings(c.to,[c.from]), {[c.reverseDirection]: c.width/2});
    assert.ok(Math.abs(openingClearance(c.width/2)-2.7)<1e-9);
    assert.ok(openingClearance(c.width/2,FENCE_POST.capWidth)>2.7);
}
assert.deepEqual(farmFenceOpenings(1,[2]),{east:2});
assert.deepEqual(farmFenceOpenings(2,[1],{south:0}),{west:2,south:0});
assert.deepEqual(farmFenceOpenings(2,[]),{});
assert.throws(()=>farmFenceOpenings(1,[15]));
assert.throws(()=>openingClearance(.4));
console.log('44 reciprocal fence openings, post clearance, active neighbor isolation: PASS');
