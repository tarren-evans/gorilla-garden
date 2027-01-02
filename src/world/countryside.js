import {finishCountryside} from './meadow.js';
import {lane,homeX,homeZ,hill} from './homestead-layout.js';
import {vegetationLayout,vergeLayout} from './countryside-vegetation-layout.js';
import * as THREE from 'three';
import { createCountrysideWater } from './countryside-water.js';
import { waterDistance, nearRiverDistance } from './countryside-water-layout.js';
import { createCountrysideRural } from './countryside-rural.js';
import { createCountrysideVegetation } from './countryside-vegetation.js';
import { getSurfaceTexture } from './materials.js';
import { countrysideSurface } from './countryside-surface.js';
import { countrysideGrid, countrysideHeight } from './countryside-layout.js';

// One static mesh for all farms; never registered with movement or collision systems.
export function createCountryside(parent) {
    const grid = countrysideGrid();
    const geometry = new THREE.PlaneGeometry(grid.maxX-grid.minX, grid.maxZ-grid.minZ, grid.columns, grid.rows);
    geometry.rotateX(-Math.PI/2);
    geometry.translate((grid.minX+grid.maxX)/2, 0, (grid.minZ+grid.maxZ)/2);
    const positions = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    const dirtColor = new THREE.Color(0xb99b6b), roadColor = new THREE.Color(0xcab18a);
    const colors = new Float32Array(positions.count * 3);
    const low = new THREE.Color(0x76b950), high = new THREE.Color(0x95cd5b), color = new THREE.Color();
    for (let i=0; i<positions.count; i++) {
        const x=positions.getX(i), z=positions.getZ(i);
        positions.setY(i, countrysideHeight(x,z));
        const surface = countrysideSurface(x,z);
        color.copy(low).lerp(high,surface.variation).lerp(dirtColor,surface.dirt).lerp(roadColor,surface.road).toArray(colors,i*3);
        const shore=Math.max(0,1-Math.abs(waterDistance(x,z)-1)/4,1-Math.abs(nearRiverDistance(x,z))/.9);
        color.lerp(dirtColor,shore*.8).toArray(colors,i*3);
        uv.setXY(i,x/24,z/24);
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({vertexColors:true,map:getSurfaceTexture('grass')}));
    mesh.name = 'Shared rolling countryside';
    parent.add(mesh);
    mesh.userData.updateRiver=createCountrysideWater(parent,geometry);
    const woodland=vegetationLayout(),verge=vergeLayout();
    finishCountryside(parent,geometry,grid,woodland,verge,lane,homeX,homeZ,hill);
    createCountrysideVegetation(parent,woodland,verge);
    createCountrysideRural(parent);
    return mesh;
}
