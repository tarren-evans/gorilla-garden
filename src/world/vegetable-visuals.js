import * as THREE from 'three';
import { getGardenMaterial } from './materials.js';
import { CROP_STAGES, getCropVisualState } from '../gameplay/crop-visual-state.js';

// Shared unit geometry and palette; stage changes allocate no meshes.
const geometry = new THREE.BoxGeometry(1, 1, 1);
const round=new THREE.SphereGeometry(.5,10,7),vine=new THREE.CylinderGeometry(.42,.52,1,7);
const leafColors = new Set([0x9ed45a,0x579d38,0x73b947,0x8dc94c,0x367c38,0x559c3b,0x438536]);
function material(color) {
    return getGardenMaterial(color, color === 0x50321e ? 'wetSoil' : leafColors.has(color) ? 'leaf' : color===0xd94332 ? 'fruit' : null);
}
const stages = CROP_STAGES;

export function createVegetableVisual(plot) {
    if (!['lettuce', 'tomato'].includes(plot.cropType)) throw new Error('Invalid vegetable crop');
    const root = new THREE.Group();
    root.name = `${plot.id}-crop`;
    root.position.y = 0.41;
    plot.group.add(root);
    const wetSoil = new THREE.Mesh(geometry, material(0x50321e));
    wetSoil.name = 'Watered soil';
    wetSoil.scale.set(2.38, 0.015, 2.38);
    wetSoil.position.y = 0.419;
    plot.group.add(wetSoil);
    const layers = stages.map(stage => {
        const group = new THREE.Group();
        group.name = stage;
        root.add(group);
        return group;
    });
    function box(stage, w, h, d, color, x, y, z, rotation = 0) {
        const mesh = new THREE.Mesh(color===0x367c38?vine:round, material(color));
        mesh.scale.set(w, h, d);
        mesh.position.set(x, y, z);
        mesh.rotation.y = rotation;
        if(plot.cropType==='lettuce'&&d>w)mesh.rotation.x=-.43;
        if(color===0x559c3b)mesh.rotation.z=rotation;
        layers[stage].add(mesh);
    }
    box(1, .13, .06, .13, 0xc6a46b, 0, .03, 0);
    for (let stage = 2; stage <= 4; stage++) {
        if (plot.cropType === 'lettuce') {
            const s = [0, 0, .34, .65, 1][stage];
            box(stage, .48*s, .36*s, .48*s, 0x9ed45a, 0, .18*s, 0);
            for (let i = 0; i < 8; i++) {
                const a = i * Math.PI / 4;
                box(stage, .46*s, .17*s, .68*s, i%2 ? 0x579d38 : 0x73b947,
                    Math.sin(a)*.38*s, .15*s, Math.cos(a)*.38*s, a);
                if (stage === 4) box(stage, .32, .22, .42, 0x8dc94c,
                    Math.sin(a)*.23, .31, Math.cos(a)*.23, a);
            }
        } else {
            const h = [0, 0, .35, .95, 1.65][stage];
            // Three vines follow the existing trellis strings; offset slightly forward.
            for (const x of [-.7, 0, .7]) {
                box(stage, .09, h, .09, 0x367c38, x, h/2, .12);
                for (let i = 0; i < stage-1; i++) {
                    const y = h*(i+1)/stage;
                    const side = i%2 ? -1 : 1;
                    box(stage, .36, .09, .23, 0x559c3b, x+side*.16, y, .15, side*.35);
                    if (stage === 4) {
                        box(stage, .23, .24, .23, 0xd94332, x+side*.14, y-.12, .29);
                        box(stage, .13, .04, .13, 0x438536, x+side*.14, y+.02, .29);
                    }
                }
            }
        }
    }
    let current = null;
    function setStage(stage) {
        const appearance = getCropVisualState(stage);
        const index = appearance.index;
        if (current === stage) return;
        layers.forEach((layer, i) => { layer.visible = i === index; });
        wetSoil.visible = appearance.watered;
        current = stage;
    }
    setStage('empty');
    return Object.freeze({ root, setStage, get stage() { return current; } });
}
