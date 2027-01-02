import {getSurfaceTexture} from './materials.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fitCollar} from './collars.js';
import {contactShade} from './contact-shade.js';

const cream=0xfff4df,ink=0x15151e,tan=0xc78647,blue=0x8edefc;
export const family=[
 {name:'Rue',size:.43,coat:0xdb945d,mask:0xeab983,eye:0x593124,tail:'curl',x:-3.8,z:6},
 {name:'Ziggy',breeches:.79,size:.75,coat:0x39343b,mask:0x392a28,eye:blue,x:4,z:6},
 {name:'Fiona',size:.97,coat:0x767885,mask:0x53535b,eye:blue,tail:'plume',x:-5,z:2.8},
 {name:'Kona',breeches:.84,size:.77,coat:0x633824,mask:0x74432b,eye:0x976235,x:5,z:2.8},
 {name:'Oakland',size:1.08,coat:0x242531,mask:0x272935,eye:0x936545,tail:'lab',x:-7.2,z:2.56,rests:true}
];
const sphere=new T.SphereGeometry(1,10,8).toNonIndexed();
const fur=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,map:getSurfaceTexture('down')});
const coatShape=new T.SphereGeometry(1,42,26);
const paintedSphere=coatShape.toNonIndexed();
// Round the croup and carry the longer coat down over the upper thighs.
// Stretch the existing surface, keeping a single silhouette on the rear.
function shapeBreeches(p,i,x,y,z,fullness){
 const hip=T.MathUtils.smoothstep(-z,0,.58)*fullness;
 const low=1-T.MathUtils.smoothstep(y,.4,.79);
 const feather=low*(.5+.5*Math.cos(x*49+z*15));
 p.setXYZ(i,x*(1+.14*hip),
    y+.062*z*(1-hip)+hip*(.091+.32*(y-.62)-.018*feather),
    z-hip*(.068+.012*feather)+.028*hip*T.MathUtils.smoothstep(-z,.56,.74));
}
// Paint the saddle, speckles and forehead blaze into the coat itself.
function pigment(base,x,y,z,name,face){
 const t=base.clone(),u=x*13+y*9,v=z*16-y*11;
 const m=Math.sin(u)*Math.sin(v)+.55*Math.cos(2.7*u+v)+.28*Math.cos(6*v);
 if(name==='Fiona')t.lerp(new T.Color(m>.1?0xd3d2ce:0x191922),Math.min(.9,Math.abs(m)*.77));
 if(name==='Ziggy')t.multiplyScalar(1+.22*m);
 if(!face&&(name==='Ziggy'||name==='Kona')&&z<-.18){
  const fringe=(1-T.MathUtils.smoothstep(y+.024*m,.33,.64))*T.MathUtils.smoothstep(-z,.18,.55);
  t.lerp(new T.Color(tan),fringe*(name==='Ziggy' ? .44 : .29));
 }
 if(face&&name!=='Oakland'&&z>.04){
  const width=name==='Rue' ? .024:name==='Fiona' ? .071:.043;
  if(Math.abs(x)<width+.012*m&&y<(name==='Rue' ? .25:.33))t.setHex(cream);
  if(Math.abs(x)>.118&&y<-.008&&y>-.19)t.lerp(new T.Color(tan),.88);
 }
 if(!face&&name!=='Oakland'&&z>.19+.04*m)t.lerp(new T.Color(cream),Math.min(1,(z-.16)*6));
 return t;
}

