import {insideHouse} from './homestead-layout.js';
import * as T from 'three';

// The short daylight cycle affects light and wildlife only. Nothing spoils.
export function createWeather(scene,sky,sun,ambient,player,notes={day:1,time:0}){
 const pose=new T.Object3D(),color=new T.Color();
 const wings=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),20);
 const bees=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshLambertMaterial({color:0xffbe2a}),5);
 const stripes=new T.InstancedMesh(bees.geometry,new T.MeshLambertMaterial({color:0x52331f}),5);
 const rain=new T.InstancedMesh(new T.BoxGeometry(.014,.24,.014),new T.MeshBasicMaterial({color:0xceefff,transparent:true,opacity:.58,depthWrite:false}),160);
 for(const mesh of [wings,bees,stripes,rain]){
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 }
 for(let i=0;i<20;i++)wings.setColorAt(i,color.setHex(i>=10?0xfffce2:[0xf87331,0x49cdf6,0xffdc43,0xea79ad,0xb295ff][i>>1]));
 const noon=new T.Color(0xfff3d4),sunset=new T.Color(0xffad76),blue=new T.Color(0x9ebfea);
 let time=notes.time,rainLevel=0;
 function update(delta,spooky=false){
  time+=Math.min(.1,delta);
  if(time>=360){time-=360;notes.day=Math.min(99999,notes.day+1);}
  notes.time=Math.floor(time);
  const night=T.MathUtils.smoothstep(time,165,259)*(1-T.MathUtils.smoothstep(time,300,360));
  const wet=T.MathUtils.smoothstep(time,85,93)*(1-T.MathUtils.smoothstep(time,113,122));
  const dusk=4*night*(1-night);
  sun.color.copy(noon).lerp(sunset,dusk).lerp(blue,night);
  sun.intensity=2.2-night*1.35-wet*.73;
  ambient.intensity=2-night*.62-wet*.15;
  const gloom=spooky?T.MathUtils.smoothstep(time,211,213)*(1-T.MathUtils.smoothstep(time,333,345)):0;
  sky.tint(night,wet,dusk,gloom,time);
  rain.visible=wet>.01;
  rainLevel=rain.visible?wet:0;
  const p=player.position;
  if(rain.visible){
   rain.material.opacity=wet*.6;
   pose.scale.setScalar(1);pose.rotation.set(0,0,.14);
   for(let i=0;i<rain.count;i++){
    const h=(i*.618+time*.83)%1;
    pose.position.set(p.x+16*((i*.35713)%1-.5)+h,p.y+10-11*h,p.z+16*((i*.47213)%1-.5));
    if(insideHouse(pose.position.x,pose.position.z)&&pose.position.y<10)pose.position.y=-10;
    pose.updateMatrix();rain.setMatrixAt(i,pose.matrix);
   }
   rain.instanceMatrix.needsUpdate=true;
  }
  const x=30*Math.round(p.x/30),z=30*Math.round(p.z/30);
  wings.visible=bees.visible=stripes.visible=wet<.1&&(time<211||time>=334)&&p.z>-12;
  if(!wings.visible)return;
  for(let i=0;i<10;i++){
   const a=i*2.4+time*.12,r=7+1.6*Math.sin(time*.83+i);
   const u=x+r*Math.sin(a),v=z+r*Math.cos(a),y=1.13+.33*Math.cos(time*2+i);
   const bee=i>=5;
   if(bee){
    pose.position.set(u,y,v);pose.rotation.set(0,a,0);pose.scale.set(.099,.065,.061);
    pose.updateMatrix();bees.setMatrixAt(i-5,pose.matrix);
    pose.scale.set(.032,.071,.066);pose.updateMatrix();stripes.setMatrixAt(i-5,pose.matrix);
   }
   for(let j=0;j<2;j++){
    const s=j*2-1,flap=.73+.64*Math.sin((bee?32:15)*time+i),w=bee?.079:.153;
    pose.position.set(u+s*w*Math.cos(flap),y+w*Math.sin(flap),v);
    pose.rotation.set(0,0,s*flap);pose.scale.set(w*1.15,.022,w*.78);
    pose.updateMatrix();wings.setMatrixAt(2*i+j,pose.matrix);
   }
  }
  for(const m of [bees,stripes,wings])m.instanceMatrix.needsUpdate=true;
 }
 return {update,reset(){time=notes.time;update(0);},get clock(){return time;},get nightfall(){return time>211&&time<334;},get rainLevel(){return rainLevel;},get raining(){return rain.visible;}};
}
