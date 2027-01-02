import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cropFarm} from '../gameplay/ember-watch.js';

// One shared, low-poly replacement per damaged bed. The original crop rig
// stays intact so each farm keeps its own plant and growth animations.
let template;
function dugSoil(){
 if(template)return template;
 const parts=[];
 function add(g,tint){
  const geo=g.index?g.toNonIndexed():g;
  geo.deleteAttribute('uv');
  const colors=new Float32Array(geo.attributes.position.count*3),c=new T.Color(tint);
  for(let i=0;i<colors.length;i+=3)c.toArray(colors,i);
  geo.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(geo);
 }
 for(const s of [-1,1]){
  add(new T.BoxGeometry(2.7,.36,.16).translate(0,.28,1.27*s),0xdba661);
  add(new T.BoxGeometry(.16,.36,2.38).translate(1.27*s,.28,0),0xdba661);
 }
 // A sloping lip leads down to a dark hollow, surrounded by heaped soil.
 add(new T.BoxGeometry(2.38,.08,2.38).translate(0,.15,0),0x422316);
 const ring=new T.RingGeometry(.36,1,16,3).rotateX(-Math.PI/2);
 const pos=ring.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),r=Math.hypot(x,z);
  const k=1.19*r/Math.max(Math.abs(x),Math.abs(z));
  pos.setXYZ(i,x*k,.19+.23*Math.min(1,(r-.36)*2.8),z*k);
 }
 ring.computeVertexNormals();add(ring,0x784025);
 for(let i=0;i<28;i++){
  const a=i*2.4,r=.7+.32*(i%4)/3,w=.15+.12*Math.sin(i*1.8)**2;
  add(new T.IcosahedronGeometry(1,0).scale(w,w*.88,w*.91).rotateY(a)
   .translate(r*Math.cos(a),.42+.055*Math.sin(i),r*Math.sin(a)),[0x9b5831,0x713a20,0x884928,0x60341d][i%4]);
 }
 // A tipped sprout is a cue to plant again.
 add(new T.CylinderGeometry(.035,.05,.58,6).rotateZ(-1.15).translate(.64,.63,.32),0x7ca538);
 for(const s of [-1,1])add(new T.IcosahedronGeometry(1,0).scale(.19,.065,.1).rotateY(s*.82).translate(1,.73,.32+s*.1),0x98b844);
 template=new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true}));
 template.name='Dug-up planter';
 return template;
}
export function damagedBeds(world){
 const shown=new Map();
 return function sync(dug){
  for(const [plot,mesh] of shown)if(!dug.includes(mesh.userData.key)){
   mesh.removeFromParent();plot.visible=true;shown.delete(plot);
  }
  for(const key of dug){
   const [farm,id]=key.split('/');
   if(!Object.values(cropFarm).includes(Number(farm)))continue;
   const plot=world.getLoadedFarm(Number(farm))?.garden.plots.find(b=>String(b.id)===id)?.group;
   if(!plot||shown.has(plot))continue;
   const mesh=dugSoil().clone();
   mesh.userData.key=key;
   mesh.position.copy(plot.position);mesh.quaternion.copy(plot.quaternion);
   mesh.scale.copy(plot.scale);
   const bed=plot.children.find(c=>c.name.endsWith('-bed'));
   if(bed)mesh.scale.multiply(bed.scale);
   plot.visible=false;plot.parent.add(mesh);shown.set(plot,mesh);
  }
 };
}