// Each moving joint gets a single colored mesh, including all coat markings.
function joint(parent,x,y,z,build){
 const group=new T.Group(),parts=[];
 group.position.set(x,y,z);parent.add(group);
 build((color,a,b,c,w,h,d,roll=0,pitch=0,paint=null)=>{
  const g=(paint?.breeches?coatShape:paint?paintedSphere:sphere).clone();
  g.scale(w,h,d);g.rotateZ(roll);g.rotateX(pitch);g.translate(a,b,c);
  const n=g.attributes.position.count,colors=new Float32Array(3*n),t=new T.Color(color);
  const p=g.attributes.position;
  for(let i=0;i<n;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(paint?.body){
    const flank=1+.14*Math.cos(z*6.6)*-1;
    p.setX(i,x*flank);
    if(z>.4)p.setZ(i,.4+(z-.4)*.78);
    if(paint.breeches&&z<0){
     shapeBreeches(p,i,x*flank,y+.047*Math.cos(6*z),z,paint.breeches);
    }else p.setY(i,y+.062*z+.047*Math.cos(6*z));
   }
   (paint?pigment(t,x,y,z,paint.name,!paint.body):t).toArray(colors,i*3);
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  if(paint?.breeches)g.computeVertexNormals();
  parts.push(g.index?g.toNonIndexed():g);
 });
 group.add(new T.Mesh(mergeGeometries(parts),fur));
 for(const p of parts)p.dispose();
 return group;
}

export function makeDog(parent,spec){
 const {name,size,coat,mask,eye}=spec;
 const rue=name==='Rue',zig=name==='Ziggy',fi=name==='Fiona',lab=name==='Oakland';
 const chest=lab?coat:cream,legs=[];
 const dog=new T.Group();dog.name=name;dog.scale.setScalar(size);parent.add(dog);
 contactShade(dog,1.26,2.05,.033);
 const body=joint(dog,0,0,0,b=>{
  b(coat,0,.636,0,.318,.335,.735,0,0,{body:true,name,breeches:spec.breeches});
  b(chest,0,.828,.409,.303,.417,.28,0,.35);
 });
 fitCollar(body,{id:name,name},.874,.428,.305,.286,.35);
 const head=joint(body,0,1.185,.53,b=>{
  b(mask,0,.01,0,.362,.342,.322,0,0,{name});
  for(const s of [-1,1]){
   if(!lab){
    if(!rue)b(tan,s*.163,.149,.249,.069,.029,.027,s*.33);
   }
   const up=lab||(zig&&s<0);
   const outer=lab?ink:rue?coat:fi?0x37363d:zig?0x272227:0x502c20;
   if(up){
    b(outer,s*.276,.302,0,.118,.241,.093,-s*.36);
    b(lab?0x473840:0xbe8151,s*.284,.319,.063,.075,.151,.045,-s*.36);
   }else{
    b(outer,s*.353,.078,.028,.126,rue ? .153:.229,.128,s*(rue?1.04:.43));
   }
   b(ink,s*.157,.049,.278,.086,.091,.05);
   b(eye,s*.157,.049,.305,.068,.073,.036);
   b(0x14111a,s*.157,.049,.331,.043,.052,.02);
   b(0xffffff,s*.157-.017,.079,.347,.018,.019,.009);
  }
  const snout=lab ? .493:rue ? .394:.457;
  b(ink,0,-.169,snout-.077,.151,.085,.128);
  b(0xf37d89,0,-.223,snout-.018,.079,.077,.046);
  b(lab?0x32343d:rue?0xf7d6ac:cream,0,-.093,.313,.17,.141,snout-.25);
  b(name==='Kona'||rue?0x4c2b28:0x12131b,0,-.058,snout+.04,.105,.077,.065);
  b(0x766868,-.025,-.028,snout+.093,.032,.012,.008);
 });
 for(const s of [-1,1])for(const end of [-1,1]){
  const leg=joint(body,s*.187,.58,end*.401,b=>{
   b(lab?coat:rue?mask:tan,0,-.216,0,.088,.23,.093);
   if(end<0&&spec.breeches)b(zig?0x523e32:0x723f23,0,-.091,-.025,.12,.21,.146,0,-.18);
  else b(end<0?coat:chest,0,-.084,0,.111,.178,.122);
   b(chest,0,-.407,0,.085,.134,.089);
   b(chest,0,-.508,.035,.099,.074,.138);
  });
  legs.push({leg,phase:s*end,end});
 }
 const tail=spec.tail&&joint(body,0,.736,-.56,b=>{
  if(rue){
   for(let j=0;j<10;j++){
    const a=j*.36;
    b(j>=5?cream:coat,0,.31*(1-Math.cos(a)),-.285*Math.sin(a)-.085,.082,.109,.122,0,a);
   }
  }else{
   b(coat,0,-.079,-.27,.097,fi ? .157:.104,.42,0,-.28);
   b(fi?cream:coat,0,-.231,-.601,.075,fi ? .133:.079,.239,0,-.53);
  }
 });
 if(tail)tail.name='Tail';
 let phase=0,stride=0,rest=spec.rests?1:0;
 function animate(t,travel,dt,lying){
  // Blend starts and stops and cap cadence, especially for tiny Rue.
  const speed=dt>0?travel/dt:0;
  const blend=1-Math.exp(-dt*10);
  stride+=(Math.min(1,speed/2.1)-stride)*blend;
  rest+=((lying?1:0)-rest)*blend;
  phase+=dt*Math.min(12,3.6+speed*1.85/Math.max(.78,size));
  for(const {leg,phase:side,end} of legs){
   leg.rotation.x=side*Math.sin(phase)*.36*stride-rest*end*1.39;
   // Lift the tucked legs as the chest lowers so paws stay above the turf.
   leg.position.y=.58-rest*.068+.11*Math.sin(Math.PI*rest);
  }
  body.position.y=.019*stride*Math.sin(2*phase)-.32*rest;
  head.rotation.x=.04*Math.sin(t*2)+.03+rest*.055;
  head.rotation.z=.06*Math.sin(t*1.7);
  if(tail)tail.rotation.y=Math.sin(t*4.4)*(rue ? .35:.53)*(1-.72*rest);
 }
 animate(0,0,0,spec.rests);
 return {dog,animate};
}
