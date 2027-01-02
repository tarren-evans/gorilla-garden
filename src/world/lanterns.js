import * as T from 'three';
import {bridgeX,lane,elevation,homeX,homeZ} from './homestead-layout.js';

// Mark only exits leading one hop closer to home. Recompute on gate changes,
// including shortcuts. Four batches, no shadow maps or per-lamp lights.
export function lanterns(world,glow){
 const root=new T.Group();root.name='Home lanterns';world.actorRoot.add(root);
 const metal=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0x503123}),240);
 const glass=new T.InstancedMesh(new T.CylinderGeometry(.144,.127,.35,6),new T.MeshBasicMaterial({color:0xffdf83}),60);
 const pools=new T.InstancedMesh(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({alphaMap:glow,transparent:true,depthWrite:false,color:0xffbb52,blending:T.AdditiveBlending}),60);
 const pos=new T.BufferAttribute(new Float32Array(60*3),3);
 const halos=new T.Points(new T.BufferGeometry().setAttribute('position',pos),new T.PointsMaterial({color:0xffad36,size:1.8,transparent:true,alphaMap:glow,blending:T.AdditiveBlending,depthWrite:false}));
 root.add(metal,glass,pools,halos);
 for(const obj of root.children)obj.frustumCulled=false;
 const pose=new T.Object3D();
 let revision=-1;
 function place(mesh,x,y,z,w=1,h=1,d=1,a=0){
  pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.x=a;pose.updateMatrix();
  mesh.setMatrixAt(mesh.count++,pose.matrix);
 }
 function lamp(x,z){
  const y=elevation(x,z)+.11;
  place(metal,x,y+.9,z,.14,1.8,.14);
  place(metal,x,y+1.8,z,.344,.085,.344);
  place(metal,x,y+2.19,z,.4,.1,.4);
  place(metal,x,y+2.27,z,.23,.09,.23);
  pos.setXYZ(glass.count,x,y+2,z);
  place(glass,x,y+2,z);
  place(pools,x,y+.05,z,1,1,1,-Math.PI/2);
 }
 function rebuild(){
  metal.count=glass.count=pools.count=0;
  const roads=world.openRoads();
  const hops=new Map([[1,0]]);
  for(const [id,n] of hops)for(const road of roads){
   const other=id===road.from?road.to:id===road.to?road.from:0;
   if(other&&!hops.has(other))hops.set(other,n+1);
  }
  for(const r of roads){
   if(!hops.has(r.from)||hops.get(r.from)===hops.get(r.to))continue;
   const gate=hops.get(r.from)>hops.get(r.to)?r.fromGate:r.toGate;
   for(const s of [-1,1])lamp(gate.x+(r.axis==='z'?s*2:0),gate.z+(r.axis==='x'?s*2:0));
  }
  for(const s of [-1,1]){
   lamp(bridgeX+2*s,-11.9);lamp(bridgeX+1.78*s,-20.8);
   lamp(homeX+1.96*s,homeZ+1.2);
  }
  for(let i=16;i<lane.length;i+=40){
   const p=lane[i],side=i%80===16?1.91:-1.91;
   lamp(p.x+p.dx*side,p.z+p.dz*side);
  }
  for(const m of [metal,glass,pools])m.instanceMatrix.needsUpdate=true;
  pos.needsUpdate=true;halos.geometry.setDrawRange(0,glass.count);
 }
 return dark=>{
  if(revision!==world.navigation.revision){revision=world.navigation.revision;rebuild();}
  const on=T.MathUtils.smoothstep(dark,.04,.43);
  glass.material.color.setHex(on>.1?0xffe18d:0xcc9756);
  halos.visible=pools.visible=on>0;
  halos.material.opacity=.77*on;pools.material.opacity=.43*on;
 };
}
