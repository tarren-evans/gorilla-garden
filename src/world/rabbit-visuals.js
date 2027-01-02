import {getSurfaceTexture} from './materials.js';
import {fitCollar} from './collars.js';
import * as THREE from 'three';
import {getRabbitResident} from '../data/rabbit-residents.js';
export const RABBIT_POSES=Object.freeze(['idle','hop','nibble','groom','sleep','settle']);
const sphere=new THREE.SphereGeometry(1,20,14),small=new THREE.SphereGeometry(1,12,8);
export function createRabbitModel(id,{scale=1}={}){
 const resident=getRabbitResident(id);
 if(!resident||!Number.isFinite(scale)||scale<=0||scale>4)throw new RangeError('Invalid rabbit model');
 const a=resident.appearance,root=new THREE.Group();root.name='rabbit-'+id;root.scale.setScalar(scale);
 root.userData={residentId:id,residentName:resident.name,permanent:true};
 const mats=[],mat=color=>{const m=new THREE.MeshStandardMaterial({color,roughness:.91});mats.push(m);return m;};
 const coat=mat(a.coat),accent=mat(a.accent),inner=mat(a.inner),dark=mat(0x252024),white=mat(0xfff9ed);
 for(const material of [coat,accent])material.map=getSurfaceTexture('down');
 function mesh(parent,g,m,p,s,name){const o=new THREE.Mesh(g,m);o.position.set(...p);o.scale.set(...s);o.name=name;parent.add(o);return o;}
 const rig=new THREE.Group();root.add(rig);
 mesh(rig,sphere,coat,[0,.37,-.09],[.34*a.body,.32,.48],'body');
 mesh(rig,sphere,accent,[0,.32,.19],[.245,.22,.245],'chest');
 mesh(rig,sphere,accent,[0,.40,-.52],[.145,.155,.145],'tail');
 for(const sign of [-1,1]){
  mesh(rig,sphere,coat,[sign*.25,.24,-.25],[.18,.22,.28],'haunch');
  mesh(rig,small,accent,[sign*.22,.105,-.14],[.12,.105,.235],'hind-paw');
  mesh(rig,small,coat,[sign*.145,.095,.30],[.075,.095,.15],'front-paw');
 }
 const head=new THREE.Group();head.name='head-rig';head.position.set(0,.56,.28);rig.add(head);
 fitCollar(head,resident,-.067,-.012,.246,.235,.27);
 mesh(head,sphere,coat,[0,.07,.01],[.26,.255,.245],'head');
 if(id==='patches')mesh(head,sphere,accent,[.12,.12,.075],[.13,.18,.17],'face-patch');
 for(const sign of [-1,1]){
  mesh(head,small,accent,[sign*.10,-.01,.19],[.12,.10,.115],'cheek');
  mesh(head,small,dark,[sign*.213,.13,.125],[.042,.055,.047],'eye');
  mesh(head,small,white,[sign*.240,.147,.147],[.014,.015,.014],'eye-glint');
 }
 mesh(head,small,inner,[0,.035,.283],[.047,.032,.035],'nose');
 const closed=[];for(const sign of [-1,1])closed.push(mesh(head,small,dark,[sign*.213,.13,.125],[.042,.008,.047],'closed-eye'));
 const ears=[],eyes=[];
 head.traverse(o=>{if(o.name==='eye'||o.name==='eye-glint')eyes.push(o);});
 for(const sign of [-1,1]){
  const ear=new THREE.Group();ear.name=sign<0?'left-ear-rig':'right-ear-rig';ear.position.set(sign*(a.lop?.235:.14),a.lop?.16:.24,-.025);head.add(ear);ears.push(ear);
  mesh(ear,sphere,coat,[0,.22*a.ear,0],[.095,.26*a.ear,.068],'ear');
  mesh(ear,small,inner,[0,.22*a.ear,.054],[.060,.19*a.ear,.018],'inner-ear');
 }
 let disposed=false;
 function setPose(mode='idle',time=0){
  if(disposed)throw new Error('Rabbit model disposed');
  if(!RABBIT_POSES.includes(mode)||!Number.isFinite(time)||time<0)throw new RangeError('Invalid rabbit pose');
  const hop=(mode==='hop'||mode==='settle')?Math.max(0,Math.sin(time*7)):0;
  const asleep=mode==='sleep',tucked=asleep||mode==='settle';
  rig.position.y=hop*.19;rig.rotation.set(-hop*.13,0,0);rig.scale.set(1,asleep?.76:1,1);
  for(const eye of eyes){eye.visible=!asleep;}for(const eye of closed)eye.visible=asleep;
  head.rotation.set(asleep?.24:mode==='nibble'?.20+.065*Math.sin(time*12):mode==='groom'?.16+.07*Math.sin(time*8):.025*Math.sin(time*3),mode==='groom'?.24*Math.sin(time*5):.055*Math.sin(time*2),0);
  ears.forEach((ear,i)=>{const sign=i===0?-1:1;ear.rotation.set((tucked?(a.lop?-.45:-1.25):-.10)+.055*Math.sin(time*3+i),0,-sign*((tucked?(a.lop?2.94:.08):a.lop?2.62:.18)+.045*Math.sin(time*4+i)));});
  return root;
 }
 function dispose(){if(disposed)return;disposed=true;root.removeFromParent();mats.forEach(m=>m.dispose());}
 setPose();return Object.freeze({root,resident,setPose,dispose});
}
