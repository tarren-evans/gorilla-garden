import assert from 'node:assert/strict';
import {Group, Vector3, PerspectiveCamera} from 'three';
import {dressGardener,applyFarmerStyle} from '../src/world/gardener.js';
import {createPlayerAnimation} from '../src/player/animation.js';
import {createFirstPersonLimbs} from '../src/player/first-person-limbs.js';
import {LOOK_SETTINGS} from '../src/data/preferences.js';

const player=new Group(), avatar=new Group();
player.position.set(13,.1,-24);
player.add(avatar);
dressGardener(avatar);
createPlayerAnimation(player,avatar);
const limbs=createFirstPersonLimbs(player,avatar);
const root=player.getObjectByName('First Person Limbs');
assert.equal(root.visible,false);
assert.deepEqual(root.children.map(c=>c.name),['Left Shoulder','Right Shoulder']);
const v=new Vector3();
for(const style of ['classic','daisy']){
    applyFarmerStyle(player,style);
    for(const aspect of [.56,4/3,16/9,2.2]){
        const camera=new PerspectiveCamera(LOOK_SETTINGS.fieldOfView,aspect,.08,150);
        camera.position.copy(player.position);
        camera.position.y+=1.85;
        for(const yaw of [0,2.5]) for(const swing of [-.38,.38]){
            const shoulder=avatar.getObjectByName('Left Shoulder');
            shoulder.rotation.x=swing;
            avatar.getObjectByName('Right Shoulder').rotation.x=-swing;
            let previous=Infinity;
            for(const pitch of [0,-.14,-.32,-.56,-1.15]){
                camera.rotation.set(pitch,yaw,0,'YXZ');
                camera.updateMatrixWorld();
                limbs.update(true,camera,pitch);
                player.updateMatrixWorld(true);
                assert.equal(root.visible,pitch>-.56);
                assert.equal(shoulder.rotation.x,swing);
                if(!root.visible)continue;
                let top=-Infinity;
                root.traverseVisible(mesh=>{
                    if(!mesh.isMesh)return;
                    assert.equal(mesh.layers.mask,2);
                    assert.equal(mesh.castShadow,false);
                    const pos=mesh.geometry.attributes.position;
                    for(let i=0;i<pos.count;i++){
                        v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).project(camera);
                        if(Math.abs(v.x)>1)continue;
                        top=Math.max(top,v.y);
                        if(v.y>=-1)assert.ok(Math.abs(v.x)>.22);
                    }
                });
                assert.ok(top<=previous+.00001 && top<-.55, String(top));
                if(pitch>=-.14)assert.ok(top>-1);
                previous=top;
            }
            limbs.update(true,camera,0);
            limbs.update(false,camera,0);
            assert.equal(root.visible,false);
        }
    }
}
console.log('Both farmers, clear planting view, gait and overhead isolation PASS');
