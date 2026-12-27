import { getFarmTile } from './registry.js';
import { farmFenceOpenings } from './fence-layout.js';
import { getFarmDefinition } from '../data/farms.js';
import { getLevelConfig } from '../data/levels.js';

// Staged Farm 04 layout. Runtime ownership is deliberately unchanged.
export function orchardFarmLayout() {
    const tile = getFarmTile(4);
    const definition = getFarmDefinition(4);
    const baseline = getLevelConfig(1);
    const level = {
        ...baseline, id: 4, name: definition.name,
        world: { ...baseline.world, plotRows: 2, plotColumns: 3, plotSpacing: 5.8, plotOffsetZ: 0 },
        stations: { water: { x: -9, z: -7 }, shop: { x: 0, z: -6.1 } }
    };
    const plots = Array.from({length: 6}, (_, i) => ({
        id: 'farm-4-plot-' + (i + 1),
        cropType: definition.crops[Math.floor(i / 3)],
        x: (i % 3 - 1) * level.world.plotSpacing,
        z: (Math.floor(i / 3) - .5) * level.world.plotSpacing
    }));
    const footprint = (id, x, z, w, d) => ({
        id, minX: tile.x + x - w/2, maxX: tile.x + x + w/2,
        minZ: tile.z + z - d/2, maxZ: tile.z + z + d/2
    });
    const obstacles = [
        ...plots.map(p => footprint(p.id, p.x, p.z, 3.6, 3.6)),
        footprint('farm-4-fruit-stand', 0, -8.6, 4.8, 4),
        footprint('farm-4-water', -9, -7, 1.4, 1.4)
    ];
    // Gravel stays within unobstructed walking corridors. East fence stays closed.
    const paths = [
        footprint('orchard-main-path', -1.1, 0, 21.8, 1.4),
        footprint('orchard-shop-west-path', -2.9, -3.25, 1.4, 5.1),
        footprint('orchard-shop-east-path', 2.9, -3.25, 1.4, 5.1)
    ];
    return {tile, definition, level, plots, obstacles, paths,
        openings: farmFenceOpenings(4, [3], {south: 0})};
}
