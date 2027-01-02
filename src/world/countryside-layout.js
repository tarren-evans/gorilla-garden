import {yardDistance,rise} from './homestead-layout.js';
import { waterTerrain, nearRiverTerrain } from './countryside-water-layout.js';
import { WORLD_BOUNDS } from './registry.js';
import { CONNECTION_SETTINGS } from './connections.js';

// Keep the existing walkable surface and a small anti-z-fighting clearance.
export const FARM_TERRAIN_CLEARANCE = CONNECTION_SETTINGS.terrainClearance;

// Entire reserved farm grid stays flat, including future connections.
export const COUNTRYSIDE = Object.freeze({ margin: 85, step: 2, baseY: CONNECTION_SETTINGS.groundHeight - FARM_TERRAIN_CLEARANCE, maxRise: 9 });
export function countrysideHeight(x, z) {
    const dx = Math.max(WORLD_BOUNDS.minX - x, 0, x - WORLD_BOUNDS.maxX);
    const dz = Math.max(WORLD_BOUNDS.minZ - z, 0, z - WORLD_BOUNDS.maxZ);
    const distance = Math.hypot(dx, dz);
    const t = Math.min(1, Math.max(0, (distance - 3) / 32));
    const apron=Math.min(1,Math.max(0,(yardDistance(x,z)-3)/8));
    const blend = t * t * (3 - 2 * t)*apron*apron*(3-2*apron);
    const hills = 4.5 + 2.2 * Math.sin(x * .075 + z * .035) + 1.8 * Math.cos(z * .095 - x * .025);
    return nearRiverTerrain(x,z,waterTerrain(x,z,COUNTRYSIDE.baseY + blend * hills + (z < -16 ? (1-apron*apron*(3-2*apron))*rise(x) : 0)));
}
export function countrysideGrid() {
    const { margin, step } = COUNTRYSIDE;
    const minX = WORLD_BOUNDS.minX - margin, maxX = WORLD_BOUNDS.maxX + margin;
    const minZ = WORLD_BOUNDS.minZ - margin, maxZ = WORLD_BOUNDS.maxZ + margin;
    return { minX, maxX, minZ, maxZ, columns: Math.ceil((maxX-minX)/step), rows: Math.ceil((maxZ-minZ)/step) };
}
