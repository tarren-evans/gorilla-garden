import assert from 'node:assert/strict';
import { validCropProgress, normalizeOfflineSeconds } from '../src/gameplay/crop-persistence.js';
let count = 0;
for (const duration of [20,60,30,45]) {
    for (const [stage,elapsed,expected] of [['empty',0,true],['empty',1,false],['planted',0,true],['planted',1,false],['sprout',0,true],['sprout',duration/2,false],['growing',duration/2,true],['growing',duration,false],['mature',duration,true],['mature',duration-1,false],['invalid',0,false],['sprout',-1,false],['sprout',NaN,false]]) {
        assert.equal(validCropProgress({stage,elapsed},duration),expected); count++;
    }
}
for (const [input,expected] of [[-1,0],[NaN,0],[Infinity,0],[0,0],[12.5,12.5],[86400,86400],[999999,86400]]) { assert.equal(normalizeOfflineSeconds(input),expected); count++; }
console.log(`Shared persistence boundaries: ${count}/${count} PASS`);
