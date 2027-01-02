import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {getGardenMaterial} from './materials.js';

// Reserve feed and bedding stacks along quiet fence lines, away from rest routes.
const stacks={
    6:[[6.9,10.38]],
    8:[[-9.53,-7.3]],
    9:[[-5.6,9.9],[6.4,9.85]],
    10:[[5.5,9.9]],
    11:[[-5.85,9.84],[6.3,9.84]],
    12:[[-6.55,9.85],[6.45,9.8]]
};
const bale=new RoundedBoxGeometry(1.46,.89,1.04,1,.092);
const strap=new RoundedBoxGeometry(.071,.905,1.057,1,.025);
export function addHaystacks(farm){
    const locations=stacks[farm.id];
    if(!locations)return;
    const straw=new THREE.InstancedMesh(bale,getGardenMaterial(0xffcc5a,'straw'),locations.length*3);
    const cord=new THREE.InstancedMesh(strap,getGardenMaterial(0xa16b35,'leather'),locations.length*6);
    straw.name='Stacked hay';
    cord.name='Bale ties';
    const dummy=new THREE.Object3D();
    const obstacles=[...farm.obstacles];
    let i=0;
    for(const [x,z] of locations){
        const cx=x+farm.tile.x,cz=z+farm.tile.z;
        obstacles.push({id:'hay-stack-'+i,minX:cx-1.55,maxX:cx+1.55,minZ:cz-.63,maxZ:cz+.63});
        for(const j of [-1,1,0]){
            const angle=j?.035*j:-.105;
            const bx=x+.752*j,by=j?.55:1.44;
            dummy.rotation.y=angle;
            dummy.position.set(bx,by,z);
            dummy.updateMatrix();straw.setMatrixAt(i,dummy.matrix);
            straw.setColorAt(i,new THREE.Color(j===0?0xfffbd2:j===1?0xe9d5b7:0xfce4be));
            for(const side of [-1,1]){
                dummy.position.set(bx+side*.39*Math.cos(angle),by,z-side*.39*Math.sin(angle));
                dummy.updateMatrix();cord.setMatrixAt(2*i+(side+1)/2,dummy.matrix);
            }
            i++;
        }
    }
    farm.garden.group.add(straw,cord);
    farm.obstacles=obstacles;
}
