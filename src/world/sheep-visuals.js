import {getSurfaceTexture} from './materials.js';
import {fitCollar} from './collars.js';
import * as THREE from 'three';
import {getSheepResident} from '../data/sheep-residents.js';
export const SHEEP_POSES=Object.freeze(['idle','walk','graze','rest']);
const sphere=new THREE.SphereGeometry(1,16,12),puff=new THREE.IcosahedronGeometry(1,1),small=new THREE.SphereGeometry(1,12,8);
export function createSheepModel(id,{scale=1}={}){
 const resident=getSheepResident(id);
 if(!resident||!Number.isFinite(scale)||scale<=0||scale>4)throw new RangeError('Invalid sheep model');
 const a=resident.appearance,root=new THREE.Group();root.name='sheep-'+id;root.scale.setScalar(scale*a.size);
 root.userData={residentId:id,residentName:resident.name,permanent:true};
 const mats=[],mat=color=>{const m=new THREE.MeshStandardMaterial({color,roughness:.91});mats.push(m);return m;};
 const wool=mat(a.wool),face=mat(a.face),accent=mat(a.accent),hoof=mat(0x343239),eye=mat(0x242026),white=mat(0xfff9ed),inner=mat(0xc79894);
 for(const material of [wool,face,accent])material.map=getSurfaceTexture(material===face?'coat':'fleece');
 function mesh(parent,g,m,p,s,name){const o=new THREE.Mesh(g,m);o.position.set(...p);o.scale.set(...s);o.name=name;parent.add(o);return o;}
 const torso=new THREE.Group();root.add(torso);
 mesh(torso,sphere,wool,[0,.85,-.08],[.37,.37,.65],'body');
 const fleece=new THREE.Group();fleece.name='fleece';torso.add(fleece);
 // Layered overlapping soft curls: deterministic, no textures or extra assets.
 for(let row=0;row<3;row++){
  const z=-.52+row*.40;
  for(let i=0;i<8;i++){
   const ang=i*Math.PI/4+(row%2)*.24;
   mesh(fleece,puff,(id==='oreo'&&i===2&&row===0)||((i+row)%5===0)?accent:wool,
    [.39*Math.sin(ang),.85+.32*Math.cos(ang),z],[.245,.245,.265],'wool-curl');
  }
 }
 mesh(fleece,puff,wool,[0,.86,-.64],[.32,.31,.29],'rump-fleece');
 mesh(torso,sphere,wool,[0,.87,-.71],[.13,.15,.21],'tail');
 const legs=[];
 for(const x of [-.24,.24])for(const z of [-.37,.30]){
  const leg=new THREE.Group();leg.position.set(x,.63,z);root.add(leg);legs.push(leg);
  mesh(leg,sphere,face,[0,-.25,0],[.08,.27,.08],'leg');
  mesh(leg,small,hoof,[0,-.55,.03],[.105,.08,.13],'hoof');
 }
 const openEyes=[],closedEyes=[];
 const head=new THREE.Group();head.position.set(0,1.0,.47);torso.add(head);
 fitCollar(head,resident,-.051,.06,.27,.29,.68);
 mesh(head,sphere,face,[0,.06,.14],[.245,.27,.28],'head');
 mesh(head,sphere,face,[0,-.075,.35],[.18,.15,.18],'muzzle');
 mesh(head,small,hoof,[0,-.07,.495],[.09,.045,.035],'nose');
 mesh(head,puff,wool,[0,.26,.08],[.25,.145,.24],'forelock');
 for(const sign of [-1,1]){
  const ear=new THREE.Group();ear.position.set(sign*.19,.14,.07);ear.rotation.z=sign*-.22;head.add(ear);
  mesh(ear,sphere,face,[sign*.135,0,0],[.19,.085,.10],'ear');
  mesh(ear,small,inner,[sign*.15,0,.077],[.12,.045,.025],'inner-ear');
  openEyes.push(mesh(head,small,eye,[sign*.211,.13,.24],[.055,.063,.045],'eye'));
  openEyes.push(mesh(head,small,white,[sign*.231,.148,.267],[.017,.019,.012],'eye-glint'));
  closedEyes.push(mesh(head,small,eye,[sign*.218,.13,.24],[.048,.012,.043],'closed-eye'));
 }
 let disposed=false;
 function setFleece(fraction=1){
  if(disposed)throw new Error('Sheep model disposed');
  if(!Number.isFinite(fraction)||fraction<0||fraction>1)throw new RangeError('Invalid fleece fraction');
  fleece.visible=fraction>0;
  // Shrink curls individually toward their already-attached centers, not the scene origin.
  for(const o of fleece.children){const base=o.userData.fullScale??(o.userData.fullScale=o.scale.clone());o.scale.copy(base).multiplyScalar(.55+.45*fraction);}
  return root;
 }
 function setPose(mode='idle',time=0){
  if(disposed)throw new Error('Sheep model disposed');
  if(!SHEEP_POSES.includes(mode)||!Number.isFinite(time)||time<0)throw new RangeError('Invalid sheep pose');
  const resting=mode==='rest';
  torso.position.y=resting?-.25:0;
  head.position.y=mode==='graze'?.68:1.0;
  head.rotation.set(mode==='graze'?.96+.08*Math.sin(time*6):resting?.16:.035*Math.sin(time*2),resting?0:.07*Math.sin(time*1.5),0);
  openEyes.forEach(e=>e.visible=!resting);closedEyes.forEach(e=>e.visible=resting);
  legs.forEach((leg,i)=>{leg.position.y=resting?.28:.63;leg.scale.y=resting?.44:1;leg.rotation.x=mode==='walk'?.26*Math.sin(time*6+((i===0||i===3)?0:Math.PI)):0;});
  return root;
 }
 function dispose(){if(disposed)return;disposed=true;root.removeFromParent();mats.forEach(m=>m.dispose());}
 setFleece();setPose();return Object.freeze({root,resident,setFleece,setPose,dispose});
}
