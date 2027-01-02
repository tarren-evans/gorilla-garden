import {getSurfaceTexture} from './materials.js';
import {fitCollar} from './collars.js';
import * as THREE from 'three';
import {getPigResident} from '../data/pig-residents.js';
import {makePigCoatPixels} from './pig-plumage.js';
export const PIG_POSES=Object.freeze(['idle','walk','sniff','rest']);
const sphere=new THREE.SphereGeometry(1,16,12),small=new THREE.SphereGeometry(1,12,8);
export function createPigModel(id,{scale=1}={}){
 const resident=getPigResident(id);
 if(!resident||!Number.isFinite(scale)||scale<=0||scale>4)throw new RangeError('Invalid pig model');
 const a=resident.appearance,root=new THREE.Group();root.name='pig-'+id;root.scale.setScalar(scale*a.size);
 root.userData={residentId:id,residentName:resident.name,permanent:true};
 const mats=[],mat=color=>{const m=new THREE.MeshStandardMaterial({color,roughness:.9});mats.push(m);return m;};
 const coat=mat(a.coat),accent=mat(a.accent),hoof=mat(0x675355),eye=mat(0x292328),white=mat(0xfff9ed),nostril=mat(0x885b5c);
 for(const material of [coat,accent])material.map=getSurfaceTexture('coat');
 function mesh(parent,g,m,p,s,name){const o=new THREE.Mesh(g,m);o.position.set(...p);o.scale.set(...s);o.name=name;parent.add(o);return o;}
 const torso=new THREE.Group();root.add(torso);
 let bodyMaterial=coat,coatTexture=null;
 if(id==='spot'){
  coatTexture=new THREE.DataTexture(makePigCoatPixels(a.coat,a.accent),128,128,THREE.RGBAFormat);
  const grain=getSurfaceTexture('coat').image.data;
  const pixels=coatTexture.image.data;
  for(let i=0;i<pixels.length;i+=4)for(let c=0;c<3;c++)pixels[i+c]*=grain[i]/255;
  coatTexture.magFilter=THREE.LinearFilter;coatTexture.minFilter=THREE.LinearMipmapLinearFilter;coatTexture.generateMipmaps=true;
  coatTexture.colorSpace=THREE.SRGBColorSpace;coatTexture.needsUpdate=true;
  bodyMaterial=mat(0xffffff);bodyMaterial.map=coatTexture;
 }
 mesh(torso,sphere,bodyMaterial,[0,.61,-.05],[.45,.40,.65],'body');
 mesh(torso,small,accent,[0,.79,-.70],[.10,.10,.15],'tail');
 const legs=[];
 for(const x of [-.29,.29])for(const z of [-.39,.27]){
  const leg=new THREE.Group();leg.position.set(x,.42,z);root.add(leg);legs.push(leg);
  mesh(leg,sphere,coat,[0,-.16,0],[.11,.20,.11],'leg');
  mesh(leg,small,hoof,[0,-.35,.03],[.115,.07,.13],'hoof');
 }
 const openEyes=[],closedEyes=[];
 const head=new THREE.Group();head.position.set(0,.70,.46);torso.add(head);
 fitCollar(head,resident,.006,-.01,.314,.29,.86);
 mesh(head,sphere,coat,[0,.05,.05],[.31,.28,.28],'head');
 mesh(head,sphere,accent,[0,-.035,.33],[.23,.16,.13],'snout');
 for(const x of [-.085,.085])mesh(head,small,nostril,[x,-.035,.445],[.035,.045,.018],'nostril');
 for(const sign of [-1,1]){
  const ear=mesh(head,sphere,coat,[sign*.23,.27,-.01],[.115,.20,.07],'ear');ear.rotation.z=sign*-.38;
  openEyes.push(mesh(head,small,eye,[sign*.24,.12,.20],[.043,.055,.035],'eye'));
  openEyes.push(mesh(head,small,white,[sign*.26,.14,.226],[.014,.016,.012],'eye-glint'));
  closedEyes.push(mesh(head,small,eye,[sign*.244,.12,.20],[.04,.012,.035],'closed-eye'));
 }
 let disposed=false;
 function setPose(mode='idle',time=0){
  if(disposed)throw new Error('Pig model disposed');
  if(!PIG_POSES.includes(mode)||!Number.isFinite(time)||time<0)throw new RangeError('Invalid pig pose');
  const rest=mode==='rest';
  torso.position.y=rest?-.20:0;head.rotation.set(mode==='sniff'?.22+.08*Math.sin(time*6):rest?.10:0,rest?0:.05*Math.sin(time*2),0);
  openEyes.forEach(e=>e.visible=!rest);closedEyes.forEach(e=>e.visible=rest);
  legs.forEach((leg,i)=>{leg.position.y=rest?.20:.42;leg.scale.y=rest?.48:1;leg.rotation.x=mode==='walk'?.25*Math.sin(time*6+((i===0||i===3)?0:Math.PI)):0;});
  return root;
 }
 function dispose(){if(disposed)return;disposed=true;root.removeFromParent();mats.forEach(m=>m.dispose());if(coatTexture)coatTexture.dispose();}
 setPose();return Object.freeze({root,resident,setPose,dispose});
}
