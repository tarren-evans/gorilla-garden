import * as THREE from 'three';

export const EFFECT_SETTINGS = Object.freeze({
    capacity: 96,
    waterCount: 18,
    splashCount: 12,
    soilCount: 10,
    celebrationCount: 20,
    waterDuration: 0.85,
    harvestDuration: 0.85
});

export function createFarmingEffects(parent) {
    const root = new THREE.Group();
    root.name = 'Farming Effects';
    parent.add(root);

    const geometry = new THREE.BoxGeometry(1, 1, 1);

    const materials = {
        water: new THREE.MeshBasicMaterial({
            color: 0x59caff
        }),
        splash: new THREE.MeshBasicMaterial({
            color: 0xa5eaff
        }),
        soil: new THREE.MeshBasicMaterial({
            color: 0xa47748
        }),
        gold: new THREE.MeshBasicMaterial({
            color: 0xffdc54
        }),
        tomato: new THREE.MeshLambertMaterial({color: 0xd94332}),
        goldenCarrot: new THREE.MeshLambertMaterial({color: 0xffd447}),
        carrot: new THREE.MeshLambertMaterial({
            color: 0xf28a26
        }),
        leaf: new THREE.MeshLambertMaterial({
            color: 0x43a83e
        })
    };

    const particles = [];
    const harvests = [];
    const capacity = EFFECT_SETTINGS.capacity;

    for (let i = 0; i < capacity; i++) {
        const mesh = new THREE.Mesh(
            geometry,
            materials.water
        );

        mesh.visible = false;
        mesh.castShadow = false;
        mesh.receiveShadow = false;

        root.add(mesh);

        particles.push({
            mesh,
            active: false,
            kind: '',
            age: 0,
            duration: 1,
            delay: 0,
            start: new THREE.Vector3(),
            end: new THREE.Vector3(),
            height: 0,
            size: 0
        });
    }

    // A small reusable pool of harvested carrot models.
    for (let i = 0; i < 9; i++) {
        const model = new THREE.Group();
        model.name = 'Harvest animation';
        const carrot = new THREE.Group();
        const lettuce = new THREE.Group();
        const tomato = new THREE.Group();
        model.add(carrot, lettuce, tomato);
        function piece(parent, mat, w,h,d,x,y,z,angle=0) {
            const mesh = new THREE.Mesh(geometry, mat);
            mesh.scale.set(w,h,d); mesh.position.set(x,y,z); mesh.rotation.y=angle;
            parent.add(mesh);
        }
        piece(lettuce, materials.leaf,.48,.36,.48,0,.1,0);
        for(let j=0;j<8;j++) {
            const a=j*Math.PI/4;
            piece(lettuce,materials.leaf,.32,.18,.45,Math.sin(a)*.23,.02,Math.cos(a)*.23,a);
        }
        piece(tomato,materials.tomato,.52,.48,.52,0,0,0);
        piece(tomato,materials.leaf,.25,.06,.25,0,.25,0);

        const body = new THREE.Mesh(
            geometry,
            materials.carrot
        );

        body.scale.set(0.38, 0.68, 0.38);
        carrot.add(body);

        for (const angle of [-0.45, 0, 0.45]) {
            const leaf = new THREE.Mesh(
                geometry,
                materials.leaf
            );

            leaf.scale.set(0.15, 0.48, 0.13);
            leaf.position.set(
                angle * 0.25,
                0.52,
                0
            );

            leaf.rotation.z = -angle;
            carrot.add(leaf);
        }

        model.visible = false;
        root.add(model);

        harvests.push({
            model, carrot, lettuce, tomato, body,
            active: false,
            age: 0,
            origin: new THREE.Vector3()
        });
    }

    function spawn({
        kind,
        start,
        end,
        height,
        duration,
        delay = 0,
        size
    }) {
        const particle = particles.find(p => !p.active);

        // Drop excess visual particles rather than grow the pool.
        if (!particle) return false;

        particle.active = true;
        particle.kind = kind;
        particle.age = 0;
        particle.duration = duration;
        particle.delay = delay;
        particle.height = height;
        particle.size = size;

        particle.start.copy(start);
        particle.end.copy(end);

        particle.mesh.material = materials[kind];
        particle.mesh.position.copy(start);
        particle.mesh.rotation.set(0, 0, 0);
        particle.mesh.scale.setScalar(size);
        particle.mesh.visible = delay <= 0;

        return true;
    }

    function groundPoint(x, z) {
        return new THREE.Vector3(x, 0.46, z);
    }

    function burst(x, z, kind, count, radius, height) {
        const start = groundPoint(x, z);

        for (let i = 0; i < count; i++) {
            const angle = i / count * Math.PI * 2;
            const distance = radius * (
                0.55 + Math.random() * 0.45
            );

            const end = new THREE.Vector3(
                x + Math.cos(angle) * distance,
                0.46,
                z + Math.sin(angle) * distance
            );

            spawn({
                kind,
                start,
                end,
                height: height * (
                    0.65 + Math.random() * 0.35
                ),
                duration: 0.4 + Math.random() * 0.25,
                size: kind === 'soil' ? 0.10 : 0.08
            });
        }
    }

    function plant(x, z) {
        burst(
            x, z, 'soil',
            EFFECT_SETTINGS.soilCount,
            0.75, 0.55
        );
    }

    function water(playerPosition, x, z) {
        const dx = x - playerPosition.x;
        const dz = z - playerPosition.z;
        const distance = Math.hypot(dx, dz) || 1;

        const start = new THREE.Vector3(
            playerPosition.x + dx / distance * 0.7,
            playerPosition.y + 1.15,
            playerPosition.z + dz / distance * 0.7
        );

        for (
            let i = 0;
            i < EFFECT_SETTINGS.waterCount;
            i++
        ) {
            const end = groundPoint(
                x + (Math.random() - 0.5) * 1.35,
                z + (Math.random() - 0.5) * 1.35
            );

            spawn({
                kind: 'water',
                start,
                end,
                height: 0.55 + Math.random() * 0.35,
                duration: EFFECT_SETTINGS.waterDuration,
                delay: i * 0.018,
                size: 0.09 + Math.random() * 0.045
            });
        }
    }

    function harvest(x, z, crop = 'carrot') {
        const entry = harvests.find(item => !item.active);

        if (entry) {
            entry.carrot.visible = crop === 'carrot' || crop === 'goldenCarrot';
            entry.body.material = crop === 'goldenCarrot' ? materials.goldenCarrot : materials.carrot;
            entry.lettuce.visible = crop === 'lettuce';
            entry.tomato.visible = crop === 'tomato';
            entry.active = true;
            entry.age = 0;
            entry.origin.set(x, 0.72, z);

            entry.model.position.copy(entry.origin);
            entry.model.rotation.set(0, 0, 0);
            entry.model.scale.setScalar(1);
            entry.model.visible = true;
        }

        burst(x, z, 'soil', 6, 0.6, 0.4);
    }

    function celebrate(x, z) {
        const start = new THREE.Vector3(x, 1.1, z);

        for (
            let i = 0;
            i < EFFECT_SETTINGS.celebrationCount;
            i++
        ) {
            const angle = i /
                EFFECT_SETTINGS.celebrationCount *
                Math.PI * 2;

            const end = new THREE.Vector3(
                x + Math.cos(angle) * 1.6,
                0.6,
                z + Math.sin(angle) * 1.6
            );

            spawn({
                kind: 'gold',
                start,
                end,
                height: 1.5 + Math.random() * 0.8,
                duration: 1.1,
                delay: i * 0.012,
                size: 0.15
            });
        }
    }

    function update(delta) {
        if (!Number.isFinite(delta) || delta <= 0) {
            return;
        }

        const dt = Math.min(delta, 0.1);

        // Queue impacts so newly spawned splashes are not
        // updated during the same particle iteration.
        const impacts = [];

        for (const particle of particles) {
            if (!particle.active) continue;

            particle.age += dt;

            const elapsed = particle.age - particle.delay;

            if (elapsed < 0) continue;

            const t = Math.min(
                1,
                elapsed / particle.duration
            );

            particle.mesh.visible = true;

            particle.mesh.position.lerpVectors(
                particle.start,
                particle.end,
                t
            );

            particle.mesh.position.y +=
                4 * particle.height * t * (1 - t);

            particle.mesh.rotation.x += dt * 3;
            particle.mesh.rotation.z += dt * 4;

            const fade = t > 0.7
                ? Math.max(0, (1 - t) / 0.3)
                : 1;

            particle.mesh.scale.setScalar(
                particle.size * fade
            );

            if (t >= 1) {
                if (particle.kind === 'water') {
                    impacts.push({
                        x: particle.end.x,
                        z: particle.end.z
                    });
                }

                particle.active = false;
                particle.mesh.visible = false;
            }
        }

        for (const impact of impacts) {
            burst(
                impact.x,
                impact.z,
                'splash',
                2,
                0.28,
                0.22
            );
        }

        for (const entry of harvests) {
            if (!entry.active) continue;

            entry.age += dt;

            const t = Math.min(
                1,
                entry.age /
                    EFFECT_SETTINGS.harvestDuration
            );

            entry.model.position.copy(entry.origin);
            entry.model.position.y +=
                Math.sin(t * Math.PI / 2) * 1.35;

            entry.model.rotation.y = t * Math.PI * 2;

            entry.model.scale.setScalar(
                t < 0.65
                    ? 1
                    : Math.max(0, (1 - t) / 0.35)
            );

            if (t >= 1) {
                entry.active = false;
                entry.model.visible = false;
            }
        }
    }

    function getStats() {
        return {
            capacity,
            activeParticles: particles.filter(
                particle => particle.active
            ).length,
            activeHarvests: harvests.filter(
                entry => entry.active
            ).length
        };
    }

    return Object.freeze({
        plant,
        water,
        harvest,
        celebrate,
        update,
        getStats
    });
}