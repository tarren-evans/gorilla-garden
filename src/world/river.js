import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {headY,headDistance,nearRiverZ,nearRiverY,nearRiverDistance,springX,outletX} from './countryside-water-layout.js';
import {bridgeX} from './homestead-layout.js';
import {getSurfaceTexture} from './materials.js';

// Interpolate the two actual ground triangles under each reed, not a second
// evaluation of the terrain function. The grid is coarser than the riverbank.
function sandBanks(parent,terrain){
 const p=terrain.attributes.position,idx=terrain.index;
 const stride=terrain.parameters.widthSegments+1,step=p.getX(1)-p.getX(0);
 function height(x,z){
  const a=(x-p.getX(0))/step,b=(z-p.getZ(0))/step;
  const k=Math.floor(a)+stride*Math.floor(b),u=a%1,v=b%1;
  return u+v<1?(1-u-v)*p.getY(k)+u*p.getY(k+1)+v*p.getY(k+stride):
   (1-v)*p.getY(k+1)+(1-u)*p.getY(k+stride)+(u+v-1)*p.getY(k+stride+1);
 }
 const xyz=[],uv=[],colors=[];
 const dry=new T.Color(0xffdf99),wet=new T.Color(0xc99b5f);
 function vertex(x,y,z){
  const upstream=x<=springX && z<-12;
  const d=upstream?headDistance(x,z):nearRiverDistance(x,z);
  const level=upstream?headY:nearRiverY;
  const rim=2.25+.22*Math.sin(x*1.3+z)+.12*Math.cos(x*3.5);
  xyz.push(x,y+.009,z);uv.push(x*.61,z*.61);
  const c=dry.clone().lerp(wet,1-T.MathUtils.smoothstep(y-level,-.07,.27));
  colors.push(c.r,c.g,c.b,1-T.MathUtils.smoothstep(d,rim-.47,rim));
 }
 for(let i=0;i<idx.count;i+=3){
  const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);
  const x=p.getX(a),z=p.getZ(a);
  if(x<=springX && z<-12){
   const d=headDistance(x,z);
   if(d>5.2||d< -4)continue;
  }else if(nearRiverDistance(x,z)>5.6)continue;
  const pt=k=>new T.Vector3().fromBufferAttribute(p,k);
  const A=pt(a),B=pt(b),C=pt(c);
  function at(u,v){
   const w=1-u-v;
   vertex(w*A.x+u*B.x+v*C.x,w*A.y+u*B.y+v*C.y,w*A.z+u*B.z+v*C.z);
  }
  for(let u=0;u<1;u+=.25)for(let v=0;v<1-u;v+=.25){
   at(u,v);at(u+.25,v);at(u,v+.25);
   if(u+v<.75){at(u+.25,v);at(u+.25,v+.25);at(u,v+.25);}
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));
 geo.computeVertexNormals();
 const sand=new T.Mesh(geo,new T.MeshLambertMaterial({map:getSurfaceTexture('sand'),vertexColors:true,transparent:true,depthWrite:false}));
 sand.name='Sandy riverbanks';sand.renderOrder=-2;parent.add(sand);
 return height;
}

