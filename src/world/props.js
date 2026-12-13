import * as THREE from 'three';
import { getGardenMaterial } from './materials.js';

const surfaceRoles = new Map([[0xb77b42, 'wood'], [0xd9a35e, 'wood'], [0xc58b48, 'wood'], [0xf1c784, 'wood'], [0xc18c55, 'wood'], [0x946038, 'bark'], [0x459b42, 'canopy'], [0x68bd48, 'canopy'], [0x82d259, 'canopy'], [0x42a8dc, 'enamel'], [0x246e9e, 'enamel'], [0x79cbe9, 'enamel'], [0x348f40, 'leaf'], [0xffd84c, 'petal'], [0xff87b5, 'petal'], [0xfaf5e4, 'petal'], [0xffa52b, 'pollen']]);

export function createGardenProps(garden) {
    const positions = garden.config.stations;
    const treeX = garden.config.world.width / 2 - 3;
    const treeZ = garden.config.world.depth / 2 - 3;
    const root = new THREE.Group();
    root.name = 'Garden Props';
    garden.group.add(root);

    const geometries = new Map();

    function material(color) {
        return getGardenMaterial(color, surfaceRoles.get(color) ?? null);
    }

    function box(w, h, d, color, x, y, z, parent) {
        const key = `box:${w}:${h}:${d}`;

        if (!geometries.has(key)) {
            geometries.set(
                key,
                new THREE.BoxGeometry(w, h, d)
            );
        }

        const mesh = new THREE.Mesh(
            geometries.get(key),
            material(color)
        );

        mesh.position.set(x, y, z);
        parent.add(mesh);

        return mesh;
    }

    function group(name, x, z) {
        const object = new THREE.Group();
        object.name = name;
        object.position.set(x, 0.1, z);
        root.add(object);
        return object;
    }

    function basket(name, x, z, filled) {
        const object = group(name, x, z);

        box(1.5, 0.18, 1.3, 0xb77b42,
            0, 0.09, 0, object);

        for (const side of [-1, 1]) {
            box(1.5, 0.65, 0.15, 0xd9a35e,
                0, 0.42, side * 0.58, object);

            box(0.15, 0.65, 1.02, 0xc58b48,
                side * 0.68, 0.42, 0, object);

            box(1.62, 0.13, 0.17, 0xf1c784,
                0, 0.77, side * 0.58, object);
        }

        if (filled) {
            for (let i = 0; i < 5; i++) {
                const seed = box(
                    0.25, 0.34, 0.18,
                    0xf6d56d,
                    (i - 2) * 0.23,
                    0.38,
                    i % 2 ? 0.23 : -0.23,
                    object
                );

                seed.rotation.z = (i - 2) * 0.12;
            }
        }

        return object;
    }

    const seeds = basket('Seed Basket', positions.seeds.x, positions.seeds.z, true);
    const harvest = basket('Harvest Basket', positions.harvest.x, positions.harvest.z, false);

    const water = group('Watering Station', positions.water.x, positions.water.z);

    box(1.7, 0.35, 1.5, 0xc18c55,
        0, 0.175, 0, water);

    box(0.95, 0.8, 0.75, 0x42a8dc,
        0, 0.75, 0, water);

    box(0.42, 0.12, 0.48, 0x246e9e,
        0, 1.18, 0, water);

    const spout = box(
        0.24, 0.24, 0.95,
        0x42a8dc,
        0, 0.95, 0.65, water
    );

    spout.rotation.x = 0.55;

    box(0.45, 0.35, 0.18, 0x79cbe9,
        0, 1.2, 1.05, water);

    box(0.18, 0.65, 0.18, 0x246e9e,
        0, 0.8, -0.65, water);

    box(0.18, 0.18, 0.35, 0x246e9e,
        0, 1.08, -0.52, water);

    box(0.18, 0.18, 0.35, 0x246e9e,
        0, 0.52, -0.52, water);

    const stations = [
        { id: 'seeds', group: seeds, ...positions.seeds },
        { id: 'water', group: water, ...positions.water },
        { id: 'harvest', group: harvest, ...positions.harvest }
    ];

    const trees = [];

    for (const [x, z] of [
        [-treeX, -treeZ],
        [treeX, -treeZ],
        [-treeX, treeZ],
        [treeX, treeZ]
    ]) {
        const tree = group('Tree', x, z);

        box(0.65, 2.6, 0.65, 0x946038,
            0, 1.3, 0, tree);

        box(2.4, 1.4, 2.4, 0x459b42,
            0, 2.7, 0, tree);

        box(1.8, 1.1, 1.8, 0x68bd48,
            0, 3.65, 0, tree);

        box(1.1, 0.6, 1.1, 0x82d259,
            0, 4.4, 0, tree);

        trees.push(tree);
    }

    const flowers = [];

    const flowerColors = [
        0xffd84c,
        0xff87b5,
        0xfaf5e4
    ];

    for (const [x, z] of [
        [-10.5, -6.5],
        [-10.5, 4.5],
        [-6.5, 10.5],
        [6.5, 10.5],
        [10.5, -4],
        [10.5, -1]
    ]) {
        const cluster = group('Flowers', x, z);

        for (let i = 0; i < 3; i++) {
            const offset = (i - 1) * 0.32;

            box(0.08, 0.42, 0.08, 0x348f40,
                offset, 0.21, 0, cluster);

            box(0.25, 0.13, 0.25, flowerColors[i],
                offset, 0.47, 0, cluster);

            box(0.09, 0.06, 0.09, 0xffa52b,
                offset, 0.56, 0, cluster);
        }

        flowers.push(cluster);
    }

    // Temporary block-style gardener.
    const player = group(
        'Gardener',
        garden.spawn.x,
        garden.spawn.z
    );

    const avatar = new THREE.Group();
    avatar.name = 'Gardener Avatar';
    player.add(avatar);

    const skin = 0xf2c59d;
    const shirt = 0xf5ce52;
    const overalls = 0x4789bc;
    const boots = 0x795139;

    box(0.32, 0.48, 0.38, overalls,
        -0.2, 0.43, 0, avatar);

    box(0.32, 0.48, 0.38, overalls,
        0.2, 0.43, 0, avatar);

    box(0.36, 0.2, 0.48, boots,
        -0.2, 0.1, 0.05, avatar);

    box(0.36, 0.2, 0.48, boots,
        0.2, 0.1, 0.05, avatar);

    box(0.78, 0.76, 0.48, shirt,
        0, 1.04, 0, avatar);

    box(0.5, 0.42, 0.08, overalls,
        0, 0.95, 0.26, avatar);

    for (const side of [-1, 1]) {
        box(0.11, 0.55, 0.08, overalls,
            side * 0.23, 1.13, 0.26, avatar);

        box(0.25, 0.54, 0.3, shirt,
            side * 0.53, 1.07, 0, avatar);

        box(0.25, 0.24, 0.3, skin,
            side * 0.53, 0.68, 0, avatar);
    }

    box(0.66, 0.65, 0.62, skin,
        0, 1.75, 0, avatar);

    box(0.94, 0.12, 0.86, 0xe3b35d,
        0, 2.12, 0, avatar);

    box(0.63, 0.3, 0.6, 0xf3cc7d,
        0, 2.3, 0, avatar);

    for (const side of [-1, 1]) {
        box(0.075, 0.09, 0.025, 0x49372c,
            side * 0.14, 1.8, 0.32, avatar);
    }

    box(0.19, 0.045, 0.025, 0x985f42,
        0, 1.62, 0.32, avatar);

    const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.62, 24),
        new THREE.MeshBasicMaterial({
            color: 0x29471d,
            transparent: true,
            opacity: 0.2,
            depthWrite: false
        })
    );

    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    player.add(shadow);

    return {
        root,
        stations,
        trees,
        flowers,
        player,
        avatar
    };
}
