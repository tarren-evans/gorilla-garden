import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { getGardenMaterial } from './materials.js';

const surfaceRoles = new Map([[0xb87c43, 'wood'], [0x85552f, 'wood'], [0xe8b779, 'wood'], [0xffedc5, 'paint'], [0xe87da5, 'paint'], [0x479b42, 'leaf']]);

export function createFarmShop(garden) {
    const position = garden.config.stations.shop;

    const root = new THREE.Group();
    root.name = 'Farm Shop';
    root.position.set(position.x, 0.1, position.z);
    garden.group.add(root);

    const geometries = new Map();

    function material(color) {
        return getGardenMaterial(color, surfaceRoles.get(color) ?? null);
    }

    function box(w, h, d, color, x, y, z, parent = root) {
        const key = `${w}:${h}:${d}`;

        if (!geometries.has(key)) {
            geometries.set(
                key,
                new RoundedBoxGeometry(w,h,d,1,Math.min(.035,h*.16,d*.16))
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

    const wood = 0xb87c43;
    const darkWood = 0x85552f;
    const lightWood = 0xe8b779;
    const cream = 0xffedc5;
    const pink = 0xe87da5;

    // Raised wooden foundation.
    box(4.6, 0.22, 3.2, darkWood,
        0, 0.11, 0);

    box(4.4, 0.12, 3.0, lightWood,
        0, 0.28, 0);

    // Corner supports.
    for (const x of [-2, 2]) {
        for (const z of [-1.25, 1.25]) {
            box(0.22, 3.1, 0.22, wood,
                x, 1.88, z);
        }
    }

    // Back wall.
    box(4.0, 3.22, 0.18, lightWood,
        0, 1.94, -1.25);
    for(const side of [-1,1]) {
        box(.14,1.10,2.5,lightWood,side*2,.88,0);
        box(.16,.22,2.55,darkWood,side*2,3.27,0).rotation.x=.10;
    }

    // Lower storefront.
    box(3.8, 1.0, 0.2, wood,
        0, 0.84, 1.15);

    // Counter.
    box(4.2, 0.18, 0.95, lightWood,
        0, 1.43, 1.0);

    // Counter trim.
    box(4.2, 0.12, 0.12, darkWood,
        0, 1.37, 1.49);

    // Rear merchandise shelves.
    for (const y of [1.05, 1.9]) {
        box(3.65, 0.14, 0.65, darkWood,
            0, y, -0.85);
    }

    // Colorful seed packets.
    const packetColors = [
        0xf3c34d,
        0xe98b4e,
        0x80b85b,
        0xf2a3c1
    ];

    for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.72;

        box(0.38, 0.48, 0.15,
            packetColors[i],
            x, 2.22, -0.85);

        box(0.22, 0.19, 0.025,
            cream,
            x, 2.24, -0.76);
    }

    // Carrot display.
    const carrots = new THREE.Group();
    carrots.name = 'Carrot Display';
    root.add(carrots);

    for (let i = 0; i < 3; i++) {
        const x = -1.25 + i * 0.42;

        const carrot=new THREE.Mesh(new THREE.CylinderGeometry(.152,.035,.38,10),getGardenMaterial(0xf48426,'fruit'));
        carrots.add(carrot);carrot.position.set(x,1.71,1.05);
        for(const s of [-1,0,1]){
            const leaf=new THREE.Mesh(new THREE.SphereGeometry(1,8,5),material(0x479b42));
            leaf.position.set(x+.068*s,1.98,1.05);leaf.scale.set(.053,.14,.046);
            leaf.rotation.z=-s*.61;carrots.add(leaf);
        }
    }

    // Seed crate on the counter.
    box(1.05, 0.22, 0.72, darkWood,
        1.15, 1.62, 1.0);

    for (let i = 0; i < 3; i++) {
        box(0.22, 0.30, 0.16,
            packetColors[i],
            0.85 + i * 0.3,
            1.85, 1.0);
    }

    // Striped awning.
    const stripeCount = 10;
    const stripeWidth = 4.8 / stripeCount;

    for (let i = 0; i < stripeCount; i++) {
        const color = i % 2 === 0 ? pink : cream;
        const x = -2.4 + stripeWidth * (i + 0.5);

        const roof = box(
            stripeWidth,
            0.14,
            3.6,
            color,
            x,
            3.43,
            0.15
        );

        roof.rotation.x = 0.10;

        box(
            stripeWidth,
            0.35,
            0.14,
            color,
            x,
            3.12,
            1.93
        );
    }

    // Wooden sign.
    const sign = box(
        3.1, 0.68, 0.18,
        darkWood,
        0, 3.95, 0.65
    );

    sign.name = 'Farm Shop Sign';

    // Canvas lettering is created only in a browser.
    // This preserves compatibility with Node structural tests.
    if (typeof document !== 'undefined') {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 112;

        const context = canvas.getContext('2d');

        if (context) {
            context.fillStyle = '#85552f';
            context.fillRect(0, 0, 512, 112);

            context.fillStyle = '#fff1c9';
            context.font = 'bold 60px sans-serif';
            context.textAlign = 'center';
            context.textBaseline = 'middle';

            context.fillText('GENERAL STORE', 256, 58, 472);

            const texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = THREE.SRGBColorSpace;

            const lettering = new THREE.Mesh(
                new THREE.PlaneGeometry(2.95, 0.60),
                new THREE.MeshBasicMaterial({
                    map: texture
                })
            );

            lettering.position.set(0, 3.95, 0.751);
            root.add(lettering);
        }
    }

    // Stable gameplay metadata for future interactions.
    const interaction = Object.freeze({
        id: 'farm-shop',
        action: 'SHOP',
        x: position.x,
        z: position.z + 2.65,
        radius: 1.5
    });

    const footprint = Object.freeze({
        minX: position.x - 2.4,
        maxX: position.x + 2.4,
        minZ: position.z - 1.65,
        maxZ: position.z + 2.0
    });

    return {
        root,
        interaction,
        footprint
    };
}
