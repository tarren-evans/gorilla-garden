import * as T from 'three';
import {species} from '../gameplay/field-notes.js';

// Each station gives distance from the lip, half-height and centerline offset.
// Smooth colour bands wrap the whole flank, including the side seen on release.
const profiles=[
 [[-.58,.018,0],[-.49,.09,.01],[-.32,.147,.013],[-.12,.17,.012],[.12,.14,.01],[.34,.074,0],[.46,.049,0]],
 [[-.58,.022,0],[-.48,.095,.01],[-.31,.144,.012],[-.08,.162,.014],[.13,.136,.01],[.34,.079,0],[.46,.057,0]],
 [[-.58,.02,0],[-.48,.145,.01],[-.32,.244,.02],[-.1,.303,.035],[.13,.27,.03],[.33,.134,0],[.46,.077,0]],
 [[-.58,.03,-.044],[-.5,.125,-.012],[-.31,.2,.02],[-.13,.22,.04],[.13,.177,.034],[.31,.1,.01],[.46,.067,0]],
 [[-.75,.008,.013],[-.55,.054,.014],[-.37,.111,.012],[-.18,.123,.01],[.08,.099,0],[.32,.062,0],[.46,.043,.02]]
];
const colors=[
 [0x224747,0x93b7ae,0xe2f0e3,0x455e60],
 [0x405c37,0xe58293,0xffedd9,0x74725b],
 [0x273f37,0x759656,0xffb342,0x657347],
 [0x98501a,0xffb12c,0xffeb9b,0xcf5822],
 [0x273e45,0x708b90,0xe7dcb9,0x495e68]
];
const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const templates=[];
function build(id){
 const body=new T.Group(),tail=new T.Group();
 body.name=species[id];tail.name='Tail';tail.position.x=.46;body.add(tail);
 const rows=profiles[id], [back,side,belly,fin]=colors[id];
 const trout=id===1,gill=id===2,carp=id===3,giant=id===4;
 let vertices=[],inks=[];
 function tri(a,b,c,x,y=x,z=x){
  vertices.push(...a,...b,...c);
  for(const ink of [x,y,z])inks.push(...new T.Color(ink).toArray());
 }
 function bake(parent,name){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(inks,3));geo.computeVertexNormals();
  const m=new T.Mesh(geo,paint);m.name=name;parent.add(m);
  vertices=[];inks=[];
 }
 const width=gill?.39:carp?.67:.73;
 const ring=([x,h,y],i)=>[x,y+Math.sin(i*Math.PI/8)*h,Math.cos(i*Math.PI/8)*h*width];
 function shade(i){
  const a=Math.sin(i*Math.PI/8);
  if(trout&&Math.abs(a)<.1)return side;
  return new T.Color(trout?0xcad2b3:side).lerp(new T.Color(a>0?back:belly),Math.abs(a)**1.6);
 }
 for(let i=0;i<16;i++){
  const u=shade(i),v=shade(i+1);
  for(let j=1;j<rows.length;j++){
   const a=ring(rows[j-1],i),b=ring(rows[j],i),c=ring(rows[j],i+1),d=ring(rows[j-1],i+1);
   tri(a,b,c,u,u,v);tri(a,c,d,u,v,v);
  }
  for(const row of [rows[0],rows.at(-1)])tri([row[0],row[2],0],ring(row,i),ring(row,i+1),back);
 }
 // Project details onto the taper instead of attaching spheres.
 function point(x,t,s,offset=.004){
  const j=rows.findIndex(r=>r[0]>=x),a=rows[j-1],b=rows[j];
  const k=(x-a[0])/(b[0]-a[0]),h=a[1]+k*(b[1]-a[1]);
  return [x,a[2]+k*(b[2]-a[2])+t*h,s*(offset+width*h*Math.sqrt(Math.max(0,1-t*t)))];
 }
 function dot(x,t,s,r,color,offset=.005,ratio=1){
  const [cx,y,z]=point(x,t,s,offset);
  const edge=i=>[cx+r*Math.cos(i*Math.PI/4),y+r*ratio*Math.sin(i*Math.PI/4),z];
  for(let i=0;i<8;i++)tri([cx,y,z],edge(i),edge(i+1),color);
 }
 for(const s of [-1,1]){
  const eye=giant?-.43:gill?-.41:-.455,r=giant?.018:gill?.043:.031;
  dot(eye,.3,s,r,0xffd77a,.013);
  dot(eye,.3,s,r*.7,0x101c23,.015);
  dot(eye-.005,.38,s,r*.23,0xffffff,.017);
  tri(point(rows[0][0]+.003,0,s),point(eye,-.27,s),point(eye,-.35,s),0x413637);
  for(let i=-4;i<4;i++){
   const a=i*.18,b=a+.18,x=-.32-.05*a*a;
   const nx=-.32-.05*b*b,c=gill?0x3591a0:back;
   tri(point(x,a,s),point(x+.011,a,s),point(nx,b,s),c);
   tri(point(nx,b,s),point(nx+.011,b,s),point(x+.011,a,s),c);
  }
  if(id<2)for(let i=0;i<(trout?43:21);i++){
   const x=-.28+((i*41)%71)*.0098;
   dot(x,.16+((i*i*7+i*3)%37)*.018,s,.006+i%3*.002,0x253132);
  }
  if(gill){
   for(let i=0;i<6;i++){
    const x=-.233+i*.098;
    tri(point(x,.81,s),point(x+.039,.79,s),point(x+.045,-.34,s),0x485c39);
    tri(point(x,.81,s),point(x+.045,-.34,s),point(x,.1,s),0x485c39);
   }
   dot(-.307,.2,s,.046,0x111f2c,.012,.76);
  }
  if(carp)for(let i=0;i<10;i++)for(let j=-2;j<=2;j++){
   const x=-.253+.064*i+(j%2)*.026,t=j*.26;
   tri(point(x,t-.1,s),point(x+.026,t,s),point(x,t+.1,s),0xe78c1d);
  }
  if(carp||giant)for(let i=0;i<(giant?2:1);i++){
   const x=giant?-.57+i*.044:-.546;
   tri(point(x,-.65,s),point(x+.012,-.67,s),[x-.018,giant?-.148:-.106,s*.062],0xdcbb80);
  }
  tri(point(-.255,-.22,s),point(-.16,-.19,s),[-.06,-.15,s*.176],fin);
 }
 const top=rows[3][1]+rows[3][2];
 const finStart=giant?.19:-.19;
 const height=giant?.164:top+(gill?.083:.115);
 const base=[finStart,giant?.06:top*.8,0],peak=[finStart+.12,height,0];
 const end=[carp||giant?.33:.16,giant?.035:top*.52,0];
 tri(base,peak,end,fin);
 tri(base,end,[end[0],.028,0],fin);
 if(gill)for(let i=0;i<7;i++)tri([-.19+i*.06,.23,0],[-.14+i*.06,.39-i*.011,0],[-.08+i*.06,.2,0],fin);
 if(id<2)tri([.256,.081,0],[.303,.125,0],[.332,.058,0],fin);
 tri([.15,-.054,0],[.255,-.148,0],[.285,-.046,0],fin);
 bake(body,'Flanks and fins');
 if(giant){
  for(let i=0;i<12;i++)for(const s of [-1,0,1]){
   const x=-.32+i*.064;
   const a=point(x,s?.08:1,s),b=point(x+.058,s?.08:1,s);
   if(!s){a[1]-=.012;b[1]-=.012;}
   tri(a,[x+.039,a[1]+(s?.02:.038),a[2]+s*.016],b,0xd3d1ae);
   if(s)tri(a,[x+.032,a[1]-.019,a[2]+s*.013],b,0xb6bead);
  }
  bake(body,'Sturgeon scutes');
 }
 for(const s of [-1,1]){
  const tip=[giant&&s>0?.373:.236,s*(gill?.21:giant&&s>0?.203:.156),0];
  const edge=[-.035,s*rows.at(-1)[1],0],notch=[trout?.196:.117,0,0];
  tri(edge,tip,notch,fin,back,fin);tri(edge,notch,[-.036,0,0],fin);
 }
 bake(tail,'Forked tail');
 return body;
}
export function fishModel(id){
 templates[id]??=build(id);
 return templates[id].clone();
}
