import * as THREE from 'three';
import {createGarden} from './garden.js';
import {getGardenMaterial} from './materials.js';
import {createCarrotVisualFactory} from './carrot-visuals.js';
import {rabbitFarmLayout,rabbitRoute,rabbitRestRoute} from './rabbit-layout.js';
import {createRabbitModel} from './rabbit-visuals.js';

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
function sign(parent,text,x,y,z,w,h){
    box(parent,x,y,z,w,h,.08,dark);
    const map=textMap(text);if(!map)return;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(w*.96,h*.9),new THREE.MeshBasicMaterial({map}));
    face.position.set(x,y,z-.042);face.rotation.y=Math.PI;parent.add(face);
}
function nameLabel(parent,text){
    const map=textMap(text,256,80);if(!map)return;
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true}));s.name='resident-name';s.scale.set(1.27,.4,1);s.position.y=1.65;parent.add(s);
}
function createHutch(parent,s,layout){
 const g=groupAt(parent,s),stalls=new Map();
 box(g,0,.20,0,5.84,.20,3.02,wood);
 box(g,0,1.24,1.38,5.64,1.9,.16,0xc39b63);
 for(const side of [-1,1]){
  box(g,side*2.72,1.24,0,.16,1.9,2.92,0xc39b63);
  box(g,side*2.72,1.24,-1.31,.20,1.9,.20,trim);
  // Roof is contained in the reserved footprint even after rotation.
  const roof=box(g,side*1.40,2.49,0,2.86,.14,3.04,0x7d9161,'paint');roof.rotation.z=-side*.13;
 }
 box(g,0,2.68,0,.22,.12,3.04,dark);
 box(g,0,2.11,-1.33,5.60,.38,.14,trim);
 sign(g,'RABBIT HUTCH',0,2.12,-1.43,3.55,.35);
 // Ground-level individual resting spaces, no elevated nests.
 for(const site of layout.stalls){
  const n=new THREE.Group();n.name=site.id;n.position.set(site.x-s.x,0,site.z-s.z);g.add(n);
  box(n,0,.30,0,.76,.17,1.42,wood);
  box(n,0,.70,.62,.76,.80,.10,dark);
  for(const side of [-1,1])box(n,side*.35,.70,0,.06,.80,1.34,trim);
  mesh(n,oval,0xcbb064,[0,.42,0],[.33,.055,.58],'soil','bedding');
  sign(n,layout.residents.find(r=>r.id===site.residentId).name,0,1.27,-.63,.70,.18);
  stalls.set(site.id,{residentId:site.residentId,group:n});
 }
 return {group:g,stalls};
}
function createShop(parent,s,carrotVisuals){
    const g=groupAt(parent,s);
    box(g,0,.22,0,3.96,.23,3.02,wood);
    box(g,0,1.48,1.38,3.82,2.3,.16,0xbc955e);
    for(const side of [-1,1]){
        box(g,side*1.83,1.48,0,.17,2.3,2.8,0xbc955e);
        box(g,side*1.83,1.48,-1.29,.18,2.3,.18,trim);
        const roof=box(g,side*.96,2.79,0,2.02,.15,3.08,0x47796b,'paint');roof.rotation.z=-side*.14;
    }
    box(g,0,.76,-.90,3.80,.85,.86,wood);box(g,0,1.22,-.90,3.95,.14,1.02,trim);
    for(const x of [-1.14,0,1.14]){
        box(g,x,1.43,-.83,.63,.3,.56,0xab8141);
        const {plant}=carrotVisuals.createPlant(g);plant.position.set(x,1.60,-1.04);plant.rotation.x=Math.PI/2;plant.scale.setScalar(.45);
    }
    sign(g,'RABBIT SHOP',0,2.44,-1.45,3.19,.42);
    return g;
}
function trough(parent,s,water,carrotVisuals){
    const g=groupAt(parent,s);
    box(g,0,.19,0,1.64,.16,1.26,dark);
    box(g,0,.30,0,1.58,.13,1.18,wood);
    for(const side of [-1,1]){
        box(g,side*.73,.45,0,.16,.28,1.22,trim);
        box(g,0,.45,side*.54,1.48,.28,.16,trim);
    }
    const surface=box(g,0,.43,0,1.30,.055,.89,water?0x55b9ec:0xc7a66b,water?'water':'soil',water?'drinking-water':'rabbit-feed');
    if(!water)for(let i=0;i<5;i++){
        const {plant}=carrotVisuals.createPlant(g);
        plant.position.set((i-2)*.22,.54,-.20);plant.rotation.set(Math.PI/2,.15*Math.sin(i),0);plant.scale.setScalar(.42);
    }
    for(const x of [-.52,.52])box(g,x,.72,.48,.13,.35,.13,dark);
    sign(g,water?'WATER':'FEED',0,.89,.48,1.26,.29);
    return {group:g,surface};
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
        s.name='rabbit-heart-'+id+'-'+i;s.visible=false;parent.add(s);return s;
    })};
}
// Use the actual shared garden bed geometry, including recessed soil and wooden rim.
function prepareBed(plot,spec,carrotVisuals){
 const meshes=[...plot.group.children];
 if(meshes.length!==5||!meshes.every(m=>m.isMesh))throw new Error('Rabbit bed must use shared garden plot');
 plot.id=spec.id;plot.cropType='carrot';plot.x=spec.x;plot.z=spec.z;plot.group.name=spec.id;plot.group.position.set(spec.x,0,spec.z);
 const bed=new THREE.Group();bed.name=spec.id+'-bed';meshes.forEach(m=>bed.add(m));bed.scale.set(spec.width/2.7,1,spec.depth/2.7);plot.group.add(bed);
 const visual=carrotVisuals.createCrop(plot,{width:spec.width,depth:spec.depth});
 const stages={empty:'empty',planted:'planted',watered:'sprout',growing:'growing',ready:'mature'};
 function setStage(stage){
  if(!Object.hasOwn(stages,stage))return false;
  visual.setState(stages[stage],'regular');return true;
 }
 setStage('empty');return {plot,bed,soil:meshes[0],crop:visual.root,visual,setStage};
}
// Billboard is separate from collision geometry and independent of the rabbits' poses.
function makeCompostIndicator(parent,hutch){
 const indicator=new THREE.Sprite(new THREE.SpriteMaterial({color:0xffffff,transparent:true,depthWrite:false}));
 indicator.name='compost-ready-indicator';indicator.position.set(hutch.x,3.65,hutch.z);
 indicator.scale.set(4.8,.95,1);indicator.visible=false;parent.add(indicator);
 let count=0;
 function setReady(next){
  if(!Number.isInteger(next)||next<0||next>6)return false;
  if(next===count)return true;
  count=next;indicator.visible=count>0;
  indicator.userData.count=count;
  const old=indicator.material.map;
  indicator.material.map=count?textMap('COMPOST READY: '+count,640,128,true):null;
  if(old)old.dispose();
  indicator.material.color.setHex(indicator.material.map?0xffffff:0xf7ce60);
  indicator.material.needsUpdate=true;
  return true;
 }
 indicator.userData.count=0;
 return {indicator,setReady};
}
export function createRabbitFarm(parent,{berryShortcut=false,sheepPreview=false}={}){
 const layout=rabbitFarmLayout({berryShortcut,sheepPreview}),{tile,definition,level,obstacles}=layout;
 const garden=createGarden(parent,level,{south:0,...layout.openings});
 garden.group.name='Farm 08 - Rabbit Garden';garden.group.position.set(tile.x,0,tile.z);
 if(garden.plots.length!==layout.beds.length)throw new Error('Rabbit bed count mismatch');
 const carrotVisuals=createCarrotVisualFactory();
 const beds=new Map(garden.plots.map((p,i)=>[layout.beds[i].id,prepareBed(p,layout.beds[i],carrotVisuals)]));
 const find=id=>layout.structures.find(s=>s.id===id);
 const {group:hutch,stalls}=createHutch(garden.group,find('rabbit-hutch'),layout);
 const {indicator:compostIndicator,setReady:setCompostReady}=makeCompostIndicator(garden.group,find('rabbit-hutch'));
 const shop=createShop(garden.group,find('rabbit-shop'),carrotVisuals),feeder=trough(garden.group,find('rabbit-feeder'),false,carrotVisuals),waterStation=trough(garden.group,find('rabbit-water'),true,carrotVisuals);
 const residents=new Map(),careHearts=new Map(),flock=new THREE.Group();flock.name='Permanent rabbit residents';garden.group.add(flock);
 for(const [index,site] of layout.residents.entries()){
  const group=new THREE.Group();group.name='resident-'+site.id;flock.add(group);const model=createRabbitModel(site.id);group.add(model.root);nameLabel(group,site.name);
  residents.set(site.id,{site,index,group,model});careHearts.set(site.id,makeHearts(flock,site.id));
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
 function updateRabbitVisuals(delta=0,override=null){
  if(!Number.isFinite(delta)||delta<0||override!==null&&!['idle','hop','nibble','groom','sleep'].includes(override))return false;
  clock+=Math.min(delta,.25);
  for(const r of residents.values()){
   const stall=layout.stalls.find(s=>s.id===r.site.stallId);
   const route=override===null?rabbitRestRoute(r.site,r.index,clock,stall):rabbitRoute(r.site,r.index,clock);
   const p=override==='sleep'?{x:stall.x,z:stall.z,yaw:Math.PI,pose:'sleep',ground:.475,scale:.72,resting:true}:route;
   if(override!==null&&override!=='hop'&&override!=='sleep')r.group.position.set(r.site.x,.10,r.site.z);
   else r.group.position.set(p.x,p.ground??.10,p.z);
   r.group.rotation.y=p.yaw;r.model.root.scale.setScalar(p.scale??1);r.resting=p.resting===true;
   const label=r.group.getObjectByName('resident-name');if(label)label.visible=!r.resting&&p.pose!=='settle';
   const phase=(clock+r.index*2.7)%16;
   const pose=override??(p.pose==='idle'?(phase<6?'nibble':phase>12?'groom':'idle'):p.pose);
   r.model.setPose(pose,clock+r.index*.5);updateHearts(r,delta);
  }return true;
 }
 updateRabbitVisuals();return {id:8,tile,definition,level,garden,layout,obstacles,beds,hutch,stalls,shop,feeder,waterStation,residents,careHearts,showCareHearts,compostIndicator,setCompostReady,updateRabbitVisuals};
}
