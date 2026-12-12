import * as THREE from 'three';

export function createGarden(scene) {
    const garden = new THREE.Group();
    garden.name = 'My First Garden';
    scene.add(garden);

    const materials = {
        grass: new THREE.MeshLambertMaterial({
            color: 0x82c94f
        }),
        base: new THREE.MeshLambertMaterial({
            color: 0x568b36
        }),
        soil: new THREE.MeshLambertMaterial({
            color: 0x80502e
        }),
        wood: new THREE.MeshLambertMaterial({
            color: 0xb77b42
        }),
        woodLight: new THREE.MeshLambertMaterial({
            color: 0xe0ad69
        }),
        path: new THREE.MeshLambertMaterial({
            color: 0xe8cf97
        })
    };

    const geometryCache = new Map();

    function box(width, height, depth, material, x, y, z, parent = garden) {
        const key = `${width}:${height}:${depth}`;

        if (!geometryCache.has(key)) {
            geometryCache.set(
                key,
                new THREE.BoxGeometry(width, height, depth)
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
    box(22, 0.8, 22, materials.base, 0, -0.5, 0);
    box(22, 0.2, 22, materials.grass, 0, 0, 0);

    // Entrance walkway.
    box(2.6, 0.04, 5, materials.path, 0, 0.13, 8.4);

    // Nine individually addressable garden plots.
    const plots = [];

    for (let row = 0; row < 3; row++) {
        for (let column = 0; column < 3; column++) {
            const x = (column - 1) * 3.2;
            const z = (row - 1) * 3.2 - 1;

            const plot = new THREE.Group();
            plot.name = `plot-${row * 3 + column + 1}`;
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
                id: row * 3 + column + 1,
                group: plot,
                x,
                z,
                state: 'empty'
            });
        }
    }

    // Fence construction.
    function post(x, z) {
        box(
            0.28, 1.45, 0.28,
            materials.wood,
            x, 0.825, z
        );

        box(
            0.38, 0.16, 0.38,
            materials.woodLight,
            x, 1.58, z
        );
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
                center, height, z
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
                x, height, center
            );
        }
    }

    horizontalFence(-10, 10, -10);
    horizontalFence(-10, -1.6, 10);
    horizontalFence(1.6, 10, 10);

    verticalFence(-10, 10, -10);
    verticalFence(-10, 10, 10);

    return {
        group: garden,
        plots,
        bounds: {
            minX: -9.5,
            maxX: 9.5,
            minZ: -9.5,
            maxZ: 9.5
        },
        spawn: new THREE.Vector3(0, 0.1, 7)
    };
}