import assert from 'node:assert/strict';
import * as T from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {installFarmCulling} from '../src/world/farm-culling.js';
import {createCountrysideSky} from '../src/world/countryside-sky.js';
import {LOOK_SETTINGS} from '../src/data/preferences.js';
const scene=new T.Scene(),sky=createCountrysideSky(scene);
const world=createWorldRuntime(scene,{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true,tropicalPreview:true,junglePreview:true,finalePreview:true});
for(let id=2;id<=15;id++)assert(world.commitExpansion(world.prepareExpansion(id),false));
installFarmCulling(scene,world);
const camera=new T.PerspectiveCamera(LOOK_SETTINGS.fieldOfView,16/9,.08,150);
const overhead=new T.OrthographicCamera(-29.33,29.33,16.5,-16.5,.1,150);
const initial=camera.projectionMatrix.clone(),fog=scene.fog.clone();
const dome=scene.getObjectByName('Countryside sky').children[0];
function count(scene,view){
 scene.updateMatrixWorld(true);
 scene.onBeforeRender(null,scene,view);
 const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
 let meshes=0,triangles=0;
 scene.traverseVisible(m=>{
  if(!m.isMesh||!m.layers.test(view.layers)||m.frustumCulled&&!f.intersectsObject(m))return;
  const g=m.geometry;
  meshes++;
  triangles+=(g.index?.count??g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);
 });
 scene.onAfterRender();
 return {meshes,triangles};
}
function checkRestore(){
 assert(camera.projectionMatrix.equals(initial));
 assert.equal(camera.far,150);
 assert.equal(scene.fog.near,fog.near);assert.equal(scene.fog.far,fog.far);
 assert.equal(dome.scale.x,1);
}
let before=0,after=0,oldTriangles=0,newTriangles=0,views=0;
for(const {x,z} of world.tiles){
 world.player.position.set(x,.1,z);
 overhead.position.set(x+25,32,z+36);overhead.lookAt(x,0,z);overhead.updateMatrixWorld();
 world.avatar.visible=true;sky.follow(overhead);sky.setCloudVisibility(false);
 const overheadCount=count(scene,overhead);
 world.avatar.visible=false;sky.setCloudVisibility(true);
 for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
  camera.position.set(x,1.95,z);camera.lookAt(x+dx,1.95,z+dz);camera.updateMatrixWorld();
  sky.follow(camera);
  const old=count(scene,camera);
  sky.renderFirstPerson({render(scene,view){
   assert(scene.fog.far<view.far);
   assert(dome.scale.x*dome.geometry.parameters.radius<view.far);
   const next=count(scene,view);
   assert(next.meshes<=old.meshes);
   before+=old.meshes;after+=next.meshes;
   oldTriangles+=old.triangles;newTriangles+=next.triangles;views++;
  }},camera);
  checkRestore();
 }
 world.avatar.visible=true;sky.follow(overhead);sky.setCloudVisibility(false);
 assert.deepEqual(count(scene,overhead),overheadCount);
}
assert.throws(()=>sky.renderFirstPerson({render(){throw Error('test');}},camera),/test/);
checkRestore();
assert(after<before&&newTriangles<oldTriangles);
console.log({views,before,after,oldTriangles,newTriangles});
console.log('PASS 15 overhead views unchanged and first-person state restored');
