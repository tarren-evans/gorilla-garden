import * as THREE from 'three';
import { getGardenMaterial } from './materials.js';
import { pumpkinVisualState } from '../gameplay/pumpkin-visual-state.js';
import { PUMPKIN_CROP_DEFINITIONS } from '../data/pumpkin-crops.js';

const box=new THREE.BoxGeometry(1,1,1);
const sphere=new THREE.SphereGeometry(1,12,8);
const cylinder=new THREE.CylinderGeometry(1,1,1,8);
const pumpkinShape=new THREE.SphereGeometry(1,32,16);
const points=pumpkinShape.attributes.position;
for(let i=0;i<points.count;i++){
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i);
    const rib=.90+.10*Math.cos(8*Math.atan2(z,x))*Math.sqrt(Math.max(0,1-y*y));
    points.setXYZ(i,x*rib,y,z*rib);
}
points.needsUpdate=true;
pumpkinShape.computeVertexNormals();
pumpkinShape.computeBoundingBox();

function mesh(parent,g,color,surface,x,y,z,sx,sy,sz) {
    const m=new THREE.Mesh(g,getGardenMaterial(color,surface));
    m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);
    return m;
}
function leaf(parent,x,y,z,length,width,angle,color) {
    const pivot=new THREE.Group();pivot.position.set(x,y,z);pivot.rotation.y=angle;parent.add(pivot);
    const m=mesh(pivot,sphere,color,'leaf',length*.43,length*.22,0,length*.53,.065,width);
    m.rotation.z=.45;
}
function pumpkinUnit(parent,i,ripe) {
    const unit=new THREE.Group();unit.name='produce-'+(i+1);
    unit.position.set(i===0?-.73:.73,0,i===0?-.32:.32);parent.add(unit);
    const size=ripe?.64:.28;
    mesh(unit,pumpkinShape,ripe?0xf28b24:0x6d9b39,'fruit',0,size*.76,0,size,size*.76,size);
    const stem=mesh(unit,cylinder,0x627a35,null,0,size*1.59,0,.065,.22,.065);
    stem.rotation.z=.22;
}
function cornEar(parent,i,ripe,position,angle) {
    const unit=new THREE.Group();unit.name='produce-'+(i+1);unit.position.copy(position);
    unit.rotation.y=angle;parent.add(unit);
    const cob=mesh(unit,sphere,ripe?0xf7cd43:0x93b64d,'corn',.14,1.24,0,.13,.37,.13);
    cob.rotation.z=-.32;
    // Parted green husks frame the golden cob at ripeness.
    for(const side of [-1,1]){
        const husk=mesh(unit,sphere,0x548d36,'leaf',.09,1.13,side*.09,.09,.30,.055);
        husk.rotation.z=-.34;husk.rotation.x=side*.34;
    }
}
export function createPumpkinVisual(plot,{bedScale=1}={}) {
    if(!Number.isFinite(bedScale)||bedScale<=0)throw new Error('Invalid bed scale');
    if(!Object.hasOwn(PUMPKIN_CROP_DEFINITIONS,plot.cropType))throw new Error('Invalid Pumpkin Patch crop');
    const root=new THREE.Group();root.name=plot.id+'-crop';root.position.y=.42;plot.group.add(root);
    const wet=new THREE.Group(),seed=new THREE.Group(),plant=new THREE.Group();
    root.add(wet,seed,plant);
    const parts={};
    for(const name of ['foliage','flowers','unripe','ripe']){
        parts[name]=new THREE.Group();parts[name].name=name;plant.add(parts[name]);
    }
    mesh(wet,box,0x50321e,'wetSoil',0,.002,0,2.38*bedScale,.015,2.38*bedScale);
    mesh(seed,sphere,0x825b36,null,0,.07,0,.22,.075,.19);
    mesh(seed,sphere,0xe9ca93,null,0,.14,0,.06,.025,.04);
    if(plot.cropType==='pumpkin'){
        for(let i=0;i<8;i++){
            const a=i*Math.PI/4;
            const vine=mesh(parts.foliage,sphere,0x417d36,'leaf',Math.cos(a)*.46,.055,Math.sin(a)*.46,.60,.045,.065);
            vine.rotation.y=-a;
            leaf(parts.foliage,Math.cos(a)*.46,.12,Math.sin(a)*.46,.68,.25,-a,i%2?0x539e3c:0x77b64a);
        }
        for(let i=0;i<2;i++){
            const x=i===0?-.73:.73,z=i===0?-.32:.32;
            for(let j=0;j<5;j++){
                const a=j*Math.PI*2/5;
                mesh(parts.flowers,sphere,0xffd24a,'petal',x+Math.cos(a)*.11,.21,z+Math.sin(a)*.11,.105,.055,.105);
            }
            mesh(parts.flowers,sphere,0xe89126,null,x,.26,z,.07,.045,.07);
            pumpkinUnit(parts.unripe,i,false);pumpkinUnit(parts.ripe,i,true);
        }
    }else{
        const sites=[[-.74,-.38],[.74,-.38],[0,.66]];
        for(const [i,[x,z]] of sites.entries()){
            const stalk=new THREE.Group();stalk.position.set(x,0,z);stalk.rotation.y=i*2.1;parts.foliage.add(stalk);
            mesh(stalk,cylinder,0x83ad43,null,0,.98,0,.065,1.96,.065);
            for(let j=0;j<6;j++)leaf(stalk,0,.30+j*.25,0,.72-j*.035,.12,j*Math.PI, j%2?0x649d37:0x8abb4c);
            const tassel=new THREE.Group();tassel.position.set(x,1.98,z);parts.flowers.add(tassel);
            for(let j=0;j<5;j++){
                const a=j*Math.PI*2/5;
                const t=mesh(tassel,cylinder,0xdfba68,null,Math.cos(a)*.065,.12,Math.sin(a)*.065,.024,.30,.024);
                t.rotation.z=.2*Math.cos(a);t.rotation.x=.2*Math.sin(a);
            }
            // Tassels remain visible on a mature plant, separately from unripe ears.
            const matureTassel=tassel.clone();matureTassel.name='tassel-'+(i+1);parts.ripe.add(matureTassel);
            cornEar(parts.unripe,i,false,stalk.position,stalk.rotation.y);
            cornEar(parts.ripe,i,true,stalk.position,stalk.rotation.y);
        }
    }
    let previous='';
    function update(state){
        const v=pumpkinVisualState(state),key=JSON.stringify(v);
        if(key===previous)return false;
        previous=key;
        seed.visible=v.seed;wet.visible=v.wet;plant.visible=v.plant;
        plant.scale.setScalar(v.scale);
        parts.flowers.visible=v.flowers;parts.unripe.visible=v.unripe;parts.ripe.visible=v.ripe;
        return true;
    }
    update(null);
    return {root,wet,seed,plant,parts,update};
}
