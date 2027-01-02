import * as THREE from 'three';

export const WALK_SETTINGS = Object.freeze({
    referenceSpeed: 3.5,
    strideLength: 1.65,
    legSwing: 0.48,
    armSwing: 0.38,
    bodyBounce: 0.045,
    blendResponsiveness: 14,
    maxDelta: 0.05,
    movementThreshold: 0.025
});

export function createPlayerAnimation(
    player,
    avatar,
    settings = WALK_SETTINGS
) {
    if (!player?.isGroup || !avatar?.isGroup ||
        avatar.parent !== player) {
        throw new Error('Invalid gardener animation hierarchy.');
    }

    if (avatar.getObjectByName('Walk Rig')) {
        throw new Error('Gardener animation already initialized.');
    }

    const meshes = avatar.children.filter(
        object => object.isMesh
    );

    if (meshes.length !== 18) {
        throw new Error('Unexpected gardener mesh count.');
    }

    function findMesh(x, y, z) {
        const matches = meshes.filter(mesh =>
            Math.abs(mesh.position.x - x) < 0.000001 &&
            Math.abs(mesh.position.y - y) < 0.000001 &&
            Math.abs(mesh.position.z - z) < 0.000001
        );

        if (matches.length !== 1) {
            throw new Error(
                `Invalid limb anchor: ${x},${y},${z}`
            );
        }

        return matches[0];
    }

    // Resolve all limb references before changing hierarchy.
    const leftLegMeshes = [
        findMesh(-0.2, 0.43, 0),
        findMesh(-0.2, 0.1, 0.05)
    ];

    const rightLegMeshes = [
        findMesh(0.2, 0.43, 0),
        findMesh(0.2, 0.1, 0.05)
    ];

    const leftArmMeshes = [
        findMesh(-0.53, 1.07, 0),
        findMesh(-0.53, 0.68, 0)
    ];

    const rightArmMeshes = [
        findMesh(0.53, 1.07, 0),
        findMesh(0.53, 0.68, 0)
    ];

    const rig = new THREE.Group();
    rig.name = 'Walk Rig';
    avatar.add(rig);

    for (const mesh of meshes) {
        rig.add(mesh);
    }

    function pivot(name, x, y, z, parts) {
        const joint = new THREE.Group();

        joint.name = name;
        joint.position.set(x, y, z);

        rig.add(joint);

        for (const part of parts) {
            joint.add(part);
            part.position.sub(joint.position);
        }

        return joint;
    }

    const leftLeg = pivot(
        'Left Hip', -0.2, 0.67, 0, leftLegMeshes
    );

    const rightLeg = pivot(
        'Right Hip', 0.2, 0.67, 0, rightLegMeshes
    );

    const leftArm = pivot(
        'Left Shoulder', -0.53, 1.34, 0, leftArmMeshes
    );

    const rightArm = pivot(
        'Right Shoulder', 0.53, 1.34, 0, rightArmMeshes
    );

    let previousX = player.position.x;
    let previousZ = player.position.z;
    let phase = 0;
    let blend = 0;
    let run = 0;

    function reset() {
        previousX = player.position.x;
        previousZ = player.position.z;

        phase = 0;
        blend = 0;
        run = 0;
        rig.rotation.x = 0;

        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        leftArm.rotation.x = 0;
        rightArm.rotation.x = 0;

        rig.position.y = 0;
    }

    function update(delta) {
        if (!Number.isFinite(delta) || delta <= 0) {
            previousX = player.position.x;
            previousZ = player.position.z;
            return;
        }

        const dt = Math.min(delta, settings.maxDelta);

        const distance = Math.hypot(
            player.position.x - previousX,
            player.position.z - previousZ
        );

        previousX = player.position.x;
        previousZ = player.position.z;

        const speed = distance / dt;

        const moving = speed > settings.movementThreshold;

        const target = moving
            ? Math.min(1, speed / settings.referenceSpeed)
            : 0;

        const smoothing = 1 - Math.exp(
            -settings.blendResponsiveness * dt
        );

        blend += (target - blend) * smoothing;
        const running = THREE.MathUtils.smoothstep(speed / settings.referenceSpeed, 1, 1.8);
        run += (running - run) * smoothing;
        rig.rotation.x = run * .085;

        if (moving) {
            phase = (
                phase +
                distance / (settings.strideLength * (1 + .5 * run)) *
                Math.PI * 2
            ) % (Math.PI * 2);
        }

        if (!moving && blend < 0.001) {
            reset();
            return;
        }

        const swing = Math.sin(phase) * blend * (1 + .35 * run);

        leftLeg.rotation.x = swing * settings.legSwing;
        rightLeg.rotation.x = -swing * settings.legSwing;

        leftArm.rotation.x = -swing * settings.armSwing;
        rightArm.rotation.x = swing * settings.armSwing;

        rig.position.y =
            Math.abs(Math.sin(phase)) *
            settings.bodyBounce *
            blend;
    }

    return Object.freeze({
        update,
        reset
    });
}