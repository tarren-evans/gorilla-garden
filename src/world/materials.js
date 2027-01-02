import * as THREE from 'three';
import { createSurfacePixels } from './surface-pixels.js';

// Scene-lifetime cache. Shared materials must not be mutated or disposed by callers.
const textures = new Map();
const materials = new Map();
export function getSurfaceTexture(surface) {
    if (!surface) return null;
    if (!textures.has(surface)) {
        const size = surface==='grass'||surface==='wood'?256:128;
        const texture = new THREE.DataTexture(createSurfacePixels(surface, size), size, size);
        texture.name = `garden-${surface}`;
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        const repeat = surface === 'grass' ? 8 : 1;
        texture.repeat.set(repeat, repeat);
        texture.magFilter = THREE.LinearFilter;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.generateMipmaps = true;
        texture.needsUpdate = true;
        textures.set(surface, texture);
    }
    return textures.get(surface);
}
export function getGardenMaterial(color, surface = null) {
    const key = `${color}:${surface}`;
    if (!materials.has(key)) {
        const options={color,map:getSurfaceTexture(surface)};
        if(surface==='water')Object.assign(options,{color:0x86eaff,transparent:true,opacity:.84,depthWrite:false});
        materials.set(key,new THREE.MeshLambertMaterial(options));
    }
    return materials.get(key);
}
export function createMutableGardenMaterial(color, surface = null) {
    return getGardenMaterial(color, surface).clone();
}
