import * as THREE from 'three';
import { createGarden } from './garden.js';
import { getGardenMaterial } from './materials.js';
import { chickenFarmLayout } from './chicken-layout.js';
import { createChickenModel } from './chicken-visuals.js';
import { chickenPathTiles,chickenYardPose,chickenWormState } from './chicken-yard.js';

const cube=new THREE.BoxGeometry(1,1,1);
const oval=new THREE.SphereGeometry(1,16,12);
const wood=0xb77b42,trim=0xf0d6a1,darkWood=0x805332;
function mesh(parent,geometry,material,pos,scale,name){
    const m=new THREE.Mesh(geometry,material);m.position.set(...pos);m.scale.set(...scale);
    if(name)m.name=name;parent.add(m);return m;
}
function box(parent,x,y,z,w,h,d,color,surface='wood',name){
    return mesh(parent,cube,getGardenMaterial(color,surface),[x,y,z],[w,h,d],name);
}
function textTexture(text,width=512,height=112){
    if(typeof document==='undefined')return null;
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');if(!ctx)return null;
    ctx.fillStyle='#805332';ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#e0ad69';ctx.lineWidth=5;ctx.strokeRect(5,5,width-10,height-10);
    ctx.fillStyle='#fff4cf';ctx.font='bold '+Math.floor(height*.52)+'px system-ui,sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,width/2,height*.51,width-25);
    const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function sign(parent,text,x,y,z,w,h){
    box(parent,x,y,z,w,h,.10,darkWood,'wood');
    const map=textTexture(text);if(!map)return;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(w*.96,h*.92),new THREE.MeshBasicMaterial({map}));
    face.position.set(x,y,z+.052);parent.add(face);
}
function groupAt(parent,spec){
    const g=new THREE.Group();g.name=spec.id;g.position.set(spec.x,0,spec.z);parent.add(g);return g;
}
function createCoop(parent,spec,layout){
    const group=groupAt(parent,spec);
    box(group,0,.23,0,6.92,.25,4.82,wood);
    // Shaded open front: the six nest cubbies are visible and accessible from the front.
    box(group,0,1.68,-2.28,6.8,2.7,.20,0xb66c47);
    for(const side of [-1,1]){
        box(group,side*3.30,1.68,0,.20,2.7,4.65,0xb66c47);
        box(group,side*3.30,1.68,2.25,.22,2.7,.22,trim);
        box(group,side*3.30,1.68,-2.25,.22,2.7,.22,trim);
        const roof=box(group,side*1.74,3.37,0,3.63,.20,4.96,0x754936,'paint','coop-roof');
        roof.rotation.z=-side*.16;
    }
    box(group,0,3.66,0,.24,.16,4.99,0x70472f,'wood');
    box(group,0,2.56,2.24,6.67,.65,.15,0xb66c47);
    box(group,0,.39,2.26,6.68,.23,.15,trim);
    // The dark lower pop-hole is decorative; the building footprint remains solid.
    box(group,0,.60,2.29,1.18,.56,.06,0x553a29,null,'coop-pop-hole');
    box(group,0,1.04,1.88,6.66,.14,1.04,darkWood);
    box(group,0,2.13,1.88,6.66,.16,1.04,trim);
    sign(group,'CHICKEN COOP',0,2.82,2.39,3.70,.52);
    const nests=new Map();
    for(const site of layout.nests){
        const r=layout.residents.find(x=>x.id===site.residentId);
        const nest=new THREE.Group();nest.name=site.id;
        nest.position.set(site.x-spec.x,0,site.z-spec.z);group.add(nest);
        box(nest,0,1.12,0,1.00,.14,.92,wood);
        box(nest,0,1.62,-.39,1.00,.92,.10,darkWood);
        for(const side of [-1,1])box(nest,side*.49,1.62,0,.10,.92,.85,trim);
        // Straw is bounded inside the nest; no planter-style raised soil.
        mesh(nest,oval,getGardenMaterial(0xc6a34b,'soil'),[0,1.22,.02],[.43,.095,.36],'straw-nest');
        mesh(nest,oval,getGardenMaterial(0x89632f,'soil'),[0,1.25,.04],[.24,.045,.21],'nest-center');
        box(nest,0,1.22,.39,.91,.19,.085,wood);
        sign(nest,r.name,0,2.03,.43,.85,.18);
        const egg=mesh(nest,oval,getGardenMaterial(0xf5e5bd,'enamel'),[0,1.36,.04],[.13,.175,.13],'egg');
        egg.rotation.z=.15;egg.visible=false;
        nests.set(site.id,{id:site.id,residentId:site.residentId,group:nest,egg});
    }
    return {group,nests};
}
function createShop(parent,spec){
    const group=groupAt(parent,spec);
    box(group,0,.22,0,4.00,.22,2.96,wood);
    box(group,0,1.53,-1.35,3.90,2.40,.15,0xc79557);
    for(const side of [-1,1]){
        box(group,side*1.88,1.53,0,.16,2.40,2.76,0xc79557);
        box(group,side*1.88,1.53,1.29,.18,2.4,.18,darkWood);
        const roof=box(group,side*.99,2.88,0,2.10,.17,3.04,0x678349,'paint');
        roof.rotation.z=-side*.15;
    }
    box(group,0,.76,.91,3.88,.86,.90,wood);
    box(group,0,1.24,.91,4.02,.14,1.04,trim);
    for(const x of [-1.16,0,1.16]){
        box(group,x,1.46,.84,.64,.31,.56,0xa97c42);
        mesh(group,oval,getGardenMaterial(0xd4b568,'soil'),[x,1.64,.84],[.26,.08,.24],'feed-basket');
    }
    sign(group,'CHICKEN SHOP',0,2.52,1.42,3.25,.47);
    return group;
}
function createTrough(parent,spec,water){
    const group=groupAt(parent,spec);
    box(group,0,.18,0,1.66,.16,1.26,darkWood);
    box(group,0,.30,0,1.58,.13,1.18,wood);
    for(const side of [-1,1]){
        box(group,side*.74,.47,0,.16,.30,1.21,trim);
        box(group,0,.47,side*.54,1.48,.30,.16,trim);
    }
    const surface=box(group,0,.43,0,1.30,.055,.89,water?0x55b9ec:0xd2b55d,water?'water':'soil',water?'drinking-water':'chicken-feed');
    for(const x of [-.52,.52])box(group,x,.72,-.48,.13,.35,.13,darkWood);
    sign(group,water?'WATER':'FEED',0,.89,-.48,1.26,.29);
    return {group,surface};
}
function createNameLabel(name){
    const t=textTexture(name,256,80);if(!t)return null;
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true}));
    sprite.position.y=1.78;sprite.scale.set(1.27,.40,1);sprite.name='resident-name';return sprite;
}
// Small reusable segmented earthworm, sized to read clearly at normal gameplay zoom.
function createForageWorm(parent,id){
    const g=new THREE.Group();g.name='forage-worm-'+id;g.visible=false;parent.add(g);
    const segments=[];
    for(let i=0;i<7;i++){
        const color=i===2?0xd49372:i===0?0x9b503a:0xbb7655;
        segments.push(mesh(g,oval,getGardenMaterial(color,null),[0,0,0],[.050,.041,.052],'worm-segment'));
    }
    return {group:g,segments};
}
// Offline-safe heart sprite; shared texture, individual tint and opacity per particle.
function createHeartTexture(){
    const n=64,pixels=new Uint8Array(n*n*4);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        let hits=0;
        for(const dy of [.25,.75])for(const dx of [.25,.75]){
            const u=(x+dx-n/2)/(n*.37),v=(y+dy-n/2)/(n*.37);
            if(Math.pow(u*u+v*v-1,3)-u*u*v*v*v<=0)hits++;
        }
        const i=(y*n+x)*4;
        pixels.set([255,255,255,Math.round(hits*255/4)],i);
    }
    const map=new THREE.DataTexture(pixels,n,n,THREE.RGBAFormat);
    map.colorSpace=THREE.SRGBColorSpace;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearFilter;map.needsUpdate=true;
    return map;
}
let heartTexture;
function createCareHearts(parent,id){
    heartTexture??=createHeartTexture();
    const particles=[0xf44c70,0xff81ac,0xe63f5c].map((color,i)=>{
        const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:heartTexture,color,transparent:true,depthWrite:false,opacity:0}));
        sprite.visible=false;sprite.name='care-heart-'+id+'-'+i;parent.add(sprite);return sprite;
    });
    return {elapsed:Infinity,particles};
}
export function createChickenFarm(parent,options={}){
    const layout=chickenFarmLayout(options),{tile,definition,level,obstacles}=layout;
    const garden=createGarden(parent,level,layout.openings);
    garden.group.name='Farm 06 - Chicken Farm';garden.group.position.set(tile.x,0,tile.z);
    if(garden.plots.length!==0)throw new Error('Chicken Farm must not create planting beds');
    const paths=new THREE.Group();paths.name='Chicken Farm gravel';garden.group.add(paths);
    for(const p of chickenPathTiles(layout)){
        box(paths,(p.minX+p.maxX)/2-tile.x,.116,(p.minZ+p.maxZ)/2-tile.z,p.maxX-p.minX,.025,p.maxZ-p.minZ,0xe8cf97,'path',p.id);
    }
    const find=id=>layout.structures.find(s=>s.id===id);
    const {group:coop,nests}=createCoop(garden.group,find('chicken-coop'),layout);
    const shop=createShop(garden.group,find('chicken-shop'));
    const feeder=createTrough(garden.group,find('chicken-feeder'),false);
    const waterStation=createTrough(garden.group,find('chicken-water'),true);
    const flock=new THREE.Group();flock.name='Permanent flock';garden.group.add(flock);
    const residents=new Map();
    const worms=new Map();
    const careHearts=new Map();
    const beakPoint=new THREE.Vector3();
    for(const [index,site] of layout.residents.entries()){
        const group=new THREE.Group();group.name='resident-'+site.id;flock.add(group);
        const model=createChickenModel(site.id);group.add(model.root);
        const label=createNameLabel(site.name);if(label)group.add(label);
        residents.set(site.id,{site,index,group,model,label});
        worms.set(site.id,createForageWorm(flock,site.id));
        careHearts.set(site.id,createCareHearts(flock,site.id));
    }
    function updateCareHearts(r,delta){
        const effect=careHearts.get(r.site.id);
        if(!Number.isFinite(effect.elapsed))return;
        effect.elapsed+=Math.min(delta,.25);
        effect.particles.forEach((sprite,i)=>{
            const t=(effect.elapsed-i*.12)/1.15;
            sprite.visible=t>=0&&t<1;
            if(!sprite.visible)return;
            sprite.material.opacity=1-Math.max(0,(t-.44)/.56);
            sprite.position.set(r.group.position.x+(i-1)*.26+t*(i-1)*.18,1.65+t*.98+i*.10,r.group.position.z-.10);
            const size=(.32+i*.025)*(1+.18*t);sprite.scale.set(size,size,1);
        });
        if(effect.elapsed>=1.40)effect.elapsed=Infinity;
    }
    function showCareHearts(id){
        const r=residents.get(id);if(!r)return false;
        careHearts.get(id).elapsed=0;
        updateCareHearts(r,0);return true;
    }
    let clock=0;
    function updateChickenVisuals(delta=0){
        if(!Number.isFinite(delta)||delta<0)return false;
        clock=(clock+Math.min(delta,.25))%3600;
        for(const r of residents.values()){
            const p=chickenYardPose(r.site,r.index,clock);
            r.group.position.set(p.x,.10,p.z);r.group.rotation.y=p.yaw;
            r.model.setPose(p.pose,p.time);
            updateCareHearts(r,delta);
            const w=worms.get(r.site.id),forage=chickenWormState(r.site,r.index,clock);
            w.group.visible=forage.stage!=='hidden';
            if(w.group.visible){
                if(forage.stage==='carried'){
                    // Follow the actual animated beak; no worm teleport to an unrelated spot.
                    const beak=r.model.root.getObjectByName('beak-upper');
                    beakPoint.set(0,.5,0);
                    beak.localToWorld(beakPoint);
                    flock.worldToLocal(beakPoint);
                    w.group.position.copy(beakPoint);
                    w.group.rotation.set(0,0,.5);
                }else{
                    w.group.position.set(forage.x,.155,forage.z);
                    w.group.rotation.set(0,0,0);
                }
                w.segments.forEach((segment,i)=>{
                    const wave=Math.sin(forage.time*8+i*.8);
                    segment.position.set((i-3)*.049,forage.stage==='carried'?-Math.abs(i-3)*.018:0,wave*.025);
                });
            }
        }
        return true;
    }
    function setNestReady(residentId,ready){
        if(typeof ready!=='boolean')return false;
        const n=[...nests.values()].find(x=>x.residentId===residentId);
        if(!n)return false;
        n.egg.visible=ready;return true;
    }
    updateChickenVisuals();
    return {id:6,tile,definition,level,garden,obstacles,paths,layout,coop,nests,shop,feeder,waterStation,flock,residents,worms,careHearts,showCareHearts,
        updateChickenVisuals,setNestReady};
}
