import assert from 'node:assert/strict';
import { CROP_STAGES, getCropVisualState } from '../src/gameplay/crop-visual-state.js';
const expected = [[false,false,false,false,1],[true,true,false,false,1],[true,false,true,false,.35],[true,false,true,false,.7],[true,false,true,true,1]];
CROP_STAGES.forEach((stage,index) => {
    const s = getCropVisualState(stage);
    assert.deepEqual([s.visible,s.seed,s.watered,s.mature,s.scale],expected[index]);
    assert.equal(s.index,index);
    assert.equal(getCropVisualState(stage),s);
});
assert.throws(()=>getCropVisualState('invalid'));
console.log('Shared visual stage mapping: 16/16 PASS');
