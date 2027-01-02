import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {getSurfaceTexture} from './materials.js';
import * as THREE from 'three';
const colors=[0x147d80,0xb73359,0x5344ac,0x2164ae,0xc05b1d,0x458233,0x993589];
// Rounded, closed leather cross-section with a slightly wider lower edge.
const ring=new THREE.LatheGeometry([[.922,-.5],[.99,-.5],[1.018,-.40],[1.018,.4],[.99,.5],[.922,.5],[.922,-.5]].map(([x,y])=>new THREE.Vector2(x,y)),32);
const plate=new RoundedBoxGeometry(1,1,1,2,.14);
const plaque=new THREE.BoxGeometry(1,1,1);
const face=new THREE.PlaneGeometry(1,1);
const gold=new THREE.MeshStandardMaterial({color:0xf6bd51,roughness:.56});
const bands=colors.map(color=>new THREE.MeshStandardMaterial({color,map:getSurfaceTexture('leather'),roughness:.75}));
const tags=new Map();
function enamel(name,color){
 const key=name+color;
 if(!tags.has(key)){
  let map=null;
  if(typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=256;c.height=96;
   const ctx=c.getContext('2d');
   if(ctx){
    ctx.fillStyle='#'+colors[color].toString(16).padStart(6,'0');ctx.fillRect(0,0,256,96);
    ctx.font='900 62px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#ffffed';ctx.fillText(name,128,46,242);
    map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
   }
  }
  tags.set(key,new THREE.MeshBasicMaterial({map,color:map?0xffffff:colors[color]}));
 }
 return tags.get(key);
}
export function fitCollar(parent,resident,y,z,rx,rz,tilt=0){
 const color=Array.from(resident.id).reduce((v,c)=>(v*31+c.charCodeAt(0))%colors.length,1);
 const collar=new THREE.Group();collar.name='collar';parent.add(collar);
 collar.position.set(0,y,z);collar.rotation.x=tilt;
 const band=new THREE.Mesh(ring,bands[color]);
 const width=rx*(resident.name.length>6?1.05:.96),height=width*.435;
 band.scale.set(rx,rx*.242,rz);collar.add(band);
 const clasp=new THREE.Mesh(plaque,gold);
 collar.add(clasp);
 const tag=new THREE.Mesh(plate,gold);tag.name='collar-tag';
 tag.userData.name=resident.name;
 tag.position.set(0,-height*.58,rz+.045);tag.rotation.x=-tilt-.09;tag.scale.set(width,height,.036);collar.add(tag);
 // Join the band to the back of the tag even on a steeply tilted neck.
 const anchor=new THREE.Vector3(0,-rx*.06,rz);
 const socket=new THREE.Vector3(0,height*.24,-.014).applyQuaternion(tag.quaternion).add(tag.position);
 const along=socket.clone().sub(anchor);
 clasp.position.lerpVectors(anchor,socket,.5);
 clasp.scale.set(rx*.125,along.length()+.012,.014);
 clasp.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),along.normalize());
 const text=new THREE.Mesh(face,enamel(resident.name,color));
 text.scale.set(.89,.8,1);text.position.z=.51;tag.add(text);
 return collar;
}
