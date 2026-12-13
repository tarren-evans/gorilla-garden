import assert from 'node:assert/strict';
import { SURFACES, createSurfacePixels } from '../src/world/surface-pixels.js';
import { getGardenMaterial, getSurfaceTexture, createMutableGardenMaterial } from '../src/world/materials.js';
assert.equal(SURFACES.length, 13);
for (const surface of SURFACES) {
    const pixels = createSurfacePixels(surface);
    assert.equal(pixels.length, 128*128*4);
    assert.deepEqual(pixels, createSurfacePixels(surface));
    assert.ok(pixels.some((v,i)=>i%4===0 && v!==pixels[0]));
    assert.ok(pixels.every((v,i)=>i%4!==3 || v===255));
    assert.equal(getSurfaceTexture(surface),getSurfaceTexture(surface));
    assert.equal(getGardenMaterial(0x80502e,surface).map,getSurfaceTexture(surface));
}
assert.notEqual(getSurfaceTexture('soil'),getSurfaceTexture('wetSoil'));
assert.equal(getGardenMaterial(0x80502e),getGardenMaterial(0x80502e));
const shared=getGardenMaterial(0x80502e,'soil'), mutable=createMutableGardenMaterial(0x80502e,'soil');
assert.notEqual(shared,mutable); mutable.color.setHex(0); assert.equal(shared.color.getHex(),0x80502e);
assert.equal(shared.map,mutable.map);
assert.throws(()=>createSurfacePixels('unknown'));
console.log('Thirteen surface textures, deterministic pixels, cache identity and mutable isolation: PASS');
