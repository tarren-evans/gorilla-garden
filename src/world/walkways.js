import {shadeFarm} from './soft-light.js';
import {dressMeadow} from './meadow.js';
import {finishTimber} from './carpentry.js';
import * as THREE from 'three';
import {getGardenMaterial} from './materials.js';
import {walkwayLines} from './walkway-layout.js';

// Sample the union once, before adding the farm. A shared field joins bends
// and T-junctions without stacked planes or texture seams.
const step=.125, edge=12, n=2*edge/step+1;
const clamp=v=>Math.min(1,Math.max(0,v));
function sample(farm){
 const field=new Float32Array(n*n).fill(-10);
 function visit(left,right,top,bottom,fn){
  const x0=Math.max(0,Math.floor((left+edge)/step)),x1=Math.min(n-1,Math.ceil((right+edge)/step));
  const z0=Math.max(0,Math.floor((top+edge)/step)),z1=Math.min(n-1,Math.ceil((bottom+edge)/step));
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
   const k=j*n+i;
   field[k]=fn(i*step-edge,j*step-edge,field[k]);
  }
 }
 for(const {a:[x,z],b:[u,v],radius} of walkwayLines(farm.id,farm.garden.openings)){
  const dx=u-x,dz=v-z,len=dx*dx+dz*dz;
  const pad=1.95;
  visit(Math.min(x,u)-pad,Math.max(x,u)+pad,Math.min(z,v)-pad,Math.max(z,v)+pad,(px,pz,d)=>{
   const t=clamp(((px-x)*dx+(pz-z)*dz)/len);
   const cx=x+dx*t,cz=z+dz*t;
   const flare=clamp((Math.max(Math.abs(cx),Math.abs(cz))-10.55)/1.45);
   const wobble=.056*Math.sin(px*2.8+pz*1.2)+.044*Math.sin(pz*3.3-px*.7)+.019*Math.sin(px*6.4+pz*5.4);
   const width=radius+(1.78-radius)*flare+wobble*(1-flare);
   return Math.max(d,width-Math.sqrt((px-cx)**2+(pz-cz)**2));
  });
 }
 // Use the current world footprints, including planters and service props.
 // A grass lip also protects the edges if a station is moved later.
 for(const o of farm.obstacles??farm.collisions.obstacles){
  const l=o.minX-farm.tile.x,r=o.maxX-farm.tile.x,t=o.minZ-farm.tile.z,b=o.maxZ-farm.tile.z;
  const margin=o.id.startsWith('duck-pond') ? .4 : .25;
  visit(l-1,r+1,t-1,b+1,(x,z,d)=>Math.min(d,Math.max(l-x,x-r,t-z,z-b)-margin));
 }
 return field;
}

function surface(field){
 const positions=[],uv=[],colors=[];
 function vertex(x,z,d){
  const fade=clamp((Math.max(Math.abs(x),Math.abs(z))-11));
  positions.push(x,.116+.0125*fade,z);
  uv.push(x/2.65,z/2.65);
  const rim=(1-clamp(d/.15))*(1-fade);
  colors.push(1-.30*rim,1-.36*rim,1-.48*rim);
 }
 // Clip partial triangles at the edge of the track. The inside of each
 // row collapses into strips so broad straight runs need very few faces.
 function clip(a,b,c){
  const poly=[];
  for(const [p,q] of [[a,b],[b,c],[c,a]]){
   if(p[2]>0)poly.push(p);
   if((p[2]>0)!==(q[2]>0)){
    const t=p[2]/(p[2]-q[2]);
    poly.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),0]);
   }
  }
  for(let i=2;i<poly.length;i++){
   vertex(...poly[0]);vertex(...poly[i-1]);vertex(...poly[i]);
  }
 }
 for(let j=0;j<n-1;j++){
  const z=j*step-edge;
  for(let i=0;i<n-1;i++){
   const k=j*n+i,x=i*step-edge;
   const a=field[k],b=field[k+n],c=field[k+n+1],d=field[k+1];
   if(Math.max(a,b,c,d)<=0)continue;
   if(Math.min(a,b,c,d)>=.15){
    while(i<n-2 && Math.min(field[j*n+i+2],field[(j+1)*n+i+2])>=.15 && Math.abs((i+1)*step-edge)!==11)i++;
    const end=(i+1)*step-edge;
    vertex(x,z,1);vertex(x,z+step,1);vertex(end,z+step,1);
    vertex(x,z,1);vertex(end,z+step,1);vertex(end,z,1);
   }else{
    const p=[x,z,a],q=[x,z+step,b],r=[x+step,z+step,c],s=[x+step,z,d];
    clip(p,q,r);clip(p,r,s);
   }
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geo.computeVertexNormals();
 return geo;
}

let gravel;
export function addWalkways(farm){
 if(!gravel){
  gravel=getGardenMaterial(0xe8cf97,'path').clone();
  gravel.vertexColors=true;
 }
 const field=sample(farm);
 const mesh=new THREE.Mesh(surface(field),gravel);
 finishTimber(farm.garden.group);

 dressMeadow(farm,(x,z)=>field[Math.round((z+edge)/step)*n+Math.round((x+edge)/step)]);
 shadeFarm(farm,mesh);
 mesh.name='Farm '+farm.id+' walkways';
 mesh.userData.walkway=true;
 farm.garden.group.add(mesh);
 return mesh;
}
