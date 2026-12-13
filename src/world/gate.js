import { GATE_POST } from './fence-layout.js';
import * as THREE from 'three';
import { getConnectionBetween } from './connections.js';

export function createExpansionGate(
    parent,
    connection = getConnectionBetween(1, 2)
) {
    const root = new THREE.Group();
    root.name = 'Single-panel metal expansion gate';

    root.position.set(
        connection.fromGate.x,
        0,
        connection.fromGate.z
    );

    root.rotation.y = {
        east: 0,
        west: Math.PI,
        north: Math.PI / 2,
        south: -Math.PI / 2
    }[connection.direction];

    parent.add(root);

    const metal = new THREE.MeshLambertMaterial({
        color: 0xaab8bf
    });

    const dark = new THREE.MeshLambertMaterial({
        color: 0x42545b
    });

    const gold = new THREE.MeshLambertMaterial({
        color: 0xffce48
    });

    const half = connection.width / 2;
    const length = connection.width - 0.80;
    const geometry = new THREE.BoxGeometry(1, 1, 1);

    function box(parent, w, h, d, x, y, z, material = metal) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.scale.set(w, h, d);
        mesh.position.set(x, y, z);
        parent.add(mesh);
        return mesh;
    }

    // Permanent metal support posts.
    for (const side of [-1, 1]) {
        box(root, GATE_POST.width, 1.85, GATE_POST.width, 0, 1, side * half, dark);
        box(root, GATE_POST.capWidth, .12, GATE_POST.capWidth, 0, 1.96, side * half);
    }

    // One gate panel, hinged on the negative-Z post.
    const hinge = new THREE.Group();
    hinge.name = 'Single gate pivot';
    hinge.position.z = -half + 0.40;
    root.add(hinge);

    // Two visible hinges.
    for (const y of [.48, 1.48]) {
        box(root, .26, .20, .64, 0, y, -half + .20, dark);
        box(hinge, .20, .16, .36, 0, y, .18, dark);
    }

    const start = .20;
    const end = start + length;
    const center = (start + end) / 2;

    // Horizontal frame.
    for (const y of [.38, 1.66]) {
        box(hinge, .13, .13, length, 0, y, center);
    }

    // Vertical frame and evenly spaced metal bars.
    for (let i = 0; i <= 8; i++) {
        const z = start + length * i / 8;
        box(hinge, .11, 1.28, .11, 0, 1.02, z);
    }

    // Latch on the free end.
    box(hinge, .20, .18, .28, 0, 1.14, end, dark);

    const lock = new THREE.Group();
    lock.name = 'Golden padlock';
    lock.position.set(-.16, 1.02, end - .12);
    hinge.add(lock);

    box(lock, .20, .30, .28, 0, 0, 0, gold);
    box(lock, .09, .20, .09, 0, .22, -.09, metal);
    box(lock, .09, .20, .09, 0, .22, .09, metal);
    box(lock, .09, .09, .26, 0, .32, 0, metal);
    box(lock, .02, .09, .05, -.11, 0, 0, dark);

    let progress = 0;
    let opening = false;

    function pose() {
        const eased = progress * progress * (3 - 2 * progress);
        hinge.rotation.y = eased * Math.PI / 2;
    }

    function open(animate = true) {
        opening = true;
        lock.visible = false;

        if (!animate) {
            progress = 1;
            pose();
        }
    }

    function update(delta) {
        if (!opening || progress >= 1 || !Number.isFinite(delta)) {
            return;
        }

        progress = Math.min(
            1,
            progress + Math.max(0, Math.min(.1, delta)) / 1.2
        );

        if (progress > 1 - 1e-9) progress = 1;

        pose();
    }

    return Object.freeze({
        open,
        update,
        isOpen: () => progress === 1
    });
}
