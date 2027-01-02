import {viewDistances,validDistance} from '../data/view-distance.js';
import * as THREE from 'three';
import { SKY, cloudLayout, cloudX } from './countryside-sky-layout.js';
export function createCountrysideSky(scene) {
 const horizon=new THREE.Color(0xd8eef8), zenith=new THREE.Color(0x78bde9);
 scene.background=horizon.clone();
 scene.fog=new THREE.Fog(horizon,SKY.fogNear,SKY.fogFar);
 const root=new THREE.Group(); root.name='Countryside sky'; scene.add(root);
 const solar=new THREE.Vector3(),lunar=new THREE.Vector3();
 const dome=new THREE.Mesh(new THREE.SphereGeometry(SKY.radius,24,12),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,uniforms:{solar:{value:solar},lunar:{value:lunar},horizon:{value:horizon},zenith:{value:zenith}},
  vertexShader:`varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec3 direction; uniform vec3 horizon; uniform vec3 zenith,solar,lunar; void main(){float t=smoothstep(0.0,0.8,normalize(direction).y);gl_FragColor=vec4(mix(horizon,zenith,t),1.0);
vec3 ray=normalize(direction);
 float sunDist=length(ray-solar), moonDist=length(ray-lunar);
 float sunUp=smoothstep(-.04,.095,solar.y),moonUp=smoothstep(-.04,.09,lunar.y);
 vec3 sky=gl_FragColor.rgb;
 sky+=vec3(1.,.53,.14)*pow(max(0.,1.-sunDist*2.8),3.)*sunUp;
 sky=mix(sky,vec3(1.,.93,.56),sunUp*(1.-smoothstep(.070,.073,sunDist)));
 sky+=vec3(.18,.25,.48)*pow(max(0.,1.-moonDist*3.5),3.)*moonUp;
 vec2 uv=vec2(dot(ray,normalize(cross(lunar,vec3(0.,1.,0.)))),ray.y-lunar.y);
 float pits=step(length(uv-vec2(.027,.019)),.014)+step(length(uv+vec2(.022,.02)),.011)+step(length(uv-vec2(.011,-.029)),.006);
 sky=mix(sky,vec3(.81,.89,1.)-pits*.17,moonUp*(1.-smoothstep(.061,.064,moonDist)));
 gl_FragColor.rgb=sky;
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
 function tint(n,w,d,gloom=0,time=0){
  const a=(time<330?time+30:time-330)*Math.PI/240;
  const b=(time-201)*Math.PI/142;
  solar.set(Math.cos(a),.74*Math.sin(a),-.74).normalize();
  lunar.set(-Math.cos(b),.56*Math.sin(b),-.88).normalize();
  if(time<180)lunar.y=-1;
  horizon.setHex(0xd8eef8).lerp(pale,w).lerp(peach,d).lerp(night,n);
  zenith.setHex(0x78bde9).lerp(pale,w).lerp(dark,n);
  horizon.multiplyScalar(1-.96*gloom);
  zenith.multiplyScalar(1-.86*gloom);
  scene.background.copy(horizon);scene.fog.color.copy(horizon);
  clouds.material.color.setHex(0xfffdf6).lerp(pale,w).lerp(night,n).multiplyScalar(1-.91*gloom);
 }
 tint(0,0,0);
 // Full Valley uses the unmodified camera and original sky. Scope shorter
 // distances to a single first-person draw, including on render failure.
 function renderFirstPerson(renderer,camera,id='full'){
  const mode=validDistance(id);
  if(mode==='full')return renderer.render(scene,camera);
  const preset=viewDistances[mode];
  const fog=scene.fog,near=fog.near,far=fog.far,clip=camera.far;
  camera.far=preset.clip;
  camera.updateProjectionMatrix();
  fog.near=preset.near;fog.far=preset.far;
  dome.scale.setScalar((camera.far-1)/SKY.radius);
  try{renderer.render(scene,camera);}
  finally{
   dome.scale.setScalar(1);
   fog.near=near;fog.far=far;
   camera.far=clip;
   camera.updateProjectionMatrix();
  }
 }
 return {tint,update,setCloudVisibility,renderFirstPerson,follow(camera){dome.position.copy(camera.position);}};
}
