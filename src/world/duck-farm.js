import {sellingCrate} from './selling-crate.js';
import {closeGable} from './carpentry.js';
import * as THREE from 'three';
import {createGarden} from './garden.js';
import {getGardenMaterial} from './materials.js';
import {duckFarmLayout,duckRoute} from './duck-layout.js';
import {createDuckModel} from './duck-visuals.js';

const cube=new THREE.BoxGeometry(1,1,1),oval=new THREE.SphereGeometry(1,12,8);
const wood=0xb77b42,trim=0xe8cd95,dark=0x805332;
function mesh(parent,geometry,color,position,scale,surface=null,name=''){
    const m=new THREE.Mesh(geometry,getGardenMaterial(color,surface));m.position.set(...position);m.scale.set(...scale);m.name=name;parent.add(m);return m;
}
const box=(p,x,y,z,w,h,d,c,s='wood',name='')=>mesh(p,cube,c,[x,y,z],[w,h,d],s,name);
function groupAt(parent,s){const g=new THREE.Group();g.name=s.id;g.position.set(s.x,0,s.z);parent.add(g);return g;}
function textMap(text,w=512,h=112){
    if(typeof document==='undefined')return null;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');if(!ctx)return null;
    ctx.fillStyle='#805332';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#edc886';ctx.lineWidth=5;ctx.strokeRect(4,4,w-8,h-8);
    ctx.fillStyle='#fff4cf';ctx.font='bold '+Math.floor(h*.52)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h/2,w-22);
    const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function sign(parent,text,x,y,z,w,h){
    box(parent,x,y,z,w,h,.08,dark);
    const map=textMap(text);if(!map)return;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(w*.96,h*.9),new THREE.MeshBasicMaterial({map}));
    face.position.set(x,y,z-.042);face.rotation.y=Math.PI;parent.add(face);
}
function createShelter(parent,s,layout){
    const g=groupAt(parent,s),nests=new Map();
    box(g,0,.25,0,5.94,.25,3.17,wood);
    box(g,0,1.43,1.47,5.76,2.25,.16,0xc39b63);
    for(const side of [-1,1]){
        box(g,side*2.78,1.43,0,.17,2.25,2.99,0xc39b63);
        box(g,side*2.78,1.43,-1.43,.20,2.25,.20,trim);
        const roof=box(g,side*1.47,2.76,0,2.96,.14,3.24,0x507f78,'paint','shelter-roof');roof.rotation.z=-side*.14;
    }
    closeGable(g,5.7,2.99,2.51,2.56,2.95);
    box(g,0,2.98,0,.23,.12,3.27,dark);
    box(g,0,2.34,-1.45,5.75,.45,.14,trim);
    sign(g,'DUCK SHELTER',0,2.35,-1.53,3.4,.36);
    box(g,0,.76,-.86,5.30,.14,.99,wood,'wood','nest-floor-shelf');
    box(g,0,1.77,-.83,5.30,.14,1.04,trim,'wood','nest-upper-shelf');
    for(const site of layout.nests){
        const n=new THREE.Group();n.name=site.id;n.position.set(site.x-s.x,0,site.z-s.z);n.scale.x=.84;g.add(n);
        box(n,0,.88,0,.96,.14,.92,wood);
        box(n,0,1.28,.38,.94,.70,.1,dark);
        for(const side of [-1,1])box(n,side*.45,1.28,0,.09,.7,.84,trim);
        mesh(n,oval,0xc9a656,[0,.99,-.04],[.40,.09,.34],'soil','straw-nest');
        mesh(n,oval,0x95743a,[0,1.015,-.05],[.23,.04,.21],'soil','nest-center');
        box(n,0,.95,-.41,.9,.16,.08,wood);
        const name=layout.residents.find(r=>r.id===site.residentId).name;
        sign(n,name,0,1.72,-.44,.86,.16);
        const egg=mesh(n,oval,0xf4efdb,[0,1.15,-.05],[.14,.19,.14],'enamel','duck-egg');egg.rotation.z=.12;egg.visible=false;
        nests.set(site.id,{id:site.id,residentId:site.residentId,group:n,egg});
    }
    return {group:g,nests};
}
function createShop(parent,s){
    const g=groupAt(parent,s);
    box(g,0,.22,0,3.96,.23,3.02,wood);
    box(g,0,1.48,1.38,3.82,2.3,.16,0xbc955e);
    for(const side of [-1,1]){
        box(g,side*1.83,1.48,0,.17,2.3,2.8,0xbc955e);
        box(g,side*1.83,1.48,-1.29,.18,2.3,.18,trim);
        const roof=box(g,side*.96,2.79,0,2.02,.15,3.08,0x47796b,'paint');roof.rotation.z=-side*.14;
    }
    closeGable(g,3.78,2.83,2.58,2.66,2.91);
    box(g,0,.76,-.90,3.80,.85,.86,wood);box(g,0,1.22,-.90,3.95,.14,1.02,trim);
    for(const x of [-1.14,0,1.14]){
        box(g,x,1.43,-.83,.63,.3,.56,0xab8141);
        mesh(g,oval,0xd6b96c,[x,1.61,-.83],[.25,.075,.23],'soil','feed-basket');
    }
    sign(g,'DUCK SHOP',0,2.44,-1.45,3.19,.42);
    return g;
}
function trough(parent,s,water){
    const g=groupAt(parent,s);
    box(g,0,.19,0,1.64,.16,1.26,dark);
    box(g,0,.30,0,1.58,.13,1.18,wood);
    for(const side of [-1,1]){
        box(g,side*.73,.45,0,.16,.28,1.22,trim);
        box(g,0,.45,side*.54,1.48,.28,.16,trim);
    }
    const surface=box(g,0,.43,0,1.30,.055,.89,water?0x55b9ec:0xd2b55d,water?'water':'soil',water?'drinking-water':'duck-feed');
    for(const x of [-.52,.52])box(g,x,.72,.48,.13,.35,.13,dark);
    sign(g,water?'WATER':'FEED',0,.89,.48,1.26,.29);
    return {group:g,surface};
}
// Smooth banks within the swimming and shoreline bounds.
export function createDuckPond(parent,layout){
    const p=layout.pond,half=p.width/2,edge=layout.pondSections[0].width/2,depth=p.depth/2,mid=layout.pondSections[1].depth/2;
    const shape=new THREE.Shape();
    shape.moveTo(0,depth);
    for(let i=0;i<4;i++){
        // Quadrants meet with continuous tangents at the four extremities.
        const x=i<2?1:-1,y=i%3===0?1:-1;
        if(i%2===0)shape.bezierCurveTo(x*half*.82,y*depth,x*half,y*depth*.86,x*half,0);
        else shape.bezierCurveTo(x*half,y*depth*.79,x*half*.83,y*depth,0,y*depth);
    }
    shape.closePath();
    const g=groupAt(parent,{id:'duck-pond',x:p.x,z:p.z});
    const geometry=new THREE.ShapeGeometry(shape,10);
    const uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/4,uv.getY(i)/4);
    const bank=new THREE.Mesh(geometry,getGardenMaterial(0xc2ab7b,'soil'));bank.name='pond-bank';bank.rotation.x=-Math.PI/2;bank.position.y=.112;bank.scale.set(1.045,1.07,1);g.add(bank);
    const water=new THREE.Mesh(geometry,getGardenMaterial(0x61b5c8,'water'));water.name='pond-water';water.rotation.x=-Math.PI/2;water.position.y=.135;g.add(water);
    const stem=new THREE.CylinderGeometry(.022,.034,1,5),top=new THREE.CapsuleGeometry(.05,.12,3,6);
    for(const [index,[x,z]] of [[-edge+.56,-depth+.47],[edge-.56,-depth+.47],[-half+.18,-mid+.12],[half-.18,-mid+.12],[-half+.18,mid-.12],[half-.18,mid-.12]].entries()){
        for(let i=0;i<4;i++){
            const h=.48+.13*i,xx=x+(i-1.5)*.11,zz=z+Math.sin(index+i*2)*.09;
            const stalk=mesh(g,stem,0x78943d,[xx,.135+h/2,zz],[1,h,1],null,'reed-stem');stalk.rotation.z=(i-1.5)*.045;
            mesh(g,top,0x825435,[xx-(i-1.5)*.045*h/2,.135+h,zz],[1,1,1],null,'reed-head');
        }
    }
    // Along the margins only, clear of the swimming lanes and refill point.
    const pad=new THREE.CircleGeometry(1,13,.15,Math.PI*1.88);
    const pads=new THREE.InstancedMesh(pad,getGardenMaterial(0x629f4b,'leaf'),12);
    pads.name='Lily pads';
    const dummy=new THREE.Object3D();
    for(let i=0;i<12;i++){
        const side=i<6?-1:1,k=i%6,r=.16+.055*(k%3);
        dummy.position.set(side*(2.6+.42*(k%3)),.144,k<3?-2.56-.29*(k%2):2.28+.38*(k%2));
        dummy.rotation.set(-Math.PI/2,0,i*2.41);
        dummy.scale.set(r,r*.85,1);
        dummy.updateMatrix();pads.setMatrixAt(i,dummy.matrix);
    }
    g.add(pads);
    return {group:g,water,bank};
}
let heartTexture;
function heartMap(){
    if(heartTexture)return heartTexture;
    const n=64,data=new Uint8Array(n*n*4);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        let hits=0;for(const dy of [.25,.75])for(const dx of [.25,.75]){
            const u=(x+dx-n/2)/(n*.37),v=(y+dy-n/2)/(n*.37);
            if((u*u+v*v-1)**3-u*u*v*v*v<=0)hits++;
        }data.set([255,255,255,Math.round(hits*255/4)],(y*n+x)*4);
    }
    heartTexture=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);heartTexture.colorSpace=THREE.SRGBColorSpace;heartTexture.magFilter=THREE.LinearFilter;heartTexture.minFilter=THREE.LinearFilter;heartTexture.needsUpdate=true;return heartTexture;
}
function makeHearts(parent,id){
    return {elapsed:Infinity,particles:[0xf44c70,0xff81ac,0xe63f5c].map((color,i)=>{
        const s=new THREE.Sprite(new THREE.SpriteMaterial({map:heartMap(),color,transparent:true,depthWrite:false,opacity:0}));
        s.name='duck-heart-'+id+'-'+i;s.visible=false;parent.add(s);return s;
    })};
}
export function createDuckFarm(parent,{rabbitPreview=false}={}){
    const layout=duckFarmLayout({rabbitPreview}),{tile,definition,level,obstacles}=layout;
    const garden=createGarden(parent,level,{south:0,...layout.openings});
    garden.group.name='Farm 07 - Duck Pond';garden.group.position.set(tile.x,0,tile.z);
    if(garden.plots.length)throw new Error('Duck Pond must not contain planting beds');
    const find=id=>layout.structures.find(s=>s.id===id);
    const pond=createDuckPond(garden.group,layout),{group:shelter,nests}=createShelter(garden.group,find('duck-shelter'),layout);
    const shop=sellingCrate(garden.group,7,find('duck-shop')),feeder=trough(garden.group,find('duck-feeder'),false),waterStation=trough(garden.group,find('duck-water'),true);
    const flock=new THREE.Group();flock.name='Permanent duck flock';garden.group.add(flock);
    const residents=new Map(),careHearts=new Map();
    for(const [index,site] of layout.residents.entries()){
        const group=new THREE.Group();group.name='resident-'+site.id;flock.add(group);const model=createDuckModel(site.id);group.add(model.root);
        residents.set(site.id,{site,index,group,model,swimming:index%2===0});
        careHearts.set(site.id,makeHearts(flock,site.id));
    }
    function updateHearts(r,delta){
        const h=careHearts.get(r.site.id);if(!Number.isFinite(h.elapsed))return;
        h.elapsed+=Math.min(delta,.25);
        h.particles.forEach((s,i)=>{
            const t=(h.elapsed-i*.12)/1.15;s.visible=t>=0&&t<1;if(!s.visible)return;
            s.material.opacity=1-Math.max(0,(t-.44)/.56);
            s.position.set(r.group.position.x+(i-1)*(.26+t*.18),r.group.position.y+1.65+t*.98+i*.1,r.group.position.z-.1);
            const size=(.32+i*.025)*(1+.18*t);s.scale.set(size,size,1);
        });if(h.elapsed>=1.4)h.elapsed=Infinity;
    }
    function showCareHearts(id){const r=residents.get(id);if(!r)return false;careHearts.get(id).elapsed=0;updateHearts(r,0);return true;}
    let clock=0;
    // Three water and three land residents for this visual qualification. Care is available at the feeder later.
    function updateDuckVisuals(delta=0){
        if(!Number.isFinite(delta)||delta<0)return false;
        clock=(clock+Math.min(delta,.25))%3600;
        for(const r of residents.values()){
            const p=duckRoute(r.site,r.index,clock,r.swimming);
            r.group.position.set(p.x,r.swimming?.155:.10,p.z);r.group.rotation.y=p.yaw;
            const phase=(clock+r.index*3.7)%17;
            r.model.setPose(r.swimming&&phase>13?'dabble':p.pose,clock+r.index*.5);
            updateHearts(r,delta);
        }return true;
    }
    function setNestReady(id,ready){if(typeof ready!=='boolean')return false;const r=residents.get(id);if(!r)return false;nests.get(r.site.nestId).egg.visible=ready;return true;}
    updateDuckVisuals();return {id:7,tile,definition,level,garden,layout,obstacles,pond,shelter,shop,feeder,waterStation,nests,flock,residents,careHearts,showCareHearts,updateDuckVisuals,setNestReady};
}
