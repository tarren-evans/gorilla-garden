import * as THREE from 'three';

export const MOVEMENT_SETTINGS = Object.freeze({
    speed: 3.5,
    sprintSpeed: 6.3,
    acceleration: 18,
    deceleration: 24,
    turnResponsiveness: 14,
    maxDelta: 0.05,
    boundaryClearance: 0.7
});

export function createPlayerController(
    player,
    bounds,
    settings = MOVEMENT_SETTINGS,
    collisions = null
) {
    const velocity = new THREE.Vector3();
    const desiredVelocity = new THREE.Vector3();

    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();

    const difference = new THREE.Vector3();

    const up = new THREE.Vector3(0, 1, 0);

    const avatar = player.getObjectByName('Gardener Avatar');

    if (!avatar) {
        throw new Error('Gardener avatar group is missing.');
    }

    const limits = {
        get minX() { return bounds.minX + settings.boundaryClearance; },
        get maxX() { return bounds.maxX - settings.boundaryClearance; },
        get minZ() { return bounds.minZ + settings.boundaryClearance; },
        get maxZ() { return bounds.maxZ - settings.boundaryClearance; }
    };

    function stop() {
        velocity.set(0, 0, 0);
        desiredVelocity.set(0, 0, 0);
    }

    function update(delta, input, camera) {
        if (!Number.isFinite(delta) || delta <= 0) return;

        const dt = Math.min(delta, settings.maxDelta);

        let x = Number.isFinite(input.x) ? input.x : 0;
        let y = Number.isFinite(input.y) ? input.y : 0;

        const inputLength = Math.hypot(x, y);

        if (inputLength > 1) {
            x /= inputLength;
            y /= inputLength;
        }

        camera.getWorldDirection(forward);

        forward.y = 0;

        if (forward.lengthSq() < 0.000001) {
            forward.set(0, 0, -1);
        }

        forward.normalize();

        right.crossVectors(forward, up).normalize();

        desiredVelocity
            .copy(right)
            .multiplyScalar(x)
            .addScaledVector(forward, y)
            .multiplyScalar(input.sprint ? settings.sprintSpeed ?? settings.speed : settings.speed);

        const moving = desiredVelocity.lengthSq() > 0.000001;

        const rate = moving
            ? settings.acceleration
            : settings.deceleration;

        difference.subVectors(desiredVelocity, velocity);

        // Keep stopping distance short around beds and gates after a sprint.
        const ratio = Math.max(1, velocity.length() / settings.speed);
        const braking = !moving || desiredVelocity.dot(velocity) < velocity.lengthSq();
        const maxChange = rate * dt * (braking ? ratio * ratio : 1);

        if (difference.length() > maxChange) {
            difference.setLength(maxChange);
        }

        velocity.add(difference);

        if (velocity.lengthSq() < 0.000001) {
            velocity.set(0, 0, 0);
        }

        const nextX = player.position.x + velocity.x * dt;
        const nextZ = player.position.z + velocity.z * dt;

        if (collisions) {
            const result = collisions.move(
                player.position.x,
                player.position.z,
                velocity.x * dt,
                velocity.z * dt,
                limits
            );

            player.position.x = result.x;
            player.position.z = result.z;

            if (result.blockedX) velocity.x = 0;
            if (result.blockedZ) velocity.z = 0;
        } else {
            player.position.x = THREE.MathUtils.clamp(
                nextX,
                limits.minX,
                limits.maxX
            );

            player.position.z = THREE.MathUtils.clamp(
                nextZ,
                limits.minZ,
                limits.maxZ
            );

            if (player.position.x !== nextX) velocity.x = 0;
            if (player.position.z !== nextZ) velocity.z = 0;
        }

        if (moving) {
            const targetAngle = Math.atan2(
                desiredVelocity.x,
                desiredVelocity.z
            );

            const angleDifference = Math.atan2(
                Math.sin(targetAngle - avatar.rotation.y),
                Math.cos(targetAngle - avatar.rotation.y)
            );

            const blend = 1 - Math.exp(
                -settings.turnResponsiveness * dt
            );

            avatar.rotation.y += angleDifference * blend;
        }
    }

    function getSpeed() {
        return velocity.length();
    }

    return {
        update,
        stop,
        getSpeed,
        limits: Object.freeze(limits)
    };
}