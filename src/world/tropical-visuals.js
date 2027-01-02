import * as THREE from 'three';
import {getGardenMaterial} from './materials.js';
import {TROPICAL_CROP_DEFINITIONS as crops} from '../data/tropical-crops.js';

const pineapple=new THREE.SphereGeometry(1,18,14);
const oval=new THREE.SphereGeometry(1,12,8),stem=new THREE.CylinderGeometry(.78,1,1,10);
// Bend a single closed skin along the stem-to-tip arc. The last three
// latitude rings at each end round over without overlapping cap meshes.
function bananaSkin(){
 const arc=new THREE.QuadraticBezierCurve3(
  new THREE.Vector3(),new THREE.Vector3(.06,-.58,0),new THREE.Vector3(.54,-.37,0));
 const skin=new THREE.SphereGeometry(1,12,18);
 const {position,normal,uv}=skin.attributes;
 for(let i=0;i<position.count;i++){
  const row=18*(1-uv.getY(i)),t=THREE.MathUtils.clamp((row-3)/12,0,1);
  const angle=(row-3-12*t)*Math.PI/6;
  const a=arc.getPointAt(t),dir=arc.getTangentAt(t);
  const phi=2*Math.PI*uv.getX(i),r=.082+.021*Math.sin(t*Math.PI);
  const across=-Math.cos(phi)*Math.cos(angle),depth=Math.sin(phi)*Math.cos(angle);
  const nx=-dir.y*across+dir.x*Math.sin(angle),ny=dir.x*across+dir.y*Math.sin(angle);
  position.setXYZ(i,a.x+r*nx,a.y+r*ny,r*depth);
  normal.setXYZ(i,nx,ny,depth);
  uv.setXY(i,row/18,uv.getX(i));
 }
 return skin;
}
const banana=bananaSkin();
const soil=new THREE.BoxGeometry(3.15,.015,3.15);
function group(parent,x=0,y=0,z=0){
 const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;
}
function piece(parent,geo,color,x,y,z,w,h,d,surface=null){
 const m=new THREE.Mesh(geo,getGardenMaterial(color,surface));
 m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;
}
// A curved blade with a raised central rib and tapered tip.
function blade(){
 const v=[],indices=[],uv=[];
 for(let i=0;i<=10;i++){
  const t=i/10,w=.22*Math.sin(Math.PI*t)**.72,y=t*(1.38-1.6*t);
  uv.push(0,t,.5,t,1,t);
  v.push(t,y,-w,t,y+.28*w,0,t,y,w);
  if(i)for(let j=0;j<2;j++){
   const a=3*(i-1)+j;
   indices.push(a,a+1,a+3,a+1,a+4,a+3);
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(indices);g.computeVertexNormals();
 return g;
}
const leaf=blade();
const greens=[0x258454,0x54a635,0x19754a,0x83bc39].map(color=>Object.assign(getGardenMaterial(color,'leaf').clone(),{side:THREE.DoubleSide}));
function rosette(parent,y,n,length,width,angle){
 for(let i=0;i<n;i++){
  const axis=group(parent,0,y,0);axis.rotation.y=i*2*Math.PI/n;
  const m=new THREE.Mesh(leaf,greens[i%4]);axis.add(m);
  m.scale.set(length,.65*length,width);m.rotation.z=angle+(i%3)*.13;
 }
}
export function decorateTropics(parent){
 for(const [i,[x,z]] of [[-10,9],[10,9],[10,-9],[-5,10]].entries()){
  const palm=group(parent,x,.1,z);palm.name='palm-'+i;
  const height=3.3+i*.26;
  piece(palm,stem,0xa07644,0,height/2,0,.26,height,.26,'wood');
  rosette(palm,height,9,2.28,1.42,-.28);
  for(let j=-1;j<=1;j++)piece(palm,oval,0x866033,j*.24,height-.22,.24,.17,.21,.17);
 }
 for(const x of [-11.35,11.35])for(const z of [-5,-3,3,5,7]){
  const clump=group(parent,x,.12,z);
  rosette(clump,0,6,.68,.8,.25);
  for(let i=0;i<5;i++){
   const a=i*Math.PI*.4;
   piece(clump,oval,z>0?0xfa5669:0xff9541,.16*Math.cos(a),.45,.16*Math.sin(a),.13,.09,.13,'petal');
  }
  piece(clump,oval,0xffdc54,0,.53,0,.1,.09,.1,'pollen');
 }
}
export function createTropicalVisual(plot){
 const root=group(plot.group,0,.42),plant=group(root),fruit=group(plant);
 const wet=piece(root,soil,0x553322,0,.002,0,1,1,1,'wetSoil');
 const tree=plot.cropType==='banana',spec=crops[plot.cropType];
 const ripe=getGardenMaterial(0xffcc30,plot.cropType),green=getGardenMaterial(0x90be34,plot.cropType);
 const skins=[];
 if(tree){
  piece(plant,stem,0x80943a,0,1.08,0,.21,2.16,.21,'bark');
  rosette(plant,2.06,8,1.53,1.7,-.22);
  rosette(plant,2.05,4,1.16,1.42,.6);
  for(let i=0;i<4;i++){
   const b=group(fruit,0,1.76,0);b.rotation.y=i*Math.PI/2+.55;
   piece(b,stem,0x648139,.28,.08,0,.06,.64,.06,'leaf').rotation.z=1.16;
   const skin=piece(b,banana,0xffcc30,.55,-.04,0,1,1,1);
   skins.push(skin);
   piece(b,oval,0x603a25,1.166,-.378,0,.038,.046,.05);
  }
 }else{
  for(const x of [-.72,.72]){
   const base=group(plant,x,0,0);
   rosette(base,.015,10,.86,.65,.25);rosette(base,.06,7,.69,.61,.75);
   const p=group(fruit,x,.83,0);
   skins.push(piece(p,pineapple,0xffcc30,0,0,0,.333,.474,.333));
   rosette(p,.39,7,.49,.4,.99);
  }
 }
 function update(state){
  plant.visible=!!state&&state.stage!=='empty';
  wet.visible=plant.visible&&state.stage!=='planted';
  if(!plant.visible){fruit.visible=false;return;}
  const t=state.elapsed/(state.established?spec.regrowthSeconds:spec.growthSeconds);
  plant.scale.setScalar(state.established?1:.22+.78*Math.min(1,t*1.5));
  const mature=state.stage==='mature';
  fruit.visible=mature||state.stage==='growing';
  for(const skin of skins){
   skin.material=mature?ripe:green;
  }
  fruit.scale.setScalar(mature?1:.86);
 }
 update(null);
 return {root,plant,wet,fruit,skins,update};
}
