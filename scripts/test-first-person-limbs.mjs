import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFirstPersonLimbs } from '../src/player/first-person-limbs.js';
const player = new THREE.Group(), avatar = new THREE.Group(), rig = new THREE.Group();
player.add(avatar); avatar.add(rig); rig.name = 'Walk Rig';
for (const name of ['Left Hip','Right Hip','Left Shoulder','Right Shoulder']) {
    const joint = new THREE.Group(); joint.name = name;
    joint.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
    rig.add(joint);
}
const system = createFirstPersonLimbs(player, avatar);
const root = player.getObjectByName('First Person Limbs');
assert.equal(root.visible, false);
assert.equal(root.children.length, 4);
rig.children[0].rotation.x = 0.3;
rig.children[2].rotation.x = 0.2;
rig.position.y = 0.04;
system.update(true, 1.2);
assert.equal(root.visible, true);
assert.equal(root.rotation.y, 1.2);
assert.equal(root.position.y, 0.04);
assert.equal(root.children[0].rotation.x, 0.3);
assert.ok(Math.abs(root.children[2].rotation.x + 0.72) < 1e-9);
assert.equal(rig.children[2].rotation.x, 0.2);
for (let i=0;i<4;i++) {
    const mesh = root.children[i].children[0];
    assert.equal(mesh.geometry, rig.children[i].children[0].geometry);
    assert.equal(mesh.material, rig.children[i].children[0].material);
    assert.equal(mesh.layers.mask, 2);
    assert.equal(mesh.castShadow, false);
}
system.update(false, 0);
assert.equal(root.visible, false);
console.log('First-person limb isolation, shared geometry, yaw and animation synchronization: PASS');
