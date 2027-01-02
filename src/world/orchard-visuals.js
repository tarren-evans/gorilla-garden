import * as THREE from 'three';
import { getGardenMaterial } from './materials.js';
import { orchardVisualState } from '../gameplay/orchard-visual-state.js';
import { ORCHARD_CROP_DEFINITIONS } from '../data/orchard-crops.js';

const box = new THREE.BoxGeometry(1,1,1);
const trunkShape=new THREE.CylinderGeometry(.36,.5,1,8);
const foliageShape = new THREE.DodecahedronGeometry(1,0);
const fruitShape = new THREE.SphereGeometry(1,8,6);

export function createOrchardVisual(plot) {
    if (!Object.hasOwn(ORCHARD_CROP_DEFINITIONS,plot.cropType)) throw new Error('Invalid orchard crop');
    const pear = plot.cropType === 'pear', crop = ORCHARD_CROP_DEFINITIONS[plot.cropType];
    const root = new THREE.Group();
    root.name = plot.id + '-tree';
    root.position.y = .42;
    plot.group.add(root);
    const tree = new THREE.Group(), wet = new THREE.Group();
    root.add(tree,wet);
    const parts = {};
    for (const name of ['wood','canopy','flowers','unripe','ripe']) {
        parts[name] = new THREE.Group();
        parts[name].name = name;
        tree.add(parts[name]);
    }
    function mesh(parent,geometry,color,surface,x,y,z,w,h,d) {
        const m = new THREE.Mesh(geometry,getGardenMaterial(color,surface));
        m.position.set(x,y,z); m.scale.set(w,h,d); parent.add(m);
        return m;
    }
    mesh(wet,box,0x50321e,'wetSoil',0,.002,0,2.38,.015,2.38);
    mesh(parts.wood,trunkShape,0x8b5837,'bark',0,.97,0,.37,1.94,.37);
    for (let i=0;i<4;i++) {
        const a=i*Math.PI/2, dx=Math.cos(a), dz=Math.sin(a);
        const branch=mesh(parts.wood,trunkShape,0x96613c,'bark',dx*.29,1.53,dz*.29,.18,.89,.18);
        branch.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx*.8,1,dz*.8).normalize());
    }
    const palette=pear?[0x588c35,0x80a944,0x9ac653]:[0x367d38,0x509e3e,0x76b74a];
    for (let i=0;i<5;i++) {
        const a=i*Math.PI*2/5;
        const m=mesh(parts.canopy,foliageShape,palette[i%3],'canopy',
            Math.cos(a)*.72,2.17+(i%2)*.12,Math.sin(a)*.72,.79,.80,.79);
        m.rotation.y=a;
    }
    mesh(parts.canopy,foliageShape,palette[1],'canopy',0,2.77+(pear?.20:0),0,.99,pear?1.02:.74,.99);
    for (let i=0;i<crop.yieldPerHarvest;i++) {
        const a=i*Math.PI*2/crop.yieldPerHarvest+Math.PI/4;
        const x=Math.cos(a)*1.43,z=Math.sin(a)*1.43,y=2.06+(i%2)*.30;
        for (let j=0;j<5;j++) {
            const angle=j*Math.PI*2/5;
            mesh(parts.flowers,fruitShape,pear?0xfff7ec:0xffc7dc,'petal',
                x+Math.cos(angle)*.085,y+Math.sin(angle)*.085,z,.067,.065,.055);
        }
        mesh(parts.flowers,fruitShape,0xeac84e,null,x,y,z+.035,.05,.05,.05);
        mesh(parts.unripe,fruitShape,0x93bb50,'fruit',x,y,z,.105,.13,.105);
        const unit=new THREE.Group(); unit.name='fruit-'+(i+1); parts.ripe.add(unit);
        unit.position.set(x,y,z);
        mesh(unit,fruitShape,pear?0xb8d45d:0xd93832,'fruit',0,0,0,.21,pear?.22:.20,.20);
        if (pear) mesh(unit,fruitShape,0xb8d45d,'fruit',0,.19,0,.13,.17,.13);
        mesh(unit,box,0x69472d,'wood',0,pear?.36:.21,0,.05,.12,.05);
        const leaf=mesh(unit,fruitShape,0x4b943d,'leaf',.09,pear?.34:.23,0,.105,.035,.055);
        leaf.rotation.z=.3;
    }
    let previous='';
    function update(state) {
        const v=orchardVisualState(state), key=JSON.stringify(v);
        if (key===previous) return false;
        previous=key;
        tree.visible=v.tree; wet.visible=v.wet; tree.scale.setScalar(v.scale);
        parts.flowers.visible=v.flowers; parts.unripe.visible=v.unripe; parts.ripe.visible=v.ripe;
        return true;
    }
    update(null);
    return {root,tree,wet,parts,update};
}
