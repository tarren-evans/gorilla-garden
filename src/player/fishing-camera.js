import * as T from 'three';

// Match the size of the focus plane while changing projection. A plain
// position lerp would pass through the player when approaching from above.
export function fishingCamera(){
 const camera=new T.PerspectiveCamera(),focus=new T.Vector3(),offset=new T.Vector3();
 const target=new T.Vector3();
 return function blend(from,to,weight){
  const t=weight*weight*(3-2*weight);
  if(t<=0)return from;
  if(t>=1)return to;
  camera.quaternion.slerpQuaternions(from.quaternion,to.quaternion,t);
  camera.aspect=to.aspect;
  if(from.isOrthographicCamera){
   const start=Math.hypot(25,32,36),end=3.4;
   focus.set(0,0,-start).applyQuaternion(from.quaternion).add(from.position);
   target.set(0,0,-end).applyQuaternion(to.quaternion).add(to.position);
   const distance=start*(end/start)**t;
   offset.set(0,0,distance).applyQuaternion(camera.quaternion);
   camera.position.lerpVectors(focus,target,t).add(offset);
   // Normalize homogeneous w to 1 at the current focus distance.
   const m=camera.projectionMatrix.elements,a=from.projectionMatrix.elements,b=to.projectionMatrix.elements;
   for(let i=0;i<16;i++)m[i]=(1-t)*a[i]+t*b[i]/distance;
   const height=((from.top-from.bottom)/from.zoom)**(1-t)*(2*end/b[5])**t;
   m[5]=2/height;m[0]=m[5]/to.aspect;
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }else{
   camera.position.lerpVectors(from.position,to.position,t);
   camera.fov=T.MathUtils.lerp(from.fov,to.fov,t);
   camera.near=to.near;camera.far=from.far;
   camera.updateProjectionMatrix();
  }
  return camera;
 };
}
