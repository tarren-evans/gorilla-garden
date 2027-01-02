import * as THREE from 'three';

// The separate view model only shares meshes with the walking rig. The camera
// looks down -Z. Keep wrists near the bottom, even on a tall phone screen.
export function createFirstPersonLimbs(player, avatar) {
    const rig = avatar.getObjectByName('Walk Rig');
    if (!rig) throw new Error('Missing walking rig');
    const root = new THREE.Group();
    root.name = 'First Person Limbs';
    root.visible = false;
    root.layers.set(1);
    const arms = ['Left Shoulder', 'Right Shoulder'].map((name, i) => {
        const source = rig.getObjectByName(name);
        if (!source) throw new Error('Missing shoulder');
        const limb = source.clone(true);
        limb.traverse(node => {
            node.layers.set(1);
            node.castShadow = false;
        });
        root.add(limb);
        return {source,limb,side:i===0?-1:1};
    });
    player.add(root);
    function update(active, camera, pitch) {
        const lower = THREE.MathUtils.smoothstep(-pitch, .14, .56);
        root.visible = active && lower < 1;
        if (!root.visible) return;
        root.position.copy(camera.position).sub(player.position);
        root.quaternion.copy(camera.quaternion);
        const halfHeight = .37 * Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
        const scale = .265 * Math.min(1,camera.aspect);
        for (const {source,limb,side} of arms) {
            const swing = source.rotation.x;
            limb.scale.setScalar(scale);
            limb.rotation.set(1.84 + swing*.085, side*.21, 0, 'YXZ');
            limb.position.set(
                side*(halfHeight*camera.aspect*.62 + scale*.14),
                -halfHeight*(.96+.61*lower) - scale*.176 + swing*.011,
                -.37+scale*.62
            );
        }
    }
    return Object.freeze({update});
}
