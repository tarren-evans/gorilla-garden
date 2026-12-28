import assert from 'node:assert/strict';
import { chickenFarmLayout } from '../src/world/chicken-layout.js';
import { chickenWaterTargets,chickenYardPose,chickenWormState } from '../src/world/chicken-yard.js';
import { overlappingFootprints } from '../src/world/connection-geometry.js';
import { findInteraction } from '../src/gameplay/farming.js';
const layout=chickenFarmLayout(),{tile,obstacles,residents}=layout;
const targets=chickenWaterTargets(layout);
assert.equal(targets.length,4);
assert.equal(new Set(targets.map(t=>t.id)).size,4);
const water=layout.structures.find(s=>s.id==='chicken-water');
const cx=tile.x+water.x,cz=tile.z+water.z;
assert.ok(targets.some(t=>t.z>cz)&&targets.some(t=>t.z<cz));
for(const t of targets){
    assert.equal(findInteraction(targets,t.x,t.z)?.type,'chicken-water');
    assert.equal(overlappingFootprints({minX:t.x-.45,maxX:t.x+.45,minZ:t.z-.45,maxZ:t.z+.45},obstacles).length,0,t.id);
    assert.ok(Math.abs(t.x-tile.x)+.45<12&&Math.abs(t.z-tile.z)+.45<12,t.id);
}
assert.equal(findInteraction(targets,cx,cz+2.1)?.type,'chicken-water');
assert.equal(findInteraction(targets,cx,cz-2.1)?.type,'chicken-water');
assert.equal(findInteraction(targets,cx,cz+8),null);
for(const [i,site] of residents.entries()){
    const stages=new Set();
    for(let t=0;t<72;t+=.05){
        const w=chickenWormState(site,i,t),p=chickenYardPose(site,i,t);
        assert.deepEqual(w,chickenWormState(site,i,t));
        stages.add(w.stage);
        if(w.stage==='carried')assert.equal(p.pose,'peck');
        if(w.stage==='ground'){
            const x=tile.x+w.x,z=tile.z+w.z;
            assert.equal(overlappingFootprints({minX:x-.2,maxX:x+.2,minZ:z-.2,maxZ:z+.2},obstacles).length,0);
            assert.ok(Math.abs(w.x)+.2<12&&Math.abs(w.z)+.2<12);
        }
    }
    assert.deepEqual([...stages].sort(),['carried','ground','hidden']);
}
const s=residents[0];
assert.equal(chickenWormState(s,0,6.3).stage,'ground');
assert.equal(chickenWormState(s,0,8.35).stage,'carried');
assert.equal(chickenWormState(s,0,8.7).stage,'hidden');
assert.equal(chickenWormState(s,0,18.3).stage,'hidden');
assert.equal(chickenWormState(s,0,42.3).stage,'ground');
assert.throws(()=>chickenWormState(s,0,-1),RangeError);
console.log('Chicken forage: front/back/side water clearance and targeting, six deterministic intermittent worm events, safe ground placement PASS');
