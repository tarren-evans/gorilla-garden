import {createRoute} from './quest-trail.js';
import {elevation} from './homestead-layout.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// Keep the chase independent of Jefe's patrol and the player's quest trail.
export function brambleRunner(nav,actor){
 const route=createRoute(nav),q=actor.position;
 let goal=null,path=[],revision=nav.revision,waypoint=null,stalled=0;
 function reset(){
  goal=waypoint=null;
  path.length=0;
  revision=nav.revision;
  stalled=0;
 }
 function clear(a,b){
  const n=Math.max(1,Math.ceil(distance(a,b)/.12));
  for(let i=1;i<=n;i++){
   if(nav.isBlocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
  }
  return true;
 }
 // A valid continuous position may round onto a blocked half-unit cell.
 // Start from the nearest reachable cell instead of flooding the whole map.
 function anchor(){
  const x=Math.round(q.x*2),z=Math.round(q.z*2);
  const center={x:x/2,z:z/2};
  if(clear(q,center))return center;
  let best=null,score=Infinity;
  for(let u=x-1;u<=x+1;u++)for(let v=z-1;v<=z+1;v++){
   const cell={x:u/2,z:v/2},gap=distance(q,cell);
   if(gap<score&&clear(q,cell)){best=cell;score=gap;}
  }
  return best;
 }
 function aim(target){
  if(revision!==nav.revision)reset();
  if(waypoint&&distance(q,waypoint)<.025)waypoint=null;
  if(waypoint)return waypoint;
  if(!path.length){
   goal??={x:target.x,z:target.z,range:1.15};
   const start=anchor();
   if(!start)return null;
   const points=route(start,goal,48,700);
   if(!points)return null;
   goal=null;path=points;
   if(distance(q,start)>.025)path.unshift(start);
  }
  // Skip the grid staircase, but never skip a fence corner or closed gate.
  for(let i=Math.min(9,path.length-1);i>=0;i--){
   if(!clear(q,path[i]))continue;
   waypoint=path[i];
   path.splice(0,i+1);
   return waypoint;
  }
  // At a corner the nearest grid point can lie across the obstacle.
  // Approach a reachable cell on this side before trying the route again.
  const first=path[0];
  if(!first)return null;
  let best=Infinity;
  for(let x=Math.round(q.x*2)-1;x<=Math.round(q.x*2)+1;x++){
   for(let z=Math.round(q.z*2)-1;z<=Math.round(q.z*2)+1;z++){
    const cell={x:x/2,z:z/2};
    const score=distance(cell,first)+distance(q,cell);
    if(score<best&&distance(q,cell)>.025&&clear(q,cell)&&clear(cell,first)){
     best=score;waypoint=cell;
    }
   }
  }
  return waypoint;
 }
 function advance(dt,target,pace,direct,lead){
  let dest;
  if(direct){
   reset();
   dest=lead&&clear(q,lead)?lead:target;
  }else dest=aim(target);
  if(!dest)return 0;
  const len=distance(q,dest);
  if(len<1e-6)return 0;
  // The stopping radius applies only with a clear path to the target.
  const step=Math.min(dt*pace,len,direct?Math.max(0,distance(q,target)-.87):Infinity);
  const moved=nav.move(q.x,q.z,(dest.x-q.x)*step/len,(dest.z-q.z)*step/len);
  const dx=moved.x-q.x,dz=moved.z-q.z,progress=Math.hypot(dx,dz);
  if(progress<1e-5){
   if((stalled+=dt)>.2)reset();
   return 0;
  }
  stalled=0;
  q.set(moved.x,.1+elevation(moved.x,moved.z),moved.z);
  const turn=Math.atan2(dx,dz)-actor.rotation.y;
  actor.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-10*dt));
  return progress;
 }
 return {reset,clear,advance};
}
