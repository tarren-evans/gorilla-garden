import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import { CHICKEN_RESIDENTS } from '../src/data/chicken-residents.js';
import { createChickenPlumage } from '../src/world/chicken-plumage.js';
const sha=b=>createHash('sha256').update(b).digest('hex');
const signatures=new Set();
for(const r of CHICKEN_RESIDENTS){
    const regions=['body','wing','neck','tail'];
    for(const region of regions){
        const t=createChickenPlumage(r.appearance,region),again=createChickenPlumage(r.appearance,region);
        assert.equal(t.width,128);assert.equal(t.height,128);assert.equal(t.pixels.length,128*128*4);
        assert.equal(sha(t.pixels),sha(again.pixels),r.id+' '+region);
        assert.notEqual(t.pixels,again.pixels);
        const colors=new Set();
        for(let i=0;i<t.pixels.length;i+=4){assert.equal(t.pixels[i+3],255);colors.add(t.pixels[i]+','+t.pixels[i+1]+','+t.pixels[i+2]);}
        assert.ok(colors.size>10,r.id+' '+region);
        if(region==='neck')signatures.add(sha(t.pixels));
        const old=again.pixels[0];t.pixels[0]^=255;assert.equal(again.pixels[0],old);
    }
}
assert.equal(signatures.size,6);
const bodies=CHICKEN_RESIDENTS.map(r=>sha(createChickenPlumage(r.appearance,'body').pixels));
assert.equal(new Set(bodies).size,6);
assert.throws(()=>createChickenPlumage(CHICKEN_RESIDENTS[0].appearance,'egg'),RangeError);
assert.throws(()=>createChickenPlumage(CHICKEN_RESIDENTS[0].appearance,'body',0),RangeError);
console.log('Chicken plumage: six distinct deterministic body/neck patterns, four regions, opaque pixels and mutable isolation PASS');
