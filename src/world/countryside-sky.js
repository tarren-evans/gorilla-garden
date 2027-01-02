import * as THREE from 'three';
import { SKY, cloudLayout, cloudX } from './countryside-sky-layout.js';
export function createCountrysideSky(scene) {
 const horizon=new THREE.Color(0xd8eef8), zenith=new THREE.Color(0x78bde9);
 scene.background=horizon.clone();
 scene.fog=new THREE.Fog(horizon,SKY.fogNear,SKY.fogFar);
 const root=new THREE.Group(); root.name='Countryside sky'; scene.add(root);
 const dome=new THREE.Mesh(new THREE.SphereGeometry(SKY.radius,24,12),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,uniforms:{horizon:{value:horizon},zenith:{value:zenith}},
  vertexShader:`varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec3 direction; uniform vec3 horizon; uniform vec3 zenith; void main(){float t=smoothstep(0.0,0.8,normalize(direction).y);gl_FragColor=vec4(mix(horizon,zenith,t),1.0);
#include <colorspace_fragment>
}`
 }));
 dome.frustumCulled=false; dome.renderOrder=-100; root.add(dome);
 const layout=cloudLayout();
 const clouds=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,6),new THREE.MeshBasicMaterial({color:0xfffdf6,fog:true}),layout.length*4);
 clouds.frustumCulled=false; root.add(clouds);
 const dummy=new THREE.Object3D(); let elapsed=0;
 const offsets=[];
 clouds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 let index=0;
 for(const c of layout) for(let j=0;j<4;j++) {
   const offset=60+(j-1.5)*c.size*.9;
   offsets.push(offset);
   dummy.position.set(cloudX(c.x,0)+offset,c.y+(j%2)*c.size*.22,c.z+30+Math.sin(j*2)*c.size*.35);
   dummy.scale.set(c.size*(1.05+j%2*.2),c.size*(.43+j%2*.12),c.size*.72);
   dummy.updateMatrix(); clouds.setMatrixAt(index++,dummy.matrix);
 }
 clouds.instanceMatrix.needsUpdate=true;
 function update(delta=0){
  const step=Math.max(0,Math.min(.1,Number.isFinite(delta)?delta:0));
  if(!step) return;
  elapsed=(elapsed+step)%(SKY.period/SKY.speed);
  if (!clouds.visible) return;
  refreshClouds();
 }
 function refreshClouds(){
  const matrices=clouds.instanceMatrix.array;
  let i=0;
  for(const c of layout) {
   const x=cloudX(c.x,elapsed);
   for(let j=0;j<4;j++,i++) matrices[i*16+12]=x+offsets[i];
  }
  clouds.instanceMatrix.needsUpdate=true;
 }
 function setCloudVisibility(visible){
  if(clouds.visible===visible) return;
  clouds.visible=visible;
  if(visible) refreshClouds();
 }
 const pale=new THREE.Color(0xa8c3cd),peach=new THREE.Color(0xffaf83),night=new THREE.Color(0x475985);
 const dark=new THREE.Color(0x14254a);
 function tint(n,w,d){
  horizon.setHex(0xd8eef8).lerp(pale,w).lerp(peach,d).lerp(night,n);
  zenith.setHex(0x78bde9).lerp(pale,w).lerp(dark,n);
  scene.background.copy(horizon);scene.fog.color.copy(horizon);
  clouds.material.color.setHex(0xfffdf6).lerp(pale,w).lerp(night,n);
 }
 return {tint,update,setCloudVisibility,follow(camera){dome.position.copy(camera.position);}};
}