function bankDetails(parent,height){
 const parts=[],color=new T.Color();
 let seed=714;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function part(shape,x,y,z,w,h,d,tint,angle=0){
  const g=shape.clone();g.scale(w,h,d);g.rotateZ(angle);g.translate(x,y,z);
  const n=g.attributes.position.count,colors=new Float32Array(n*3);
  color.setHex(tint);
  for(let i=0;i<n;i++)color.toArray(colors,i*3);
  g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g);
 }
 const rock=new T.IcosahedronGeometry(1,0);
 const cane=new T.CylinderGeometry(.83,1,1,6).toNonIndexed();
 const blade=new T.ConeGeometry(1,1,4).toNonIndexed();
 const head=new T.SphereGeometry(1,7,5).toNonIndexed();
 for(const sign of [-1,1]){
  for(let x=springX+3;x<outletX-2;x+=3+rand()*4.2){
   if(Math.abs(x-bridgeX)<3.25)continue;
   for(let j=0;j<5;j++){
    const a=x+rand()*1.45-.7;
    let lo=0,hi=4;
    for(let k=0;k<8;k++){
     const mid=(lo+hi)/2;
     if(height(a,nearRiverZ(a)+sign*mid)<nearRiverY+.025)lo=mid;
     else hi=mid;
    }
    const z=nearRiverZ(a)+sign*(lo-.16+.44*rand()),y=height(a,z)-.055;
    const h=.64+rand()*.61;
    part(cane,a,y+h/2,z,.023,h,.023,0x63802c);
    part(head,a,y+h-.151,z,.058,.193,.058,j%2?0x814125:0x673419);
    for(let k=-1;k<=1;k++){
     const angle=k*.39+rand()*.23;
     part(blade,a-.32*Math.sin(angle),y+.26,z+.11*k,.058,.61+rand()*.28,.065,k?0x77a22d:0x497724,angle);
    }
    if(j%2===0)part(rock,a,y+.04,z+.24*sign,.16,.11,.13,0xa69b81);
   }
  }
 }
 for(let x=springX+5;x<outletX-4;x+=5+rand()*9){
  if(Math.abs(x-bridgeX)<3)continue;
  const side=rand()<.5?-1:1;
  for(let j=0;j<3;j++){
   const r=(.68+rand()*.42)/(1+j*.57);
   part(rock,x+j*.68,-.14,nearRiverZ(x)+side*(1.65+rand()*.72),r,r*.88,r*.86,j?0x939687:0x717b76,.25*side);
  }
 }
 // A stepped spring at the western end and a dark arched spillway downstream.
 const west=nearRiverZ(springX),east=nearRiverZ(outletX);
 for(const side of [-1,1]){
  for(let i=0;i<9;i++){
   const s=1.17+rand()*.84;
   part(rock,springX-2+rand()*2.8,.36+i*.16,west+side*(2+rand()*1.37),s,s,s,i%2?0x787b67:0x939884);
   part(rock,outletX+rand()*2,.22+rand()*.6,east+side*(2.8+rand()),s,s,s,0x818571);
  }
  part(rock,springX-1.6,.62,west+side*.86,1.9,1.87,1.62,0x646f63);
 }
 const block=new T.BoxGeometry(1,1,1).toNonIndexed();
 for(let i=0;i<=12;i++){
  const a=i*Math.PI/12;
  const arch=block.clone().scale(2.8,.78,.68).rotateX(Math.PI/2-a);
  part(arch,outletX,2.5*Math.sin(a),east+2.5*Math.cos(a),1,1,1,i%2?0x919287:0x777969);
  arch.dispose();
 }
 part(block,outletX+1.22,1,east,.1,2.58,4.34,0x182b2b);
 for(let i=0;i<28;i++){
  part(rock,springX+1.13+rand()*.68,.075+rand()*.13,west+rand()*2.9-1.45,.32,.19,.28,0xd3fcf1);
 }
 // Trace the raised shoreline on the rendered triangles, including the lake.
 // Keep the outer bank leafy, with reeds just inside the wet sand.
 const occupied=[];
 for(let x=springX-2.5;x>-77;x-=1.15){
  for(let z=-69;z<-14;z+=.55){
   if(Math.abs(headDistance(x,z))>1.65)continue;
   const y=height(x,z);
   if(y<headY-.13||y>headY+.38||rand()<.24)continue;
   if(occupied.some(p=>Math.hypot(x-p.x,z-p.z)<1.85))continue;
   occupied.push({x,z});
   const angle=Math.atan2(headDistance(x,z+.2)-headDistance(x,z-.2),headDistance(x+.2,z)-headDistance(x-.2,z));
   const dx=Math.cos(angle),dz=Math.sin(angle);
   for(let j=-2;j<=2;j++){
    const a=x-j*.17*dz,b=z+j*.17*dx,h=height(a,b);
    if(h<headY-.47)continue;
    const size=.55+rand()*.62;
    part(blade,a,h+.26,b,.11,size,.11,j%2?0x81ad36:0x487a30,j*.22);
    if(j%2===0){
     part(cane,a,h+size*.5,b,.026,size,.026,0x658132);
     part(head,a,h+size,b,.067,.21,.067,0x77391f);
    }
   }
   const shrub=rand()>.28;
   for(let i=0;i<3;i++){
    const a=x+dx*1.32+dz*(i-1)*.6,b=z+dz*1.32-dx*(i-1)*.6;
    const r=.39+.43*rand();
    part(rock,a,height(a,b)+.09,b,r,r*.84,r,shrub?[0x54822c,0x639b36,0x8eb33e][i]:0x999789);
   }
  }
 }
 const props=new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true}));
 props.name='Cattails, spring rocks and spillway';parent.add(props);
 for(const g of [...parts,rock,cane,blade,head,block])g.dispose();
 const fall=new T.PlaneGeometry(2.68,2.68,10,12);
 const p=fall.attributes.position;
 for(let i=0;i<p.count;i++){
  const v=fall.attributes.uv.getY(i);
  p.setZ(i,1.44*Math.sqrt(1-v)+.06*Math.cos(13*p.getX(i)));
 }
 fall.computeVertexNormals();
 const map=getSurfaceTexture('water').clone();
 map.rotation=Math.PI/2;
 const sheet=new T.Mesh(fall,new T.MeshLambertMaterial({map,color:0xa2f1ff,side:T.DoubleSide}));
 sheet.rotation.y=Math.PI/2;sheet.position.set(springX,1.28,west);sheet.name='Spring cascade';
 parent.add(sheet);
 return map;
}

