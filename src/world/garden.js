import {batchFence,finishTimber} from './carpentry.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FENCE_POST } from './fence-layout.js';
import * as THREE from 'three';
import { getGardenMaterial } from './materials.js';
import { LEVEL_ONE } from '../data/levels.js';

export function createGarden(scene, config = LEVEL_ONE, openings = {}) {
    const world = config.world;
    const halfWidth = world.width / 2;
    const halfDepth = world.depth / 2;
    const fenceX = halfWidth - world.fenceInset;
    const fenceZ = halfDepth - world.fenceInset;
    const garden = new THREE.Group();
    garden.name = 'My First Garden';
    scene.add(garden);

    const materials = {
        grass: getGardenMaterial(0x81c958, 'grass'),
        base: getGardenMaterial(0x568b36),
        soil: getGardenMaterial(0x80502e, 'soil'),
        wood: getGardenMaterial(0xb77b42, 'wood'),
        woodLight: getGardenMaterial(0xe0ad69, 'wood'),
        path: getGardenMaterial(0xe8cf97, 'path')
    };

    const geometryCache = new Map();

    function box(width, height, depth, material, x, y, z, parent = garden) {
        const key = `${width}:${height}:${depth}`;

        if (!geometryCache.has(key)) {
            geometryCache.set(
                key,
                parent!==garden&&height===.36 ? new RoundedBoxGeometry(width,height,depth,1,.035) : new THREE.BoxGeometry(width, height, depth)
            );
        }

        const mesh = new THREE.Mesh(
            geometryCache.get(key),
            material
        );

        mesh.position.set(x, y, z);
        parent.add(mesh);

        return mesh;
    }

    // Raised garden island.
    box(world.width, 0.8, world.depth, materials.base, 0, -0.5, 0);
    box(world.width, 0.2, world.depth, materials.grass, 0, 0, 0);

    // Nine individually addressable garden plots.
    const plots = [];

    for (let row = 0; row < world.plotRows; row++) {
        for (let column = 0; column < world.plotColumns; column++) {
            const x = (column - (world.plotColumns - 1) / 2) * world.plotSpacing;
            const z = (row - (world.plotRows - 1) / 2) * world.plotSpacing + world.plotOffsetZ;

            const plot = new THREE.Group();
            plot.name = `plot-${row * world.plotColumns + column + 1}`;
            plot.position.set(x, 0, z);
            garden.add(plot);

            box(
                2.5, 0.3, 2.5,
                materials.soil,
                0, 0.26, 0,
                plot
            );

            // Raised wooden plot border.
            box(
                2.7, 0.36, 0.16,
                materials.woodLight,
                0, 0.28, -1.27,
                plot
            );

            box(
                2.7, 0.36, 0.16,
                materials.woodLight,
                0, 0.28, 1.27,
                plot
            );

            box(
                0.16, 0.36, 2.38,
                materials.woodLight,
                -1.27, 0.28, 0,
                plot
            );

            box(
                0.16, 0.36, 2.38,
                materials.woodLight,
                1.27, 0.28, 0,
                plot
            );

            plots.push({
                id: row * world.plotColumns + column + 1,
                group: plot,
                x,
                z,
                state: 'empty'
            });
        }
    }

    // Fence construction.
    const fence=new THREE.Group();
    const capGeometry=new THREE.CylinderGeometry(.214,FENCE_POST.capWidth/Math.SQRT2,.16,4,1,false,Math.PI/4);
    const cut=getGardenMaterial(0xf0be7e,'endgrain');
    garden.userData.posts=[];
    function post(x, z) {
        garden.userData.posts.push([x,z]);
        box(
            FENCE_POST.width, 1.45, FENCE_POST.width,
            materials.wood,
            x, 0.825, z, fence
        );
        const cap=new THREE.Mesh(capGeometry,cut);
        cap.position.set(x,1.58,z);
        fence.add(cap);
    }

    function horizontalFence(start, end, z) {
        const length = end - start;
        const center = (start + end) / 2;
        const sections = Math.ceil(length / 2.5);

        for (let i = 0; i <= sections; i++) {
            post(start + length * i / sections, z);
        }

        for (const height of [0.65, 1.18]) {
            box(
                length, 0.18, 0.16,
                materials.woodLight,
                center, height, z, fence
            );
        }
    }

    function verticalFence(start, end, x) {
        const length = end - start;
        const center = (start + end) / 2;
        const sections = Math.ceil(length / 2.5);

        // Corner posts are supplied by horizontal fences.
        for (let i = 1; i < sections; i++) {
            post(x, start + length * i / sections);
        }

        for (const height of [0.65, 1.18]) {
            box(
                0.16, 0.18, length,
                materials.woodLight,
                x, height, center, fence
            );
        }
    }

    function horizontalSide(direction, z, defaultOpening = 0) {
        const opening = openings[direction] ?? defaultOpening;

        if (opening > 0) {
            const center=direction==='north'?(openings.northCenter??0):0;
            horizontalFence(-fenceX, center-opening, z);
            horizontalFence(center+opening, fenceX, z);
        } else {
            horizontalFence(-fenceX, fenceX, z);
        }
    }

    function verticalSide(direction, x) {
        const opening = openings[direction] ?? 0;

        if (opening > 0) {
            verticalFence(-fenceZ, -opening, x);
            verticalFence(opening, fenceZ, x);
            post(x, -opening);
            post(x, opening);
        } else {
            verticalFence(-fenceZ, fenceZ, x);
        }
    }

    horizontalSide('north', -fenceZ);
    horizontalSide('south', fenceZ, world.entranceHalfWidth);

    verticalSide('west', -fenceX);
    verticalSide('east', fenceX);
    finishTimber(fence);
    batchFence(garden,[...fence.children]);

    return {
        group: garden,
        openings: {...openings},
        plots,
        bounds: {
            minX: -halfWidth + world.movementInset,
            maxX: halfWidth - world.movementInset,
            minZ: -halfDepth + world.movementInset,
            maxZ: halfDepth - world.movementInset
        },
        config,
        spawn: new THREE.Vector3(world.spawnX, 0.1, world.spawnZ)
    };
}
