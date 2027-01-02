import {getSurfaceTexture} from './materials.js';
import * as THREE from 'three';
// Thin, walkable, irregular wallow: earthen bank, darker wet center and shallow highlights.
export function createPigMud(parent,spec){
 if(!parent?.isObject3D||![spec?.x,spec?.z,spec?.width,spec?.depth].every(Number.isFinite)||spec.width<=0||spec.depth<=0)throw new TypeError('Invalid mud patch');
 const group=new THREE.Group();group.name='pig-mud';group.position.set(spec.x,0,spec.z);parent.add(group);
 function disk(name,color,scale,y,roughness){
  const shape=new THREE.Shape();
  for(let i=0;i<=64;i++){
   const a=i*Math.PI*2/64,r=(1+.045*Math.sin(a*5)+.025*Math.sin(a*9+1))/1.07;
   const x=Math.cos(a)*r*spec.width*.5*scale,z=Math.sin(a)*r*spec.depth*.5*scale;
   if(i===0)shape.moveTo(x,z);else shape.lineTo(x,z);
  }
  const m=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshStandardMaterial({color,roughness,map:getSurfaceTexture('mud')}));
  const uv=m.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/3,uv.getY(i)/3);
  m.name=name;m.rotation.x=-Math.PI/2;m.position.y=y;group.add(m);return m;
 }
 disk('mud-bank',0x9a784f,1,.106,1);
 disk('mud-surface',0x875339,.88,.112,.68);
 const sheen=new THREE.MeshBasicMaterial({color:0xe3bb94,transparent:true,opacity:.24,depthWrite:false});
 for(const [x,z,w,d] of [[-.16,.09,.15,.075],[.21,-.14,.106,.053],[.025,.25,.084,.036]]){
  const patch=new THREE.Shape();
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16,r=1+.14*Math.sin(3*a)+.08*Math.sin(7*a);
   const u=w*spec.width*r*Math.cos(a),v=d*spec.depth*r*Math.sin(a);
   if(!i)patch.moveTo(u,v);else patch.lineTo(u,v);
  }
  const glint=new THREE.Mesh(new THREE.ShapeGeometry(patch),sheen);
  glint.name='mud-puddle';glint.rotation.x=-Math.PI/2;
  glint.position.set(x*spec.width,.118,z*spec.depth);group.add(glint);
 }
 return group;
}
