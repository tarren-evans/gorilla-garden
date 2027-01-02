import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// One batch for the seven geese and a second for their independently beating wings.
export function createGeese(parent){
 const flock=new T.Group();
 flock.name='Passing geese';flock.visible=false;parent.add(flock);
 const mat=new T.MeshLambertMaterial({vertexColors:true});
 const black=0x28262b,brown=0x856e5b,white=0xfff5df;
 const unit=new T.SphereGeometry(1,9,6);
 function batch(count,make){
  const parts=[];
  make((color,x,y,z,w,h,d,roll=0,pitch=0)=>{
   const g=unit.clone();
   g.scale(w,h,d);g.rotateZ(roll);g.rotateX(pitch);g.translate(x,y,z);
   const n=g.attributes.position.count,colors=new Float32Array(n*3),t=new T.Color(color);
   for(let i=0;i<n;i++)t.toArray(colors,3*i);
   g.setAttribute('color',new T.BufferAttribute(colors,3));
   parts.push(g);
  });
  const mesh=new T.InstancedMesh(mergeGeometries(parts),mat,count);
  for(const g of parts)g.dispose();
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  flock.add(mesh);
  return mesh;
 }
 const bodies=batch(7,b=>{
  b(white,0,-.045,-.02,.174,.132,.39);
  b(brown,0,.027,-.025,.19,.142,.412);
  b(black,0,.036,-.4,.166,.047,.18);
  b(black,0,.112,.47,.074,.069,.34,0,-.19);
  b(black,0,.188,.79,.096,.097,.14);
  b(black,0,.175,.937,.062,.033,.103);
  for(const s of [-1,1])b(white,s*.074,.15,.77,.025,.047,.071);
 });
 const wings=batch(14,b=>{
  b(brown,.376,0,.02,.437,.067,.228);
  for(let j=0;j<5;j++)b(black,.77+j*.05,0,.139-j*.082,.26,.034,.066);
 });
 unit.dispose();
 const pose=new T.Object3D();
 let wait=16,age=0,pass=0;
 return function update(dt,player,sound,sheltered){
  if(sheltered){flock.visible=false;wait=16;return;}
  const last=flock.visible?age:-1;
  if(!(dt>0))return;
  if(!flock.visible){
   wait-=dt;
   if(wait>0)return;
   age=-wait;pass++;
   flock.visible=true;
   flock.rotation.y=Math.atan2(36,-25)+(pass%2?0:Math.PI);
   flock.position.set(player.x+3,player.y+13,player.z+4);
  }else age+=dt;
  for(const mark of [7.6,9.35,10.5]){
   if(last<mark&&age>=mark&&age<mark+.5){
    const along=(mark-9)*7;
    const gap=Math.hypot(flock.position.x+Math.sin(flock.rotation.y)*along-player.x,flock.position.z+Math.cos(flock.rotation.y)*along-player.z);
    if(gap<26)sound?.('geese',1-gap/31);
   }
  }
  if(age>=19){
   flock.visible=false;
   wait=60+(pass*37)%49;
   return;
  }
  for(let i=0;i<7;i++){
   const row=Math.ceil(i/2),side=i%2?1:-1;
   const beat=Math.sin(age*8.6-i*.85)*(.46+.27*Math.sin(age*1.8+i*.41));
   const x=row*side*2.54,y=.09*Math.sin(age*3+i)+row*.1,z=(age-9)*7-row*1.95;
   pose.position.set(x,y,z);pose.rotation.set(0,0,0);
   pose.updateMatrix();bodies.setMatrixAt(i,pose.matrix);
   for(const s of [-1,1]){
    pose.position.set(x+.085*s,y+.061,z);
    pose.rotation.set(0,0,s<0?Math.PI-beat:beat);
    pose.updateMatrix();wings.setMatrixAt(i*2+(s+1)/2,pose.matrix);
   }
  }
  bodies.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true;
 };
}
