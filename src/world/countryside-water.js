import * as THREE from 'three';
import { waterY,waterDistance,nearRiverY,nearRiverDistance } from './countryside-water-layout.js';
export function createCountrysideWater(parent,terrain) {
 const pos=terrain.attributes.position, index=terrain.index, vertices=[];
 function point(i) {return [pos.getX(i),pos.getY(i),pos.getZ(i)];}
 for(const [level,distance] of [[waterY,waterDistance],[nearRiverY,nearRiverDistance]]) {
 for(let i=0;i<index.count;i+=3) {
  const tri=[point(index.getX(i)),point(index.getX(i+1)),point(index.getX(i+2))];
  if(!tri.some(p=>distance(p[0],p[2])<(level===waterY?5:3))) continue;
  const poly=[];
  for(let j=0;j<3;j++) {
   const a=tri[j],b=tri[(j+1)%3], inside=a[1]<=level, next=b[1]<=level;
   if(inside) poly.push(a);
   if(inside!==next) {const t=(level-a[1])/(b[1]-a[1]);poly.push([a[0]+(b[0]-a[0])*t,level,a[2]+(b[2]-a[2])*t]);}
  }
  for(let j=1;j+1<poly.length;j++) for(const p of [poly[0],poly[j],poly[j+1]]) vertices.push(p[0],level+.025,p[2]);
 }
 }
 const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 const colors=[]; const a=new THREE.Color(0x368fae),b=new THREE.Color(0x72c7c0),c=new THREE.Color();
 for(let i=0;i<vertices.length;i+=3) {const x=vertices[i],z=vertices[i+2];c.copy(a).lerp(b,.25+.18*Math.sin(x*.7+z*.3)+.12*Math.cos(z*1.2)).toArray(colors,colors.length);}
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();geo.computeBoundingSphere();
 const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));mesh.name='Countryside ponds and stream';parent.add(mesh);return mesh;
}
