import * as THREE from 'three';

// Camera-facing presentation only; the original walking rig remains authoritative.
export function createFirstPersonLimbs(player, avatar) {
    const rig = avatar.getObjectByName('Walk Rig');
    if (!rig) throw new Error('Missing walking rig');
    const root = new THREE.Group();
    root.name = 'First Person Limbs';
    root.visible = false;
    const pairs = ['Left Hip', 'Right Hip', 'Left Shoulder', 'Right Shoulder'].map(name => {
        const source = rig.getObjectByName(name);
        if (!source) throw new Error(`Missing limb: ${name}`);
        const limb = source.clone(true);
        const arm = name.endsWith('Shoulder');
        limb.position.z += 0.24;
        if (arm) {
            limb.position.x *= 0.76;
            limb.position.y += 0.10;
        }
        limb.traverse(object => {
            object.layers.set(1);
            if (object.isMesh) object.castShadow = false;
        });
        root.add(limb);
        return { source, limb, arm };
    });
    root.layers.set(1);
    player.add(root);
    function update(active, yaw) {
        root.visible = active;
        if (!active) return;
        root.rotation.y = yaw;
        root.position.y = rig.position.y;
        for (const { source, limb, arm } of pairs) {
            limb.rotation.x = source.rotation.x * (arm ? 0.65 : 1) - (arm ? 0.85 : 0);
        }
    }
    return Object.freeze({ update });
}