export function dressRiver(parent,terrain,river){
 const waterfall=bankDetails(parent,sandBanks(parent,terrain));
 const feeder=getSurfaceTexture('water').clone();
 parent.getObjectByName('Lake and headwater').material.map=feeder;
 const current=getSurfaceTexture('water').clone();
 river.material.map=current;
 river.renderOrder=-1;
 // Two speeds of ripples. Shared pond and drinking water textures stay still.
 const glints=new T.InstancedMesh(new T.CircleGeometry(1,7),new T.MeshBasicMaterial({
  color:0xe2fff9,transparent:true,opacity:.72,depthWrite:false
 }),88);
 glints.name='Downstream ripples';glints.renderOrder=1;
 glints.visible=false;glints.frustumCulled=false;parent.add(glints);
 const pose=new T.Object3D();
 pose.rotation.x=-Math.PI/2;
 const leap=salmon(parent);
 let time=0;
 return function updateRiver(dt,p,sound){
  if(!Number.isFinite(dt)||dt<=0)return;
  time+=dt;glints.visible=true;leap(time,p,sound);
  feeder.offset.set(-(time*.105%1),-(time*.099%1));
  current.offset.x=-(time*.155%1);
  waterfall.offset.x=time*.68%1;
  for(let i=0;i<glints.count;i++){
   const t=(.61803399*i+time*(i%2 ? .007 : .0053))%1;
   const x=springX+2+t*(outletX-springX-3);
   const z=nearRiverZ(x)+1.37*Math.sin(i*37.5)+.11*Math.sin(time+i);
   pose.position.set(x,nearRiverY+.039,z);
   pose.scale.set(.08+.27*(.5+.5*Math.sin(i+time*2)),.018+.009*(i%3),1);
   pose.updateMatrix();glints.setMatrixAt(i,pose.matrix);
  }
  glints.instanceMatrix.needsUpdate=true;
 };
}

export function makeSalmon(){
 const body=new T.Group();
 body.name='Leaping salmon';
 const shape=new T.IcosahedronGeometry(1,1);
 function oval(color,x,y,z,w,h,d){
  const mesh=new T.Mesh(shape,getFishMaterial(color));
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);body.add(mesh);
  return mesh;
 }
 const paints=new Map();
 function getFishMaterial(color){
  if(!paints.has(color))paints.set(color,new T.MeshLambertMaterial({color}));
  return paints.get(color);
 }
 oval(0xef7255,0,0,0,.55,.17,.123);
 oval(0x466569,0,.083,0,.49,.115,.105);
 oval(0xffdbb1,0,-.087,0,.44,.098,.099);
 oval(0x53756c,-.39,.014,0,.195,.145,.13);
 for(const side of [-1,1]){
  oval(0x161e26,-.45,.045,.112*side,.037,.037,.023);
  oval(0xad493a,.03,-.071,.128*side,.128,.045,.038).rotation.z=-.5;
 }
 const tail=new T.Group();tail.name='Tail';tail.position.x=.45;body.add(tail);
 for(const side of [-1,1]){
  const fin=oval(0x823e3c,.158,.079*side,0,.2,.066,.033);
  fin.rotation.z=.55*side;tail.add(fin);
 }
 return body;
}
function salmon(parent){
 const body=makeSalmon();
 const ring=new T.Mesh(new T.RingGeometry(.86,1,20),new T.MeshBasicMaterial({color:0xe3ffff,side:T.DoubleSide,transparent:true,depthWrite:false}));
 ring.rotation.x=-Math.PI/2;ring.renderOrder=2;
 const sites=[1,19,32,58,92,119].map((x,i)=>{
  const fish=body.clone(),splash=ring.clone();
  splash.material=ring.material.clone();
  fish.visible=splash.visible=false;parent.add(fish,splash);
  return {x,fish,splash,phase: i===0?.15:i*3.3};
 });
 return (time,p,sound)=>{
  for(const {x,fish,splash,phase} of sites){
   const t=((time+phase)%7.4)/1.14;
   fish.visible=t<1;
   if(p&&!splash.visible&&t>=1&&t<1.54){
    const gap=Math.hypot(p.x-x+1.6,p.z-nearRiverZ(x));
    if(gap<13)sound?.('salmon',1-gap/13);
   }
   splash.visible=t>=1&&t<1.54;
   if(fish.visible){
    fish.position.set(x+1.6-3.2*t,5.8*t*(1-t)-.27,nearRiverZ(x));
    fish.rotation.z=Math.atan2(5.8*(2*t-1),3.2);
    fish.getObjectByName('Tail').rotation.y=.49*Math.sin(t*19);
   }
   if(splash.visible){
    splash.position.set(x-1.6,.035,nearRiverZ(x));
    splash.scale.setScalar(.18+1.5*(t-1));
    splash.material.opacity=(1.54-t)*1.6;
   }
  }
 };
}
