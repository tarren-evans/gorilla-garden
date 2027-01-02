import * as T from 'three';
import {createRoute} from './quest-trail.js';
import {elevation} from './homestead-layout.js';

export function mapTrail(world){
 const nav=world.navigation,route=createRoute(nav),p=world.player.position;
 const marker=new T.InstancedMesh(new T.ConeGeometry(.17,.39,6).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0x15def8}),10);
 marker.frustumCulled=false;marker.visible=false;marker.name='Map directions';
 world.actorRoot.add(marker);
 const pose=new T.Object3D();
 let goal=null,wait=0;
 function set(site){
  goal=site;marker.visible=false;wait=0;
  if(!site)return;
  // Pick reachable ground beside a bed, tree or animal.
  for(let i=0;i<14;i++)for(let j=0;j<16;j++){
   const x=Math.round((site.x+Math.cos(j*Math.PI/8)*i*.5)*2)/2;
   const z=Math.round((site.z+Math.sin(j*Math.PI/8)*i*.5)*2)/2;
   if(!nav.isBlocked(x,z)){goal={...site,x,z,range:1.4};return;}
  }
  goal=null;
 }
 function update(dt){
  if(!goal||(wait-=dt)>0)return;
  if(Math.hypot(p.x-goal.x,p.z-goal.z)<1.6){set(null);return;}
  const points=route(p,goal,33,1800);
  if(!points)return;
  wait=.12;
  marker.count=0;
  for(let i=1;i<points.length&&marker.count<10;i+=3){
   const a=points[i],b=points[i+1]??goal;
   pose.position.set(a.x,.34+elevation(a.x,a.z),a.z);
   pose.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);pose.updateMatrix();
   marker.setMatrixAt(marker.count++,pose.matrix);
  }
  marker.instanceMatrix.needsUpdate=true;marker.visible=marker.count>0;
 }
 return {set,update,get goal(){return goal;}};
}
