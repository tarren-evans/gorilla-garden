import * as THREE from 'three';

// Shared soft radial stamp, no shadow maps or lights per character.
const size=48, data=new Uint8Array(size*size*4);
for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const r=Math.hypot(i+.5-size/2,j+.5-size/2)*2/size;
    data[4*(j*size+i)+1]=Math.round(255*Math.max(0,1-r*r)**2);
}
const map=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
map.minFilter=map.magFilter=THREE.LinearFilter;
map.needsUpdate=true;
const material=new THREE.MeshBasicMaterial({
    color:0x25341e,alphaMap:map,transparent:true,opacity:.36,depthWrite:false
});
const plane=new THREE.PlaneGeometry(1,1);
export function contactShade(parent,width,length,height=.035){
    const m=new THREE.Mesh(plane,material);
    m.name='Soft contact';
    m.rotation.x=-Math.PI/2;
    m.scale.set(width,length,1);
    m.position.set(.055,height,-.035);
    m.renderOrder=2;
    parent.add(m);
    return m;
}

const scales={6:[1.4,1.6],7:[1.4,1.9],8:[1.34,1.56],9:[2.35,3],10:[2.25,2.9],11:[2.45,3.7],12:[2.5,3.8]};
export function shadeResidents(farm){
    if(!scales[farm.id])return;
    const residents=[...farm.residents.values()];
    const herd=residents[0].group.parent;
    for(const {group} of residents)contactShade(group,...scales[farm.id]);
    // Whole herds disappear beyond the adjoining farm, including their decals.
    const lod=new THREE.LOD();
    lod.name='Resident detail';
    herd.parent.add(lod);
    lod.addLevel(herd,0);
    lod.addLevel(new THREE.Group(),26,.06);
    // An overhead camera is offset by ~54 units even when centered on a farm.
    lod.update=function(camera){
        if(camera.isOrthographicCamera){
            herd.visible=true;
            this.levels[1].object.visible=false;
        }else THREE.LOD.prototype.update.call(this,camera);
    };
}
