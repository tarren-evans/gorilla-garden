import * as T from 'three';
import {cropFarm} from '../gameplay/ember-watch.js';

// One draw for the flame tongues and the smoke, including distant warning fires.
export function fieldFires(world){
 const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),72*8);
 mesh.name='Field fires';mesh.frustumCulled=false;mesh.visible=false;
 world.actorRoot.add(mesh);
 const pose=new T.Object3D(),color=new T.Color();
 let clock=0,far=[],revision=-1;
 function update(dt,night,level,active){
  clock+=dt;
  mesh.visible=night||active.length>0;
  if(!mesh.visible)return;
  if(revision!==world.navigation.revision){
   revision=world.navigation.revision;
   far=world.tiles.filter(t=>!world.getLoadedFarm(t.id)).map(t=>({x:t.x,z:t.z}));
   // When every field is settled, signal from the far meadow beyond the fence.
   if(far.length<7)far.push(...[0,30,60,90,120].map(x=>({x,z:77})),{x:-17,z:30},{x:137,z:30});
   // Space the first burns out instead of grouping them in consecutive tiles.
   const scattered=[far.shift()];
   const separation=t=>Math.min(...scattered.map(a=>Math.hypot(a.x-t.x,a.z-t.z)));
   while(far.length&&scattered.length<7){
    far.sort((a,b)=>separation(b)-separation(a));
    scattered.push(far.shift());
   }
   far=scattered;
  }
  let n=0;
  function part(x,y,z,w,h,c,tilt){
   pose.position.set(x,y,z);pose.scale.set(w,h,w);pose.rotation.z=tilt;pose.updateMatrix();
   mesh.setMatrixAt(n,pose.matrix);mesh.setColorAt(n++,color.setHex(c));
  }
  function blaze({x,z,type},scale){
   const a=x+z+clock*6,base=type==='orchard-plot'?1.6:.48;
   for(let i=-1;i<=1;i++){
    const h=(.55+.17*Math.sin(a+i*2)+(i===0?.31:0))*scale;
    part(x+i*.26*scale,base+h*.65,z,.32*scale,h,0xff572f,.21*Math.sin(a+i));
    part(x+i*.24*scale,base+h*.39,z+.14*scale,.24*scale,h*.7,0xffd456,.19*Math.sin(a+i));
   }
   for(let i=0;i<2;i++){
    const f=(clock*.44+i*.5+Math.abs(x)*.3)%1;
    part(x+scale*f*.5,base+scale*(1.55+f*1.7),z,scale*.34*(1-f),scale*.41*(1-f),0x826e8e,0);
   }
  }
  if(night)for(const t of far.slice(0,3+level))blaze(t,2.35);
  for(const t of active)blaze(t,1);
  mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
 function hint(active){
  const p=world.player.position;
  const dist=t=>Math.hypot(p.x-t.x,p.z-t.z);
  const nearest=active.reduce((a,t)=>dist(t)<dist(a)?t:a);
  const n=new Set(active.map(t=>cropFarm[t.type])).size;
  return 'Fire on Farm '+cropFarm[nearest.type]+'! '+(n>1?n+' farms need water.':'Tap Put out fire.');
 }
 return {update,hint};
}
