import {cornerFlowers} from './wildflowers.js';
import {sellingCrate} from './selling-crate.js';
import {batchFence,finishTimber} from './carpentry.js';
import { farmFenceOpenings } from './fence-layout.js';
import * as THREE from 'three';
import { getGardenMaterial } from './materials.js';

const surfaceRoles = new Map([[0x92613a, 'wood'], [0xc5965d, 'wood'], [0xc7ac76, 'wood'], [0x98683d, 'wood'], [0xc79557, 'wood'], [0x805332, 'wood'], [0xb77b42, 'wood'], [0xe0ad69, 'wood'], [0xe9d4a7, 'wood'], [0x5f9850, 'paint'], [0x59caff, 'water'], [0x82c94f, 'grass'], [0xe8cf97, 'path']]);

import { createGarden } from './garden.js';
import { createVegetableVisual } from './vegetable-visuals.js';
import { getLevelConfig } from '../data/levels.js';
import { getFarmDefinition } from '../data/farms.js';
import { getFarmTile } from './registry.js';
import { getConnectionBetween } from './connections.js';

function createBuilder(root) {
    const geometries = new Map();

    function box(w, h, d, color, x, y, z, parent = root) {
        const key = `${w}:${h}:${d}`;

        if (!geometries.has(key)) {
            geometries.set(
                key,
                new THREE.BoxGeometry(w, h, d)
            );
        }


        const mesh = new THREE.Mesh(
            geometries.get(key),
            getGardenMaterial(color, surfaceRoles.get(color) ?? null)
        );

        mesh.position.set(x, y, z);
        parent.add(mesh);

        return mesh;
    }

    return { box };
}

export function createVegetableFarm(parent) {
    const tile = getFarmTile(2);
    const definition = getFarmDefinition(2);
    const baseline = getLevelConfig(1);

    const level = {
        ...baseline,
        id: 2,
        name: definition.name,
        world: {
            ...baseline.world,
            plotRows: 2,
            plotColumns: 3,
            plotSpacing: 5.2,
            plotOffsetZ: 2
        }
    };

    const garden = createGarden(
        parent,
        level,
        farmFenceOpenings(2, [1, 3], { south: 0 })
    );

    garden.group.name = 'Farm 02 - Vegetable Patch';
    garden.group.position.set(tile.x, 0, tile.z);

    const { box } = createBuilder(garden.group);
    const obstacles = [];

    function solid(id, minX, maxX, minZ, maxZ) {
        obstacles.push({
            id: `farm-2-${id}`,
            minX: tile.x + minX,
            maxX: tile.x + maxX,
            minZ: tile.z + minZ,
            maxZ: tile.z + maxZ
        });
    }

    for (const [index, plot] of garden.plots.entries()) {
        const x = plot.x;
        const z = plot.z;

        plot.cropType = index < 3 ? 'tomato' : 'lettuce';
        plot.id = `farm-2-plot-${index + 1}`;
        plot.group.name = plot.id;
        plot.vegetableVisual = createVegetableVisual(plot);

        solid(
            `plot-${index + 1}`,
            x - 1.35,
            x + 1.35,
            z - 1.35,
            z + 1.35
        );

        if (plot.cropType === 'tomato') {
            for (const side of [-1, 1]) {
                box(
                    0.15, 2.1, 0.15, 0x92613a,
                    x + side * 1.05, 1.4, z
                );
            }

            box(
                2.25, 0.15, 0.15, 0xc5965d,
                x, 2.4, z
            );

            for (const offset of [-0.7, 0, 0.7]) {
                box(
                    0.055, 1.8, 0.055, 0xc7ac76,
                    x + offset, 1.4, z
                );
            }
        }
    }

    const shop=sellingCrate(garden.group,2,{x:0,z:-8.6});
    solid('tool-shed', -2.35, 2.35, -10.55, -6.65);

    // Water station: same interaction location as the shared refill service.
    const waterStation = new THREE.Group();
    waterStation.name = 'Farm 02 Water Station';
    waterStation.position.set(-9, 0, -5.8);
    garden.group.add(waterStation);
    box(1.25, .22, 1.25, 0x98683d, 0, .21, 0, waterStation);
    box(1.1, .85, 1.1, 0xb77b42, 0, .75, 0, waterStation);
    for (const y of [.43, 1.02]) box(1.17, .12, 1.17, 0x805332, 0, y, 0, waterStation);
    box(.88, .035, .88, 0x59caff, 0, 1.19, 0, waterStation);
    for (const side of [-1,1]) {
        box(.12,.17,1.15,0xe0ad69,side*.53,1.24,0,waterStation);
        box(1.15,.17,.12,0xe0ad69,0,1.24,side*.53,waterStation);
    }
    const {x:wx,z:wz}=waterStation.position;
    solid('water-station',wx-.65,wx+.65,wz-.65,wz+.65);

    cornerFlowers(garden.group,-8,8,[0xffdd50,0xfff4cd,0xffb73d]);

    return {
        id: 2,
        shop, waterStation,
        tile,
        definition,
        level,
        garden,
        syncVegetableVisuals(snapshot) {
            const byId = new Map(snapshot.plots.map(plot => [plot.id, plot]));
            for (const plot of garden.plots) {
                const state = byId.get(plot.id);
                if (!state || state.crop !== plot.cropType || !['empty','planted','sprout','growing','mature'].includes(state.stage)) {
                    throw new Error(`Invalid vegetable visual state: ${plot.id}`);
                }
            }
            for (const plot of garden.plots) plot.vegetableVisual.setStage(byId.get(plot.id).stage);
        },
        vegetablePlots: Object.freeze(Object.fromEntries(
            garden.plots.map(plot => [plot.id, plot.cropType])
        )),
        obstacles
    };
}

export function createFarmPath(parent, connection = getConnectionBetween(1, 2)) {
    const root = new THREE.Group();

    root.name = `Farm ${connection.from}-${connection.to} Connection`;
    root.position.set(connection.x,0,connection.z);
    root.rotation.y = {east:0,west:Math.PI,north:Math.PI/2,south:-Math.PI/2}[connection.direction];
    parent.add(root);

    const { box } = createBuilder(root);

    box(
        4, 0.8, 4, 0x568b36,
        0, -0.5, 0
    );

    box(
        4, 0.2, 4, 0x82c94f,
        0, 0, 0
    );

    box(
        6, 0.025, 3.6, 0xe8cf97,
        0, 0.116, 0
    );

    for (const side of [-1, 1]) {
        const z = side * 2;

        for (const x of [-2, 0, 2]) {
            box(0.28, 1.45, 0.28, 0xb77b42, x, 0.825, z);
            box(0.38, 0.16, 0.38, 0xe0ad69, x, 1.58, z);
        }

        for (const y of [0.65, 1.18]) {
            box(6, 0.18, 0.16, 0xe0ad69, 0, y, z);
        }
    }

    const pieces=root.children.slice(3);
    for(const part of pieces)if(part.position.y===1.58)part.material=getGardenMaterial(0xf0be7e,'endgrain');
    finishTimber(root);
    batchFence(root,pieces);
    return { root, connection };
}
