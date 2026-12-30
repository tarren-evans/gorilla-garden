import * as THREE from 'three';
import {createGarden} from './garden.js';
import {getGardenMaterial} from './materials.js';
import {pigFarmLayout,pigRoute,pigRestRoute,pigRestPose} from './pig-layout.js';
import {createPigMud} from './pig-mud.js';
import {createPigModel,PIG_POSES} from './pig-visuals.js';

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
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true}));s.name='resident-name';s.scale.set(1.27,.4,1);s.position.y=1.60;parent.add(s);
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
        s.name='pig-heart-'+id+'-'+i;s.visible=false;parent.add(s);return s;
    })};
}
function shelter(parent,s){
 const g=groupAt(parent,s);
 box(g,0,.20,0,5.98,.20,3.34,wood);
 box(g,0,1.35,-1.55,5.80,2.20,.16,0xbc955e);
 for(const side of [-1,1]){
  box(g,side*2.82,1.35,0,.16,2.20,3.12,0xbc955e);
  box(g,side*2.82,1.35,1.48,.19,2.20,.19,trim);
  const roof=box(g,side*1.47,2.65,0,2.94,.15,3.36,0x91614d,'paint');roof.rotation.z=-side*.12;
 }
 box(g,0,2.39,1.48,5.55,.35,.14,trim);
 sign(g,'PIG SHELTER',0,2.4,1.57,3.5,.32);
 for(let i=0;i<3;i++)mesh(g,oval,0xd6b96b,[(i-1)*1.75,.36,0],[.72,.06,.72],'soil','straw-bed');
 return g;
}
function shop(parent,s){
 const g=groupAt(parent,s);
 box(g,0,.22,0,3.80,.23,3.18,wood);box(g,0,1.39,-1.44,3.66,2.18,.14,0xbc955e);
 for(const side of [-1,1]){
  box(g,side*1.76,1.39,0,.16,2.18,2.90,0xbc955e);
  box(g,side*1.76,1.39,1.34,.17,2.18,.17,trim);
  const roof=box(g,side*.91,2.70,0,1.90,.15,3.22,0x9a664c,'paint');roof.rotation.z=-side*.12;
 }
 box(g,0,.76,.90,3.60,.85,.78,wood);box(g,0,1.20,.90,3.70,.14,.90,trim);
 sign(g,'PIG SHOP',0,2.35,1.47,2.8,.36);
 return g;
}
function trough(parent,s,water){
 const g=groupAt(parent,s);
 box(g,0,.20,0,1.84,.17,1.22,dark);box(g,0,.31,0,1.76,.13,1.16,wood);
 for(const side of [-1,1]){box(g,side*.81,.44,0,.14,.25,1.18,trim);box(g,0,.44,side*.52,1.70,.25,.14,trim);}
 const surface=box(g,0,.43,0,1.52,.05,.86,water?0x55b9ec:0xc9ab6a,water?'water':'soil',water?'drinking-water':'pig-feed');
 for(const x of [-.56,.56])box(g,x,.72,.48,.12,.35,.12,dark);
 sign(g,water?'WATER':'FEED',0,.89,.48,1.20,.28,-1);
 return {group:g,surface};
}
let sleepTexture;
function getSleepTexture(){
 if(sleepTexture)return sleepTexture;
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 ctx.font='bold 100px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.lineWidth=8;ctx.strokeStyle='#50739c';ctx.strokeText('Z',64,66);ctx.fillStyle='#ffffff';ctx.fillText('Z',64,66);
 sleepTexture=new THREE.CanvasTexture(canvas);sleepTexture.colorSpace=THREE.SRGBColorSpace;return sleepTexture;
}
function sleepSymbols(parent,id){
 const g=new THREE.Group();g.name='sleep-symbols-'+id;parent.add(g);
 const texture=getSleepTexture();
 for(let i=0;i<3;i++){
  const z=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,color:0xffffff,transparent:true,depthWrite:false,opacity:.9}));
  z.name='sleep-z';z.visible=false;g.add(z);
 }
 return g;
}
function pitSign(parent,s){
 const g=groupAt(parent,s);
 for(const x of [-.72,.72])box(g,x,.68,0,.13,1.15,.13,dark);
 sign(g,'THE PIT',0,1.34,0,1.88,.46);
 return g;
}
function hayBale(parent,s){
 const g=groupAt(parent,s);
 box(g,0,.46,0,1.16,.72,1.06,0xd4b05e,'soil','hay-bale');
 for(const x of [-.32,.32])box(g,x,.47,0,.065,.74,1.08,0x997542,null,'hay-twine');
 return g;
}
export function createPigFarm(parent,{farm1Shortcut=false}={}){
 const layout=pigFarmLayout({farm1Shortcut}),{tile,definition,level,obstacles}=layout;
 const garden=createGarden(parent,level,{south:0,...layout.openings});
 garden.group.name='Farm 10 - Pig Farm';garden.group.position.set(tile.x,0,tile.z);
 const find=id=>layout.structures.find(s=>s.id===id);
 const pigShelter=shelter(garden.group,find('pig-shelter')),farmShop=shop(garden.group,find('pig-shop'));
 const feeder=trough(garden.group,find('pig-feeder'),false),waterStation=trough(garden.group,find('pig-water'),true);
 const hayBales=[hayBale(garden.group,find('pig-hay-west')),hayBale(garden.group,find('pig-hay-east'))];
 const pitMarker=pitSign(garden.group,find('pig-pit-sign'));
 const mud=createPigMud(garden.group,layout.mud),residents=new Map(),careHearts=new Map(),herd=new THREE.Group();
 herd.name='Permanent pig residents';garden.group.add(herd);
 for(const [index,site] of layout.residents.entries()){
  const group=new THREE.Group();group.name='resident-'+site.id;herd.add(group);
  const model=createPigModel(site.id);group.add(model.root);nameLabel(group,site.name);
  const sleepZ=sleepSymbols(group,site.id);
  residents.set(site.id,{site,index,group,model,sleepZ,resting:false});careHearts.set(site.id,makeHearts(herd,site.id));
 }
 function updateHearts(r,delta){
  const h=careHearts.get(r.site.id);if(!Number.isFinite(h.elapsed))return;
  h.elapsed+=Math.min(delta,.25);
  h.particles.forEach((s,i)=>{
   const t=(h.elapsed-i*.12)/1.15;s.visible=t>=0&&t<1;if(!s.visible)return;
   s.material.opacity=1-Math.max(0,(t-.44)/.56);
   s.position.set(r.group.position.x+(i-1)*(.26+t*.18),r.group.position.y+1.45+t*.98+i*.1,r.group.position.z-.1);
   const size=(.32+i*.025)*(1+.18*t);s.scale.set(size,size,1);
  });if(h.elapsed>=1.4)h.elapsed=Infinity;
 }
 function showCareHearts(id){const r=residents.get(id);if(!r)return false;careHearts.get(id).elapsed=0;updateHearts(r,0);return true;}
 let clock=0;
 function updatePigVisuals(delta=0,override=null){
  if(!Number.isFinite(delta)||delta<0||override!==null&&!PIG_POSES.includes(override))return false;
  clock+=Math.min(delta,.25);
  for(const r of residents.values()){
   const route=pigRestRoute(r.site,r.index,clock);
   const p=override==='rest'?pigRestPose(r.index):override!==null?
    {...pigRoute(r.site,r.index,override==='walk'?clock:0),ground:.10,scale:1,resting:false}:route;
   const pose=override??(route.pose==='idle'?'sniff':route.pose);
   r.group.position.set(p.x,p.ground,p.z);r.group.rotation.y=p.yaw;
   r.model.root.scale.setScalar(r.model.resident.appearance.size*p.scale);
   r.resting=p.resting;r.model.setPose(pose,clock+r.index*.5);
   r.sleepZ.children.forEach((z,i)=>{
    z.visible=r.resting;const t=((clock*.45+i/3)%1);
    z.position.set(.13+i*.13,1.12+t*.62,.05);
    const size=.21+.10*t;z.scale.set(size,size,1);z.material.opacity=.9*(1-t*.7);
   });
   updateHearts(r,delta);
  }return true;
 }
 updatePigVisuals();
 return {id:10,tile,definition,level,garden,layout,obstacles,shelter:pigShelter,shop:farmShop,feeder,waterStation,mud,hayBales,pitMarker,residents,careHearts,showCareHearts,updatePigVisuals};
}
