import {Vector3} from 'three';
import {pigRestPlace} from './pig-layout.js';
import {horseRestPlace} from './horse-layout.js';
import {dairyRestPlace} from './dairy-layout.js';

// Local lanes lead into the open side of each shelter. Keep the daytime
// animation intact so a clock jump (sleep/load) never changes production.
function doorway(farm,i){
 switch(farm.id){
  case 6:return {x:6.4+(i-2.5)*.68,z:-5,lane:-2};
  case 7:return {x:7.7+(i-2.5)*.79,z:7,lane:4.7};
  case 8:return {...farm.layout.stalls[i],lane:5.2};
  case 9:return {...farm.layout.stalls[i],lane:-5.4};
  case 10:return {...pigRestPlace(i),lane:-5.45};
  case 11:return {...dairyRestPlace(i),lane:-5.45};
  case 12:return {...horseRestPlace(i),lane:-5.05};
  case 15:return {x:0,z:-10,lane:-7};
 }
}
function retreat(farm,group,i,model){
 const {x,z,lane}=doorway(farm,i);
 const start=group.position.clone(),yaw=group.rotation.y;
 const tucked=Math.abs(start.z-z)<1.4&&Math.abs(start.x-x)<1.3;
 const points=[start,new Vector3(start.x,.11,lane),new Vector3(x,.11,lane),new Vector3(x,.11,z)];
 const lengths=points.slice(1).map((p,j)=>p.distanceTo(points[j]));
 const length=lengths.reduce((a,b)=>a+b,0);
 return {
  move(time){
   const t=Math.min(1,Math.max(0,(time-211-i*.11)/Math.min(5.6,Math.max(.85,length/3.8))));
   group.visible=!tucked&&t<1;
   if(!group.visible||!t)return;
   model?.setPose(farm.id===8?"hop":farm.id===12?"trot":"walk",t*length*.42+i);
   let left=length*t,j=0;
   while(j<2&&left>=lengths[j])left-=lengths[j++];
   const a=points[j],b=points[j+1];
   group.position.lerpVectors(a,b,left/lengths[j]);
   group.position.y+=Math.abs(Math.sin(t*length*4))*.075;
   group.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
  },
  wake(){group.visible=true;group.position.copy(start);group.rotation.y=yaw;}
 };
}
export function animalShelter(farms){
 const routes=new Map();
 function update(clock){
  if(clock<211||clock>=334){
   if(routes.size){
    for(const list of routes.values())for(const r of list)r.wake();
    routes.clear();
   }
   return;
  }
  for(const farm of farms.values()){
   if(!farm.residents&&!farm.friend)continue;
   if(routes.has(farm)&&clock>=218&&routes.get(farm).asleep)continue;
   if(!routes.has(farm)){
    const list=[];
    if(farm.friend)list.push(retreat(farm,farm.friend,0));
    else for(const r of farm.residents.values()){
     list.push(retreat(farm,r.group,r.index,r.model));
     if(r.sleepZ)for(const z of r.sleepZ.children)z.visible=false;
     const hearts=farm.careHearts.get(r.site.id);
     hearts.elapsed=Infinity;
     for(const p of hearts.particles)p.visible=false;
     if(farm.worms)farm.worms.get(r.site.id).group.visible=false;
    }
    routes.set(farm,list);
   }
   for(const r of routes.get(farm))r.move(clock);
   routes.get(farm).asleep=clock>=218;
  }
 }
 return {update,get active(){return routes.size>0;}};
}
