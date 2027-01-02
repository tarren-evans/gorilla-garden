import {contactShade} from './contact-shade.js';
import {dressGardener} from './gardener.js';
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
    const stream=new THREE.Mesh(new THREE.CylinderGeometry(.04,.065,.48,8),getGardenMaterial(0x59caff,'water'));
    stream.position.set(0,.43,1.055);
    const basin=new THREE.Mesh(new THREE.CylinderGeometry(.367,.32,.16,12),getGardenMaterial(0x865d39,'wood'));
    basin.position.set(0,.13,.765);
    const ripple=new THREE.Mesh(new THREE.CircleGeometry(.338,16),stream.material);
    ripple.rotation.x=-Math.PI/2;ripple.position.set(0,.218,.765);
    water.add(basin,ripple,stream);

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
    const trunk=new THREE.CylinderGeometry(.18,.325,2.65,8);
    const branch=new THREE.CylinderGeometry(.085,.16,1.44,7);
    const crown=new THREE.IcosahedronGeometry(1,1);

    for (const [x, z] of [
        [-treeX, -treeZ],
        [treeX, -treeZ],
        [-treeX, treeZ],
        [treeX, treeZ]
    ]) {
        const tree = group('Tree', x, z);

        function limb(geometry,color,x,y,z){
            const node=new THREE.Mesh(geometry,material(color));
            node.position.set(x,y,z);tree.add(node);return node;
        }
        limb(trunk,0x946038,0,1.325,0);
        for(const side of [-1,1]){
            limb(branch,0x946038,side*.4,2.05,0).rotation.z=-side*.69;
        }
        for(let i=0;i<4;i++){
            const a=i*1.57+trees.length*.9;
            limb(crown,i%2?0x459b42:0x68bd48,.71*Math.cos(a),2.75+i*.17,.71*Math.sin(a))
                .scale.set(1.03,.95,1.03);
        }
        limb(crown,0x82d259,.11,3.92,0).scale.set(1.14,1,1.08);

        trees.push(tree);
    }

    const flowers = [];
    const gem = new THREE.IcosahedronGeometry(1,0);
    const blooms = new Map();
    function petal(parent,color,x,y,z,w,h,d,tilt=0){
        if(!blooms.has(color))blooms.set(color,new THREE.InstancedMesh(gem,material(color),54));
        const batch=blooms.get(color);
        if(!batch.parent){root.add(batch);batch.count=0;}
        const bud=new THREE.Object3D();
        bud.position.set(parent.position.x+x,parent.position.y+y,parent.position.z+z);
        bud.rotation.z=tilt;bud.scale.set(w,h,d);bud.updateMatrix();
        batch.setMatrixAt(batch.count++,bud.matrix);
    }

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
        [10.5, -2.5]
    ]) {
        const cluster = group('Flowers', x, z);

        for (let i = 0; i < 3; i++) {
            const offset = (i - 1) * 0.32;

            const h=i===1?.65:.49,z=i===1?-.14:.07;
            petal(cluster,0x348f40,offset,h/2,z,.033,h*.59,.033);
            for(const side of [-1,1])petal(cluster,0x348f40,offset+side*.082,.23,z,.084,.19,.072,-side*.83);
            for(let j=0;j<5;j++){
                const a=j*Math.PI*.4+i;
                petal(cluster,flowerColors[i],offset+.114*Math.cos(a),h+.059*Math.sin(a),z+.103*Math.sin(a),.107,.071,.098);
            }
            petal(cluster,0xffa52b,offset,h+.045,z+.036,.093,.083,.088);
        }

        flowers.push(cluster);
    }

    // Gardener and camera anchor.
    const player = group(
        'Gardener',
        garden.spawn.x,
        garden.spawn.z
    );

    const avatar = new THREE.Group();
    avatar.name = 'Gardener Avatar';
    player.add(avatar);

    dressGardener(avatar);

    contactShade(player,1.85,1.46);

    return {
        root,
        stations,
        trees,
        flowers,
        player,
        avatar
    };
}
