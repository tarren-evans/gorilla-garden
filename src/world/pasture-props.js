import {closeGable} from './carpentry.js';
import * as THREE from 'three';
import {getGardenMaterial} from './materials.js';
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
function makeHearts(parent,id,kind="pig"){
    return {elapsed:Infinity,particles:[0xf44c70,0xff81ac,0xe63f5c].map((color,i)=>{
        const s=new THREE.Sprite(new THREE.SpriteMaterial({map:heartMap(),color,transparent:true,depthWrite:false,opacity:0}));
        s.name=kind+'-heart-'+id+'-'+i;s.visible=false;parent.add(s);return s;
    })};
}
function shelter(parent,s,dairy=false){
 const g=groupAt(parent,s);
 box(g,0,.20,0,5.98,.20,3.34,wood);
 box(g,0,1.35,-1.55,5.80,2.20,.16,0xbc955e);
 for(const side of [-1,1]){
  box(g,side*2.82,1.35,0,.16,2.20,3.12,0xbc955e);
  box(g,side*2.82,1.35,1.48,.19,2.20,.19,trim);
  const roof=box(g,side*1.47,2.65,0,2.94,.15,3.36,dairy?0xb43d34:0x91614d,'paint');roof.rotation.z=-side*.12;
 }
    closeGable(g,5.75,3.09,2.41,2.48,2.82);
 box(g,0,2.39,1.48,5.55,.35,.14,trim);
 sign(g,dairy?'DAIRY BARN':'PIG SHELTER',0,2.4,1.57,3.5,.32);
 if(dairy){
  for(const x of [-.88,.88])box(g,x,.62,0,.09,.6,2.25,trim);
 }
 for(let i=0;i<3;i++)mesh(g,oval,0xd6b96b,[(i-1)*1.75,.36,0],[.72,.06,.72],'soil','straw-bed');
 return g;
}
function shop(parent,s,dairy=false){
 const g=groupAt(parent,s);
 box(g,0,.22,0,3.80,.23,3.18,wood);box(g,0,1.39,-1.44,3.66,2.18,.14,0xbc955e);
 for(const side of [-1,1]){
  box(g,side*1.76,1.39,0,.16,2.18,2.90,0xbc955e);
  box(g,side*1.76,1.39,1.34,.17,2.18,.17,trim);
  const roof=box(g,side*.91,2.70,0,1.90,.15,3.22,dairy==='ranch'?0x287368:dairy?0x4984aa:0x9a664c,'paint');roof.rotation.z=-side*.12;
 }
    closeGable(g,3.6,2.85,2.44,2.59,2.8);
 box(g,0,.76,.90,3.60,.85,.78,wood);box(g,0,1.20,.90,3.70,.14,.90,trim);
 sign(g,dairy==='ranch'?'RANCH SHOP':dairy?'DAIRY SHOP':'PIG SHOP',0,2.35,1.47,2.8,.36);
 return g;
}
function trough(parent,s,water){
 const g=groupAt(parent,s);
 box(g,0,.20,0,1.84,.17,1.22,dark);box(g,0,.31,0,1.76,.13,1.16,wood);
 for(const side of [-1,1]){box(g,side*.81,.44,0,.14,.25,1.18,trim);box(g,0,.44,side*.52,1.70,.25,.14,trim);}
 const surface=box(g,0,.43,0,1.52,.05,.86,water?0x55b9ec:0xc9ab6a,water?'water':'soil',water?'drinking-water':s.id);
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
function hayBale(parent,s){
 const g=groupAt(parent,s);
 box(g,0,.46,0,1.16,.72,1.06,0xd4b05e,'straw','hay-bale');
 for(const x of [-.32,.32])box(g,x,.47,0,.065,.74,1.08,0x997542,null,'hay-twine');
 return g;
}
export {shelter,shop,trough,hayBale,makeHearts,sleepSymbols,groupAt,box,dark,sign,textMap};
