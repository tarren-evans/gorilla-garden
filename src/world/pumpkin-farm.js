import * as THREE from 'three';
import { createGarden } from './garden.js';
import { farmFenceOpenings } from './fence-layout.js';
import { getGardenMaterial } from './materials.js';
import { pumpkinFarmLayout } from './pumpkin-layout.js';
import { preparePumpkinBed } from './pumpkin-bed.js';

const cube=new THREE.BoxGeometry(1,1,1);
function box(parent,w,h,d,color,surface,x,y,z){
    const mesh=new THREE.Mesh(cube,getGardenMaterial(color,surface));
    mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
function sign(parent){
    box(parent,3.7,.56,.12,0x805332,'wood',0,2.68,1.81);
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.fillStyle='#805332';ctx.fillRect(0,0,512,96);
    ctx.fillStyle='#fff1ce';ctx.font='bold 43px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('PUMPKIN SHOP',256,48,365);
    for(const x of [42,470]){
        ctx.fillStyle='#f39a2d';ctx.beginPath();ctx.ellipse(x,53,19,16,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#71934a';ctx.fillRect(x-4,29,8,10);
    }
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(3.58,.50),new THREE.MeshBasicMaterial({map:texture}));
    mesh.position.set(0,2.68,1.875);parent.add(mesh);
}
function createShed(parent){
    const group=new THREE.Group();group.name='Farm 05 Pumpkin Shop';group.position.set(0,0,-8.8);parent.add(group);
    box(group,4.4,.20,3.6,0x98683d,'wood',0,.2,0);
    box(group,4.2,2.45,.15,0xc79557,'wood',0,1.48,-1.65);
    for(const side of [-1,1]){
        box(group,.17,2.45,3.4,0xc79557,'wood',side*2.02,1.48,0);
        box(group,.16,2.55,.16,0x805332,'wood',side*2.02,1.52,1.62);
        const roof=box(group,2.36,.18,3.90,0xb75a2d,'paint',side*1.15,3.13,0);
        roof.rotation.z=-side*.22;
    }
    box(group,4.16,.82,1.12,0xb77b42,'wood',0,.72,1.00);
    box(group,4.34,.13,1.32,0xe0ad69,'wood',0,1.20,1.00);
    // Small harvest crates remain entirely on the stand's counter.
    for(const x of [-1.1,1.1]){
        box(group,.82,.26,.63,0x98683d,'wood',x,1.40,.94);
        box(group,.76,.07,.56,x<0?0xf28b24:0xeec64a,null,x,1.565,.94);
    }
    sign(group);
    return group;
}
function createWaterStation(parent,station){
    const group=new THREE.Group();group.name='Farm 05 Water Station';group.position.set(station.x,0,station.z);parent.add(group);
    box(group,1.25,.22,1.25,0x98683d,'wood',0,.21,0);
    box(group,1.1,.85,1.1,0xb77b42,'wood',0,.75,0);
    for(const y of [.43,1.02])box(group,1.17,.12,1.17,0x805332,'wood',0,y,0);
    box(group,.88,.035,.88,0x59caff,'water',0,1.19,0);
    for(const side of [-1,1]){
        box(group,.12,.17,1.15,0xe0ad69,'wood',side*.53,1.24,0);
        box(group,1.15,.17,.12,0xe0ad69,'wood',0,1.24,side*.53);
    }
    return group;
}

export function createPumpkinFarm(parent,{chickenPreview=false}={}){
    const layout=pumpkinFarmLayout(),{tile,definition,level,openings,obstacles}=layout;
    const garden=createGarden(parent,level,chickenPreview===true?farmFenceOpenings(5,[4,6]):openings);
    garden.group.name='Farm 05 - Pumpkin Patch';garden.group.position.set(tile.x,0,tile.z);
    if(garden.plots.length!==layout.plots.length)throw new Error('Pumpkin plot count mismatch');
    const visuals=new Map(),beds=new Map();
    for(const [i,plot] of garden.plots.entries()){
        const spec=layout.plots[i];
        if(Math.abs(plot.x-spec.x)>1e-8||Math.abs(plot.z-spec.z)>1e-8)throw new Error('Pumpkin plot geometry mismatch');
        plot.id=spec.id;plot.cropType=spec.cropType;plot.group.name=spec.id;
        const {bed,visual}=preparePumpkinBed(plot);
        beds.set(plot.id,bed);visuals.set(plot.id,visual);
    }
    const paths=new THREE.Group();paths.name='Pumpkin Patch gravel corridors';garden.group.add(paths);
    for(const path of layout.paths){
        const mesh=box(paths,path.maxX-path.minX,.025,path.maxZ-path.minZ,0xe8cf97,'path',
            (path.minX+path.maxX)/2-tile.x,.116,(path.minZ+path.maxZ)/2-tile.z);
        mesh.name=path.id;
    }
    const shop=createShed(garden.group),waterStation=createWaterStation(garden.group,level.stations.water);
    return {id:5,tile,definition,level,garden,obstacles,visuals,beds,paths,shop,waterStation,
        updatePumpkinVisuals(gameplay){for(const [id,visual] of visuals)visual.update(gameplay.getPlot(id));}};
}
