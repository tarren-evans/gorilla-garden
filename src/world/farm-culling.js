import {Box3,Frustum,Matrix4,Vector3} from 'three';

// Cull only farm scenery. Roads, actors, and simulation remain independent.
export function installFarmCulling(scene,world){
 const planes=new Frustum(),matrix=new Matrix4(),hidden=[],farms=[];
 scene.onBeforeRender=(_renderer,_scene,camera)=>{
  while(farms.length<15 && world.getLoadedFarm(farms.length+1)){
   const farm=world.getLoadedFarm(farms.length+1);
   const {minX,minZ,maxX,maxZ}=farm.tile.bounds;
   // Include prop overhang, tall trees and later growth.
   const box=new Box3(new Vector3(minX-5,-6,minZ-5),new Vector3(maxX+5,24,maxZ+5));
   const group=farm.garden.group;
   box.expandByObject(group);
   farms.push({group,box});
  }
  planes.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const {group,box} of farms){
   if(group.visible&&!planes.intersectsBox(box)){
    hidden.push(group);
    group.visible=false;
   }
  }
 };
 scene.onAfterRender=()=>{
  for(const group of hidden)group.visible=true;
  hidden.length=0;
 };
}
