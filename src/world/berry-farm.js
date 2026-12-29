import * as THREE from 'three';
import { createGarden } from './garden.js';
import { getGardenMaterial } from './materials.js';
import { berryFarmLayout } from './berry-layout.js';
import { farmFenceOpenings } from './fence-layout.js';
import { createBerryVisual } from './berry-visuals.js';

// Staged construction factory; runtime activation is deliberately separate.
export function createBerryFarm(parent, {orchardPreview=false,rabbitPreview=false} = {}) {
    const layout = berryFarmLayout();
    const {tile,definition,level,openings,obstacles} = layout;
    const garden = createGarden(parent,level,orchardPreview === true ? farmFenceOpenings(3,rabbitPreview?[2,4,8]:[2,4],{south:0}) : openings);
    garden.group.name = 'Farm 03 - Berry Garden';
    garden.group.position.set(tile.x,0,tile.z);
    const cache = new Map();
    function box(w,h,d,color,role,x,y,z) {
        const key = `${w}:${h}:${d}`;
        if (!cache.has(key)) cache.set(key,new THREE.BoxGeometry(w,h,d));
        const mesh = new THREE.Mesh(cache.get(key),getGardenMaterial(color,role));
        mesh.position.set(x,y,z); garden.group.add(mesh); return mesh;
    }
    for (const [i,plot] of garden.plots.entries()) {
        const spec = layout.plots[i];
        plot.id=spec.id; plot.cropType=spec.cropType; plot.group.name=spec.id;
    }
    box(4.4,.24,3.6,0x98683d,'wood',0,.22,-8.6);
    box(4.2,2.8,3.4,0xc79557,'wood',0,1.74,-8.6);
    box(4.7,.24,3.9,0x805078,'paint',0,3.25,-8.6);
    box(1.2,2.1,.14,0x805332,'wood',0,1.3,-6.83);
    for (const x of [-1.35,1.35]) box(.85,.85,.16,0x6db8d5,null,x,2,-6.82);
    box(3.8,.64,.12,0x805332,'wood',0,2.78,-6.72);
    if (typeof document !== 'undefined') {
        const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=96;
        const ctx=canvas.getContext('2d');
        if(ctx) {
            ctx.fillStyle='#805332';ctx.fillRect(0,0,512,96);
            ctx.fillStyle='#fff1c9';ctx.font='bold 48px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('BERRY SHOP',256,48,360);
            for(const [x,color] of [[36,'#d94b39'],[476,'#536bc0']]) {ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,50,18,0,Math.PI*2);ctx.fill();ctx.fillStyle='#79b94c';ctx.fillRect(x-4,27,8,10);}
            const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
            const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.68,.58),new THREE.MeshBasicMaterial({map:texture}));sign.position.set(0,2.78,-6.659);garden.group.add(sign);
        }
    }
    box(1.25,.22,1.25,0x98683d,'wood',-9,.21,-4);
    box(1.1,.85,1.1,0xb77b42,'wood',-9,.75,-4);
    for(const y of [.43,1.02]) box(1.17,.12,1.17,0x805332,'wood',-9,y,-4);
    box(.88,.035,.88,0x59caff,'water',-9,1.19,-4);
    for(const side of [-1,1]) {box(.12,.17,1.15,0xe0ad69,'wood',-9+side*.53,1.24,-4);box(1.15,.17,.12,0xe0ad69,'wood',-9,1.24,-4+side*.53);}
    for(const [x,z] of [[-9,-8],[9,-8],[-9,9],[9,9]]) for(let i=0;i<3;i++) {box(.08,.4,.08,0x398a43,'leaf',x+(i-1)*.35,.3,z);box(.28,.15,.28,0xe8a6cf,'petal',x+(i-1)*.35,.55,z);}
    const visuals = new Map(garden.plots.map(plot => [plot.id,createBerryVisual(plot)]));
    return {visuals, updateBerryVisuals(gameplay) { for (const [id,visual] of visuals) visual.update(gameplay.getPlot(id)); },id:3,tile,definition,level,garden,obstacles,berryPlots:Object.freeze(Object.fromEntries(garden.plots.map(p=>[p.id,p.cropType])))};
}
