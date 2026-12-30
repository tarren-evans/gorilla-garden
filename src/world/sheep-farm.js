import * as THREE from 'three';
import {createGarden} from './garden.js';
import {getGardenMaterial} from './materials.js';
import {sheepFarmLayout,sheepRoute,sheepRestRoute,sheepRestPose,sheepFlowerSites} from './sheep-layout.js';
import {createSheepModel,SHEEP_POSES} from './sheep-visuals.js';

const cube=new THREE.BoxGeometry(1,1,1),oval=new THREE.SphereGeometry(1,12,8);
const wood=0xb77b42,trim=0xe8cd95,dark=0x805332;
function mesh(parent,geometry,color,position,scale,surface=null,name=''){
    const m=new THREE.Mesh(geometry,getGardenMaterial(color,surface));m.position.set(...position);m.scale.set(...scale);m.name=name;parent.add(m);return m;
}
const box=(p,x,y,z,w,h,d,c,s='wood',name='')=>mesh(p,cube,c,[x,y,z],[w,h,d],s,name);
function groupAt(parent,s){const g=new THREE.Group();g.name=s.id;g.position.set(s.x,0,s.z);parent.add(g);return g;}
function textMap(text,w=512,h=112,ready=false){
    if(typeof document==='undefined')return null;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');if(!ctx)return null;
    ctx.fillStyle=ready?'#315e2a':'#805332';ctx.fillRect(0,0,w,h);ctx.strokeStyle=ready?'#ffe08a':'#edc886';ctx.lineWidth=5;ctx.strokeRect(4,4,w-8,h-8);
    ctx.fillStyle=ready?'#fff1a8':'#fff4cf';ctx.font='bold '+Math.floor(h*.52)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h/2,w-22);
    const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function sign(parent,text,x,y,z,w,h,facing=1){
    box(parent,x,y,z,w,h,.08,dark);
    const map=textMap(text);if(!map)return;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(w*.96,h*.9),new THREE.MeshBasicMaterial({map}));
    face.position.set(x,y,z+facing*.042);face.rotation.y=facing===1?0:Math.PI;parent.add(face);
}
function nameLabel(parent,text){
    const map=textMap(text,256,80);if(!map)return;
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true}));s.name='resident-name';s.scale.set(1.27,.4,1);s.position.y=1.92;parent.add(s);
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
        s.name='sheep-heart-'+id+'-'+i;s.visible=false;parent.add(s);return s;
    })};
}
function shelter(parent,s,layout){
 const g=groupAt(parent,s),stalls=new Map();
 // Open-front common shelter, six ground-level straw pads inside its reserved footprint.
 box(g,0,.19,0,7.16,.18,3.56,wood);
 box(g,0,1.45,-1.64,7.00,2.36,.16,0xbc955e);
 for(const side of [-1,1]){
  box(g,side*3.44,1.45,0,.16,2.36,3.44,0xbc955e);
  box(g,side*3.44,1.45,1.60,.19,2.36,.19,trim);
  const roof=box(g,side*1.78,2.85,0,3.58,.16,3.64,0x587a47,'paint');roof.rotation.z=-side*.14;
 }
 box(g,0,3.12,0,.22,.14,3.62,dark);
 box(g,0,2.52,1.62,6.94,.36,.16,trim);
 sign(g,'SHEEP SHELTER',0,2.53,1.72,3.7,.34);
 for(const site of layout.stalls){
  const n=new THREE.Group();n.name=site.id;n.position.set(site.x-s.x,0,site.z-s.z);g.add(n);
  box(n,0,.31,0,.99,.10,1.72,0x9c7945);
  mesh(n,oval,0xd8ba68,[0,.40,0],[.47,.07,.79],'soil','straw-bed');
  sign(n,layout.residents.find(r=>r.id===site.residentId).name,0,1.25,-.74,.9,.22);
  stalls.set(site.id,{residentId:site.residentId,group:n});
 }
 return {group:g,stalls};
}
function shop(parent,s){
 const g=groupAt(parent,s);
 box(g,0,.22,0,4.18,.24,3.19,wood);
 box(g,0,1.48,-1.46,4.02,2.3,.15,0xbc955e);
 for(const side of [-1,1]){
  box(g,side*1.94,1.48,0,.17,2.3,2.94,0xbc955e);
  box(g,side*1.94,1.48,1.38,.18,2.3,.18,trim);
  const roof=box(g,side*1.03,2.79,0,2.12,.15,3.22,0x79914c,'paint');roof.rotation.z=-side*.14;
 }
 box(g,0,.76,.87,4.02,.85,.87,wood);box(g,0,1.22,.87,4.11,.14,1.03,trim);
 for(const x of [-1.3,0,1.3]){
  box(g,x,1.42,.81,.73,.28,.63,0xab8141);
  for(let j=0;j<3;j++)mesh(g,oval,0xf4ead1,[x+(j-1)*.16,1.63,.81],[.14,.15,.23],null,'wool-bundle');
 }
 sign(g,'SHEEP SHOP',0,2.44,1.48,3.3,.42);
 return g;
}
function trough(parent,s,water){
 const g=groupAt(parent,s);
 box(g,0,.19,0,2.42,.16,1.24,dark);
 box(g,0,.30,0,2.37,.13,1.18,wood);
 for(const side of [-1,1]){
  box(g,side*1.12,.45,0,.16,.28,1.24,trim);
  box(g,0,.45,side*.54,2.39,.28,.16,trim);
 }
 const surface=box(g,0,.43,0,2.05,.055,.89,water?0x55b9ec:0xc7a66b,water?'water':'soil',water?'drinking-water':'sheep-feed');
 if(!water)for(let i=0;i<9;i++)mesh(g,oval,0xd9bb66,[(i-4)*.21,.51,.04*Math.sin(i)],[.12,.07,.16],'soil','feed');
 for(const x of [-.65,.65])box(g,x,.72,.48,.13,.35,.13,dark);
 sign(g,water?'WATER':'FEED',0,.89,.48,1.5,.29,-1);
 return {group:g,surface};
}
let sleepTexture;
function getSleepTexture(){
 if(sleepTexture)return sleepTexture;
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 ctx.font='bold 100px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.lineWidth=8;ctx.strokeStyle='#50739c';ctx.strokeText('Z',64,66);
 ctx.fillStyle='#ffffff';ctx.fillText('Z',64,66);
 sleepTexture=new THREE.CanvasTexture(canvas);sleepTexture.colorSpace=THREE.SRGBColorSpace;
 return sleepTexture;
}
function sleepSymbols(parent,id){
 const group=new THREE.Group();group.name='sleep-symbols-'+id;parent.add(group);
 const texture=getSleepTexture();
 for(let i=0;i<3;i++){
  const z=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,color:0xffffff,transparent:true,depthWrite:false,opacity:.9}));
  z.name='sleep-z';z.visible=false;group.add(z);
 }
 return group;
}
function wildflowers(parent,layout){
 const g=new THREE.Group();g.name='Meadow wildflowers';parent.add(g);
 const colors=[0xf5a9d0,0xf4e7a2,0xe2c6f0,0xfff6e1];
 for(const p of sheepFlowerSites(layout)){
  box(g,p.x,.10+p.height/2,p.z,.035,p.height,.035,0x478641,'leaf');
  mesh(g,oval,colors[p.color],[p.x,.1+p.height,p.z],[.105,.045,.105],null,'wildflower');
  mesh(g,oval,0xf6cf4c,[p.x,.13+p.height,p.z],[.042,.03,.042],null,'flower-center');
 }
 return g;
}
export function createSheepFarm(parent,{pigPreview=false}={}){
 const layout=sheepFarmLayout({pigPreview}),{tile,definition,level,obstacles}=layout;
 const garden=createGarden(parent,level,{south:0,...layout.openings});
 garden.group.name='Farm 09 - Sheep Meadow';garden.group.position.set(tile.x,0,tile.z);
 const find=id=>layout.structures.find(s=>s.id===id);
 const {group:sheepShelter,stalls}=shelter(garden.group,find('sheep-shelter'),layout);
 const farmShop=shop(garden.group,find('sheep-shop')),feeder=trough(garden.group,find('sheep-feeder'),false),waterStation=trough(garden.group,find('sheep-water'),true);
 const flowers=wildflowers(garden.group,layout);
 const residents=new Map(),careHearts=new Map(),flock=new THREE.Group();flock.name='Permanent sheep residents';garden.group.add(flock);
 for(const [index,site] of layout.residents.entries()){
  const group=new THREE.Group();group.name='resident-'+site.id;flock.add(group);
  const model=createSheepModel(site.id);model.setFleece(0);group.add(model.root);nameLabel(group,site.name);
  const sleepZ=sleepSymbols(group,site.id);
  residents.set(site.id,{site,index,group,model,sleepZ,resting:false});careHearts.set(site.id,makeHearts(flock,site.id));
 }
 function updateHearts(r,delta){
  const h=careHearts.get(r.site.id);if(!Number.isFinite(h.elapsed))return;
  h.elapsed+=Math.min(delta,.25);
  h.particles.forEach((s,i)=>{
   const t=(h.elapsed-i*.12)/1.15;s.visible=t>=0&&t<1;if(!s.visible)return;
   s.material.opacity=1-Math.max(0,(t-.44)/.56);
   s.position.set(r.group.position.x+(i-1)*(.26+t*.18),r.group.position.y+1.85+t*.98+i*.1,r.group.position.z-.1);
   const size=(.32+i*.025)*(1+.18*t);s.scale.set(size,size,1);
  });if(h.elapsed>=1.4)h.elapsed=Infinity;
 }
 function showCareHearts(id){const r=residents.get(id);if(!r)return false;careHearts.get(id).elapsed=0;updateHearts(r,0);return true;}
 function setFleece(id,fraction){const r=residents.get(id);if(!r||!Number.isFinite(fraction)||fraction<0||fraction>1)return false;r.model.setFleece(fraction);return true;}
 let clock=0;
 function updateSheepVisuals(delta=0,override=null){
  if(!Number.isFinite(delta)||delta<0||override!==null&&!SHEEP_POSES.includes(override))return false;
  clock+=Math.min(delta,.25);
  for(const r of residents.values()){
   const stall=layout.stalls.find(s=>s.id===r.site.stallId);
   const route=sheepRestRoute(r.site,r.index,clock,stall);
   const p=override==='rest'?sheepRestPose(stall):override!==null?
    {...sheepRoute(r.site,r.index,override==='walk'?clock:0),ground:.10,scale:1,resting:false}:route;
   const pose=override??route.pose;
   r.group.position.set(p.x,p.ground,p.z);r.group.rotation.y=p.yaw;
   r.model.root.scale.setScalar(r.model.resident.appearance.size*p.scale);
   r.resting=p.resting;
   r.model.setPose(pose,clock+r.index*.5);
   r.sleepZ.children.forEach((z,i)=>{
    z.visible=r.resting;
    const t=((clock*.45+i/3)%1);
    z.position.set(.13+i*.13,1.35+t*.62,.05);
    const size=.21+.10*t;z.scale.set(size,size,1);z.material.opacity=.9*(1-t*.7);
   });
   updateHearts(r,delta);
  }return true;
 }
 updateSheepVisuals();
 return {id:9,tile,definition,level,garden,layout,obstacles,shelter:sheepShelter,stalls,shop:farmShop,feeder,waterStation,flowers,residents,careHearts,showCareHearts,setFleece,updateSheepVisuals};
}
