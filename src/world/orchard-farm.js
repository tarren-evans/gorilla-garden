import * as THREE from 'three';
import { createGarden } from './garden.js';
import { getGardenMaterial } from './materials.js';
import { orchardFarmLayout } from './orchard-layout.js';
import { farmFenceOpenings } from './fence-layout.js';
import { createOrchardVisual } from './orchard-visuals.js';

const unitBox=new THREE.BoxGeometry(1,1,1);
const fruitMesh=new THREE.SphereGeometry(1,8,6);

function box(parent,w,h,d,color,surface,x,y,z,geometry=unitBox) {
    const mesh=new THREE.Mesh(geometry,getGardenMaterial(color,surface));
    mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh);
    return mesh;
}
function sign(parent) {
    box(parent,3.65,.58,.12,0x805332,'wood',0,2.67,1.77);
    if (typeof document === 'undefined') return;
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.fillStyle='#805332';ctx.fillRect(0,0,512,96);
    ctx.fillStyle='#fff1ce';ctx.font='bold 44px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('FRUIT STAND',256,48,365);
    for(const [x,color] of [[42,'#d93832'],[470,'#b8d45d']]){
        ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,53,18,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#6e9d3c';ctx.fillRect(x-3,28,6,10);
    }
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const m=new THREE.Mesh(new THREE.PlaneGeometry(3.55,.51),new THREE.MeshBasicMaterial({map:texture}));
    m.position.set(0,2.67,1.835);parent.add(m);
}
function createFruitStand(parent) {
    const group=new THREE.Group();group.name='Farm 04 Fruit Stand';group.position.set(0,0,-8.6);parent.add(group);
    box(group,4.4,.20,3.65,0x98683d,'wood',0,.2,0);
    box(group,4.12,.85,1.18,0xb77b42,'wood',0,.73,1.02);
    box(group,4.42,.13,1.42,0xe0ad69,'wood',0,1.22,1.02);
    box(group,4.1,1.45,.13,0xc79557,'wood',0,1.03,-1.61);
    for(const x of [-1.96,1.96]) for(const z of [-1.55,1.55])
        box(group,.16,2.65,.16,0x805332,'wood',x,1.57,z);
    // Green-and-cream awning, all pieces inside the accepted stand footprint.
    for(let i=0;i<8;i++)
        box(group,.56,.16,3.80,i%2?0xf3e4ad:0x558e47,'paint',(i-3.5)*.56,3.0,0);
    sign(group);
    for(const [x,color] of [[-1.2,0xd93832],[1.2,0xb8d45d]]) {
        box(group,.85,.16,.64,0x98683d,'wood',x,1.36,1.03);
        for(const side of [-1,1]){
            box(group,.85,.16,.07,0xe0ad69,'wood',x,1.48,1.03+side*.29);
            box(group,.07,.16,.64,0xe0ad69,'wood',x+side*.40,1.48,1.03);
        }
        for(let i=0;i<3;i++) for(let j=0;j<2;j++)
            box(group,.095,.10,.095,color,null,x+(i-1)*.23,1.52,.94+j*.18,fruitMesh);
    }
    return group;
}
function createWaterStation(parent,station) {
    const group=new THREE.Group();group.name='Farm 04 Water Station';group.position.set(station.x,0,station.z);parent.add(group);
    box(group,1.25,.22,1.25,0x98683d,'wood',0,.21,0);
    box(group,1.1,.85,1.1,0xb77b42,'wood',0,.75,0);
    for(const y of [.43,1.02]) box(group,1.17,.12,1.17,0x805332,'wood',0,y,0);
    box(group,.88,.035,.88,0x59caff,'water',0,1.19,0);
    for(const side of [-1,1]){
        box(group,.12,.17,1.15,0xe0ad69,'wood',side*.53,1.24,0);
        box(group,1.15,.17,.12,0xe0ad69,'wood',0,1.24,side*.53);
    }
    return group;
}

// Construction only; ownership, collisions, gates and persistence remain with runtime.
export function createOrchardFarm(parent,{pumpkinEnabled=false}={}) {
    const layout=orchardFarmLayout();
    const {tile,definition,level,openings,obstacles}=layout;
    const garden=createGarden(parent,level,pumpkinEnabled===true?farmFenceOpenings(4,[3,5],{south:0}):openings);
    garden.group.name='Farm 04 - Fruit Orchard';garden.group.position.set(tile.x,0,tile.z);
    if(garden.plots.length!==layout.plots.length)throw new Error('Orchard plot count mismatch');
    const visuals=new Map();
    for(const [i,plot] of garden.plots.entries()){
        const spec=layout.plots[i];
        if(Math.abs(plot.x-spec.x)>1e-8||Math.abs(plot.z-spec.z)>1e-8)throw new Error('Orchard plot geometry mismatch');
        plot.id=spec.id;plot.cropType=spec.cropType;plot.group.name=spec.id;
        visuals.set(plot.id,createOrchardVisual(plot));
    }
    const paths=new THREE.Group();paths.name='Orchard gravel corridors';garden.group.add(paths);
    for(const path of layout.paths) {
        const mesh=box(paths,path.maxX-path.minX,.025,path.maxZ-path.minZ,0xe8cf97,'path',
            (path.minX+path.maxX)/2-tile.x,.116,(path.minZ+path.maxZ)/2-tile.z);
        mesh.name=path.id;
    }
    if(pumpkinEnabled===true){
        // Continue the existing center path to the east gate when Farm 05 is supported.
        const east=box(paths,2.2,.025,1.4,0xe8cf97,'path',10.9,.116,0);
        east.name='orchard-east-preview-path';
    }
    const shop=createFruitStand(garden.group);
    const waterStation=createWaterStation(garden.group,level.stations.water);
    return {id:4,tile,definition,level,garden,obstacles,visuals,shop,waterStation,
        updateOrchardVisuals(gameplay){for(const [id,visual] of visuals)visual.update(gameplay.getPlot(id));}};
}
