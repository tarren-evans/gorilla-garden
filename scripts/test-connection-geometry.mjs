import assert from 'node:assert/strict';
import { FARM_CONNECTIONS, getConnectionBetween, isConnectionOpen } from '../src/world/connections.js';
import { createWorldState } from '../src/world/registry.js';
import { connectionGeometry, overlappingFootprints, validateConnectionRegistry } from '../src/world/connection-geometry.js';
assert.equal(validateConnectionRegistry(),22);
for (const c of FARM_CONNECTIONS) {
    const g = connectionGeometry(c);
    assert.deepEqual(g.bridge,c.bounds);
    assert.equal(g.gateSpan,6);
    assert.equal(g.clearWidth,3.1);
    assert.ok(Object.isFrozen(g.corridor));
    assert.equal(getConnectionBetween(c.to,c.from),c);
    assert.equal(overlappingFootprints(g.corridor,[{id:'inside',minX:c.x-.1,maxX:c.x+.1,minZ:c.z-.1,maxZ:c.z+.1}]).length,1);
    assert.equal(overlappingFootprints(g.corridor,[{id:'outside',minX:g.corridor.maxX,maxX:g.corridor.maxX+1,minZ:c.z-.1,maxZ:c.z+.1}]).length,0);
}
const c = getConnectionBetween(1,2), g = connectionGeometry(c);
assert.deepEqual(g.bridge,{minX:12,maxX:18,minZ:-2,maxZ:2});
assert.deepEqual(g.corridor,{minX:10,maxX:20,minZ:-2,maxZ:2});
assert.throws(()=>connectionGeometry(c,0));
assert.throws(()=>validateConnectionRegistry([c,c]));
assert.throws(()=>overlappingFootprints(g.corridor,[{id:'bad'}]));
const state=createWorldState();
assert.equal(isConnectionOpen(c,state),false);
assert.equal(state.unlock(2),true);
assert.equal(isConnectionOpen(c,state),true);
console.log('22 connection geometries, reciprocal neighbors, clearance envelopes, overlap detection and progression predicate: PASS');
