import * as THREE from 'three';
import { getGardenMaterial } from './materials.js';
import { vegetationLayout } from './countryside-vegetation-layout.js';

export function createCountrysideVegetation(parent) {
    const points=vegetationLayout(), group=new THREE.Group();
    group.name='Countryside woodland and vegetation';
    const dummy=new THREE.Object3D();
    function batch(kind,geometry,material,offset,height,width) {
        const selected=points.filter(p=>p.kind===kind);
        if(!selected.length) { geometry.dispose(); return; }
        const mesh=new THREE.InstancedMesh(geometry,material,selected.length);
        selected.forEach((p,i)=>{
            dummy.position.set(p.x,p.y+offset*p.scale,p.z);
            dummy.rotation.set(0,p.angle,0);
            dummy.scale.set(width*p.scale,height*p.scale,width*p.scale);
            dummy.updateMatrix(); mesh.setMatrixAt(i,dummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate=true; mesh.computeBoundingSphere();
        group.add(mesh);
    }
    const bark=getGardenMaterial(0x886044,'bark');
    const leaf=getGardenMaterial(0x639b45,'canopy');
    const pine=getGardenMaterial(0x3f7950,'canopy');
    batch('deciduous',new THREE.CylinderGeometry(.13,.23,1,6),bark,1.15,2.6,1);
    batch('deciduous',new THREE.IcosahedronGeometry(1,1),leaf,2.8,1.45,1.25);
    batch('pine',new THREE.CylinderGeometry(.12,.2,1,6),bark,.9,2,1);
    batch('pine',new THREE.ConeGeometry(1,1,7),pine,2.0,2.7,1.15);
    batch('pine',new THREE.ConeGeometry(1,1,7),pine,3.0,2.3,.8);
    batch('bush',new THREE.IcosahedronGeometry(1,0),leaf,.38,.65,.85);
    batch('flowers',new THREE.IcosahedronGeometry(1,0),getGardenMaterial(0xf4d36c),.22,.25,.35);
    parent.add(group); return group;
}
