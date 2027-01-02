import * as T from 'three';
import {FARM_TILES} from './registry.js';
import {getSurfaceTexture} from './materials.js';

// One shared model per crop. The distant version retains the head and silhouette.
function stalk(sunflower,near){
 const xyz=[],rgb=[],color=new T.Color();
 function tri(a,b,c,tint){
  xyz.push(...a,...b,...c);
  color.setHex(tint);
  for(let i=0;i<3;i++)color.toArray(rgb,rgb.length);
 }
 const top=sunflower?1.57:1.89;
 for(let j=0;j<2;j++){
  const x=j ? .034:0,z=j?0:.034;
  tri([-x,0,-z],[x,0,z],[x*.5,top,z*.5],0x548735);
  tri([-x,0,-z],[x*.5,top,z*.5],[-x*.5,top,-z*.5],0x719d34);
 }
 const count=near?8:5;
 for(let j=0;j<count;j++){
  const a=j*2.4,x=Math.sin(a),z=Math.cos(a),t=j/count;
  const y=.22+t*top*.65,length=(sunflower ? .44:.77)*(1-.35*t);
  const mid=y+(sunflower ? .16:.37),w=sunflower ? .15:.10;
  const left=[x*length*.57-z*w,mid,z*length*.57+x*w],right=[x*length*.57+z*w,mid,z*length*.57-x*w];
  tri([0,y,0],left,right,j%2?0x578d25:0x699c2b);
  tri(left,[length*x,mid-.13,length*z],right,j%2?0x91bd37:0x7bad2e);
 }
 if(sunflower){
  const n=near?12:8;
  const rim=(i,r,d=0)=>[r*Math.cos(i*2*Math.PI/n),top+r*Math.sin(i*2*Math.PI/n),d-r*.28*Math.sin(i*2*Math.PI/n)];
  for(let i=0;i<n;i++){
   const a=rim(i,.152),b=rim(i+1,.152);
   tri([0,top,.045],a,b,i%2?0x67371d:0x824720);
   if(near){
    const l=rim(i-.13,.25),r=rim(i+1.13,.25);
    tri(a,l,r,0xffb51c);tri(a,r,b,0xffc628);
    tri(l,rim(i+.5,.302,.018),r,0xffdc3e);
   }else tri(a,rim(i+.5,.34),b,0xffc119);
  }
 }else{
  for(const side of [-1,1]){
   const x=side*.15,y=.99+side*.18;
   tri([0,y,.06],[x-.09,y+.23,.06],[x+.09,y+.23,.06],0x5d8d2c);
   tri([x-.09,y+.23,.06],[x+.09,y+.23,.06],[x*1.27,y+.48,.06],0xffbf28);
   tri([0,1.73,0],[side*.055,1.78,0],[side*.15,2.04,0],0xf5cd69);
  }
  tri([-.046,1.83,0],[.046,1.83,0],[0,2.13,0],0xffdf89);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 g.computeVertexNormals();
 return g;
}

function furrows(){
 const g=new T.PlaneGeometry(23.4,23.4,13*4,1);
 g.rotateX(-Math.PI/2);
 const p=g.attributes.position,colors=[];
 for(let i=0;i<p.count;i++){
  const ridge=Math.cos(p.getX(i)*Math.PI/0.9);
  p.setY(i,.145+.055*ridge);
  const k=.82+.18*ridge;
  colors.push(k,k,k);
  g.attributes.uv.setXY(i,p.getX(i)*.34,p.getZ(i)*.34);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();
 return g;
}

export function createSeasonalFields(parent){
 const fields=new Map(),rows=furrows();
 const soil=new T.MeshLambertMaterial({map:getSurfaceTexture('soil'),color:0xb77c4d,vertexColors:true});
 const foliage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const models=[false,true].map(flower=>[stalk(flower,true),stalk(flower,false)]);
 for(const tile of FARM_TILES){
  if(tile.initiallyUnlocked)continue;
  const flower=(tile.column+2*tile.row)%4<2;
  const field=new T.Group();
  field.name='Future farm '+tile.id;
  field.userData.crop=flower?'sunflower':'corn';
  field.position.set(tile.x,0,tile.z);
  field.rotation.y=(tile.column+tile.row)%2?Math.PI/2:0;
  const bed=new T.Mesh(rows,soil);
  field.add(bed);
  const detail=new T.LOD();
  let seed=193*tile.id;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const plants=models[Number(flower)].map(g=>new T.InstancedMesh(g,foliage,13*19));
  const dummy=new T.Object3D(),tint=new T.Color();
  let i=0;
  for(let row=-6;row<=6;row++)for(let col=-9;col<=9;col++){
   const x=row*1.8+(rand()-.5)*.13,z=col*1.21+(rand()-.5)*.21;
   const gate=Math.min(Math.abs(x),Math.abs(z))<2.6&&Math.max(Math.abs(x),Math.abs(z))>8;
   dummy.position.set(x,.18,z);
   dummy.rotation.set(.08*(rand()-.5),-.64-field.rotation.y+(rand()-.5)*(flower?1.24:3.5),.14*(rand()-.5));
   dummy.scale.set(.96+.25*rand(),(.83+.29*rand())*(gate ? .56:1),1);
   dummy.updateMatrix();
   tint.setRGB(.83+.17*rand(),.83+.17*rand(),.83+.17*rand());
   for(const crop of plants){crop.setMatrixAt(i,dummy.matrix);crop.setColorAt(i,tint);}
   i++;
  }
  detail.addLevel(plants[0],0);detail.addLevel(plants[1],40,.12);
  detail.addLevel(new T.Group(),110,.08);
  field.add(detail);
  parent.add(field);
  fields.set(tile.id,field);
 }
 return function clearField(id){
  const field=fields.get(id);
  if(!field)return;
  field.removeFromParent();
  field.traverse(node=>{if(node.isInstancedMesh)node.dispose();});
  fields.delete(id);
  if(!fields.size){
   for(const g of models.flat())g.dispose();
   rows.dispose();soil.dispose();foliage.dispose();
  }
 };
}
