import * as T from 'three';
import {family,makeDog} from './dog-model.js';
import {homeX,homeZ,elevation,lane,bridgeX} from './homestead-layout.js';
import {getFarmTile} from './registry.js';
import {createRoute} from './quest-trail.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=({x,z})=>({x,z});
function place(d,p){
 d.dog.position.set(p.x,.105+elevation(p.x,p.z),p.z);
}
export function createDogs(parent,player,nav,loaded=()=>true){
 const route=createRoute(nav);
 const shape=new T.Shape();
 shape.moveTo(0,-.16);shape.bezierCurveTo(-.42,.12,-.08,.25,0,.1);shape.bezierCurveTo(.08,.25,.42,.12,0,-.16);
 const heart=new T.Mesh(new T.ShapeGeometry(shape,8),new T.MeshBasicMaterial({color:0xf54f63,side:T.DoubleSide}));
 parent.add(heart);heart.visible=false;
 let love=0,friend;
 function showLove(name){friend=dogs.find(d=>d.spec.name===name);love=2;}
 const locations={
  Rue:[1,bridgeX-1,-10.25,'the garden bridge'],
  Ziggy:[3,-9,0,'the berry farm'],
  Fiona:[4,-9,0,'the orchard'],
  Kona:[6,0,-9,'the chicken farm'],
  Oakland:[0,0,0,'the left doghouse']
 };
 let found=null;
 function search(names){
  found=new Set();
  for(const d of dogs){
   const name=d.spec.name;
   if(names.includes(name)){found.add(name);continue;}
   const [id,x,z]=locations[name];
   if(id){
    const tile=getFarmTile(id);
    d.site={id,x:tile.x+x,z:tile.z+z};
    d.mode='waiting';
    place(d,d.site);
    d.dog.rotation.y=id===1?Math.PI:id===6?Math.PI:-Math.PI/2;
    d.dog.visible=false;
   }
  }
 }
 function waiting(name){return !!found&&!found.has(name)&&Object.hasOwn(locations,name);}
 function discover(name){
  if(!waiting(name)||nearest()!==name)return false;
  found.add(name);toggle(name);return true;
 }
 function hint(){
  if(!found)return '';
  const name=Object.keys(locations).find(waiting);
  return name?'Find '+name+' by '+locations[name][3]+'!':'All five friends found!';
 }
 let companion=null,trail=[],sheltered=false;
 const dogs=family.map((spec,i)=>{
  const d={...makeDog(parent,spec),spec,elapsed:i*1.5,clock:i*1.5,wait:2+i*.8,mode:'yard',
   home:{x:homeX+spec.x,z:homeZ+spec.z,range:.85}};
  place(d,d.home);
  return d;
 });
 function settleBeside(d){
  const p=player.position;
  let best=p;
  for(const [dx,dz] of [[1.24,0],[-1.24,0],[0,1.24],[0,-1.24]]){
   const q=nav.move(p.x,p.z,dx,dz);
   if(distance(p,q)>distance(p,best))best=q;
   if(distance(p,best)>1.15)break;
  }
  place(d,best);
  trail=[point(p)];
 }
 function restore(name){
  const d=dogs.find(d=>d.spec.name===name);
  if(!d||waiting(name))return;
  d.mode='walk';companion=d;settleBeside(d);
 }
 function nearest(){
  if(sheltered)return;
  const p=player.position;
  let best=null,range=2.35;
  for(const d of dogs){
   const gap=distance(p,d.dog.position);
   if((d.mode==='yard'||(d.mode==='waiting'&&loaded(d.site.id)))&&gap<range){best=d;range=gap;}
  }
  return best?.spec.name;
 }
 const bridge={x:bridgeX,z:-14,range:.65};
 function clear(a,b){
  const n=Math.ceil(distance(a,b)/.1);
  for(let i=1;i<=n;i++)if(nav.isBlocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
  return true;
 }
 function recall(d){
  const p=d.dog.position;
  if(p.z<=-40.7)return [...route(p,d.home,150),d.home];
  const path=[];
  if(p.z>-14)path.push(...route(p,bridge,1100),bridge);
  if(p.z>-19)path.push({x:bridgeX,z:-19});
  let start=0;
  if(p.z<=-22){
   for(let i=1;i<lane.length;i++)if(distance(p,lane[i])<distance(p,lane[start]))start=i;
  }
  // Follow the same centerline as the fenced path, then turn onto the lawn.
  for(let i=start;i<lane.length;i+=3)path.push(lane[i]);
  path.push(lane.at(-1),{x:homeX,z:homeZ+7.9},{x:d.home.x,z:homeZ+7.9},d.home);
  return path;
 }
 function toggle(name){
  if(sheltered)return;
  const next=dogs.find(d=>d.spec.name===name);
  if(!next||waiting(name)||next.mode==='return')return;
  if(companion){
   const d=companion;
   d.mode='return';
   d.path=recall(d);d.index=0;
   companion=null;
   if(d===next)return;
  }
  next.roam=null;next.mode='walk';companion=next;
  trail=[point(player.position)];
 }
 function step(d,goal,speed,dt){
  const p=d.dog.position,dist=distance(p,goal);
  if(dist<.001)return 0;
  const t=Math.min(1,dt*speed/dist);
  const result=nav.move(p.x,p.z,(goal.x-p.x)*t,(goal.z-p.z)*t);
  const moved=distance(p,result);
  if(moved>.0001){
   place(d,result);
  }
  return moved;
 }
 function update(delta,playerPos=player.position,clock=0){
  const bedtime=clock>=211&&clock<334;
  if(bedtime!==sheltered){
   sheltered=bedtime;
   love=0;heart.visible=false;
   if(bedtime){
    for(const d of dogs){
     const returning=d.mode==='waiting';
     d.wasWaiting=returning;
     if(clock<218&&d.dog.visible){
      d.path=recall(d);d.mode='return';d.index=0;d.roam=null;
     }else d.mode='asleep';
    }
   }else{
    for(const d of dogs){
     d.mode=d.wasWaiting?'waiting':'yard';
     place(d,d.wasWaiting?d.site:d.home);d.path=d.roam=null;
    }
    if(companion)restore(companion.spec.name);
   }
  }
  const dt=Math.min(.1,Math.max(0,delta||0));
  if(!dt)return;
  heart.visible=!!friend&&love>0;
  if(heart.visible){
   love-=dt;heart.position.copy(friend.dog.position);heart.position.y+=1.1+friend.spec.size-.33*love;
   heart.rotation.y=Math.atan2(playerPos.x-heart.position.x,playerPos.z-heart.position.z);
   heart.scale.setScalar(Math.max(0,Math.min(1,love*3))*(1+.13*Math.sin(love*11)));
  }

  for(const d of dogs){
   const p=d.dog.position,gap=distance(playerPos,p);
   if(sheltered&&(clock>=218||d.mode==='asleep')){
    d.dog.visible=false;continue;
   }
   d.dog.visible=gap<46&&(d.mode!=='waiting'||loaded(d.site.id));
   if(d.mode==='waiting'&&!d.dog.visible)continue;
   if(!d.dog.visible&&d.mode==='yard')continue;
   const x0=p.x,z0=p.z;
   let moved=0;
   if(d.mode==='walk'){
    // Keep the farmer's actual turns through gates and around beds.
    const jump=distance(trail.at(-1),playerPos);
    if(jump>3||gap>7)settleBeside(d);
    else if(jump>=.12)trail.push(point(playerPos));
    while(trail.length>1&&distance(p,trail[0])<.09)trail.shift();
    const pace=Math.max((gap-1.12)*5,(trail.length-12)*.85);
    // Leave a little catch-up speed for long sprints without speeding up the paw cycle.
    let budget=dt*Math.min(7.6,Math.max(0,pace));
    while(budget>.001&&(distance(p,playerPos)>1.12||trail.length>15)){
     const travel=step(d,trail[0],budget/dt,dt);
     moved+=travel;budget-=travel;
     if(trail.length===1||travel<.0001)break;
     if(distance(p,trail[0])<.01)trail.shift();
    }
   }else if(d.mode==='return'){
    // Look ahead only through walkable space. Spend the remaining frame
    // distance after a turn so closely spaced waypoints never cause stutter.
    let budget=dt*(sheltered?6.2:3.85);
    while(budget>.0001&&d.index<d.path.length){
     while(d.index+1<d.path.length&&distance(p,d.path[d.index+1])<1.35&&clear(p,d.path[d.index+1]))d.index++;
     const goal=d.path[d.index];
     const travel=step(d,goal,budget/dt,dt);
     moved+=travel;budget-=travel;
     if(distance(p,goal)<.01)d.index++;
     else if(travel<.0001){
      d.path=[...route(p,d.home,1100),d.home];d.index=0;
      break;
     }
    }
    if(d.index===d.path.length){
     d.mode=sheltered?'kennel':'yard';d.goal=null;d.wait=10;d.path=null;
    }
   }else if(sheltered){
    const door={x:homeX+Math.sign(d.spec.x)*7.2,z:homeZ+2};
    moved=step(d,door,4,dt);
    if(distance(p,door)<.15){d.mode='asleep';d.dog.visible=false;continue;}
   }else if(d.spec.rests){
    d.dog.rotation.y+=Math.atan2(Math.sin(-d.dog.rotation.y),Math.cos(d.dog.rotation.y))*(1-Math.exp(-dt*5));
   }else if(gap<2.35||d.mode==='waiting'){
    const a=Math.atan2(playerPos.x-p.x,playerPos.z-p.z)-d.dog.rotation.y;
    d.dog.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*6);
   }else if((d.wait-=dt)<=0){
    // Alternate between the kennels and the play lawn via either side of the house.
    if(!d.roam?.length){
     d.clock+=2.4;
     const goal=p.z<homeZ-9?d.home:{
      x:homeX+Math.sin(d.clock)*7,z:homeZ-17.5+Math.cos(d.clock),range:.7};
     d.roam=route(p,goal,180);
    }
    if(d.roam.length){
     while(d.roam.length>1&&distance(p,d.roam[1])<1.5&&clear(p,d.roam[1]))d.roam.shift();
     moved=step(d,d.roam[0],1.35,dt);
     if(distance(p,d.roam[0])<.05)d.roam.shift();
     else if(!moved)d.roam=null;
    }
    if(!d.roam?.length)d.wait=3+Math.abs(Math.sin(d.clock))*4;
   }
   if(moved>.0001){
    const a=Math.atan2(p.x-x0,p.z-z0)-d.dog.rotation.y;
    d.dog.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*9));
   }
   if(d.dog.visible){
    d.elapsed+=dt;
    d.animate(d.elapsed,moved,dt,d.mode==='yard'&&d.spec.rests);
   }
  }
 }
 return {showLove,get sheltered(){return sheltered;},locations:()=>sheltered?[]:dogs.filter(d=>d.mode!=='waiting'||loaded(d.site.id)).map(d=>({name:d.spec.name,...point(d.dog.position)})),update,nearest,toggle,restore,search,waiting,discover,hint,get friends(){return found?[...found]:undefined;},get companion(){return companion?.spec.name;},get walking(){return sheltered?undefined:companion?.spec.name;}};
}
