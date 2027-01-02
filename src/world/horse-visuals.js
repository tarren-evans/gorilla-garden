import {fitCollar} from './collars.js';
import * as THREE from 'three';
import {getGardenMaterial} from './materials.js';
import {getHorseResident,HORSE_RESIDENTS} from '../data/horse-residents.js';

export const HORSE_POSES=['idle','walk','trot','graze','rest'];
const oval=new THREE.SphereGeometry(1,14,10);
const cream=0xfff5da,hoof=0x352a29;
function joint(parent,x,y,z){
 const node=new THREE.Group();
 node.position.set(x,y,z);parent.add(node);return node;
}
function part(parent,color,x,y,z,w,h,d,tilt=0){
 const mesh=new THREE.Mesh(oval,getGardenMaterial(color,w>.15&&h>.12?'coat':h>.145&&w>.09?'down':null));
 mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.x=tilt;
 parent.add(mesh);return mesh;
}
export function createHorseModel(id){
 const resident=getHorseResident(id),index=HORSE_RESIDENTS.indexOf(resident);
 const {coat,accent,size}=resident.appearance;
 const root=new THREE.Group(),body=joint(root,0,1.06,0);
 root.scale.setScalar(size);
 part(body,coat,0,0,0,.385,.392,.785);
 for(const side of [-1,1])part(body,coat,0,.016,side*.495,.347,.395,.355);
 if(index===3){
  part(body,accent,0,.02,-.48,.352,.403,.378);
  part(body,accent,0,.04,.47,.351,.38,.333);
 }
 if(index===4)for(const side of [-1,1])for(let i=0;i<6;i++){
  const z=(i%3-1)*.155,y=.12*Math.floor(i/3)-.025;
  part(body,0xf1eeea,side*.385*Math.sqrt(1-(y/.392)**2-(z/.785)**2),y,z,.014,.042,.052);
 }
 const neck=joint(body,0,.09,.48);
 fitCollar(neck,resident,.325,.154,.24,.263,.43);
 part(neck,coat,0,.32,.15,.235,.535,.254,.43);
 for(let i=0;i<7;i++){
  const t=i/6;
  part(neck,accent,-.058,.08+t*.61,-.065+t*.246,.142,.16,.113,.46);
 }
 const head=joint(neck,0,.66,.342);
 part(head,coat,0,.005,.067,.245,.292,.302);
 part(head,coat,0,-.12,.29,.182,.19,.297,.54);
 part(head,index===3?0xe0a08d:0x60453e,0,-.216,.46,.18,.137,.155,.44);
 if(index!==2)part(head,cream,0,.025,.311,index===0?.072:.038,.058,index===4?.07:.175,.65);
 else part(head,cream,0,.139,.323,.055,.049,.018);
 const eyes=[];
 for(const side of [-1,1]){
  const ear=part(head,coat,side*.14,.297,-.013,.073,.165,.07,-.13);
  ear.rotation.z=-side*.23;
  part(head,0xd59887,side*.15,.326,.036,.038,.095,.027,-.13);
  const eye=joint(head,side*.197,.044,.226);
  part(eye,0x251d23,0,0,0,.045,.059,.044);
  part(eye,cream,side*.015,.021,.03,.014,.016,.012);
  eyes.push(eye);
  part(head,hoof,side*.093,-.197,.588,.034,.022,.018);
 }
 part(head,accent,-.055,.207,.18,.132,.098,.18,.64).rotation.z=.3;
 const tail=joint(body,0,.16,-.731);
 part(tail,accent,0,-.22,-.13,.117,.318,.111,.42);
 part(tail,accent,0,-.595,-.224,.134,.36,.104,.08);
 const legs=[];
 for(const x of [-1,1])for(const z of [-1,1]){
  const hip=joint(body,x*.206,-.092,z*.5);
  part(hip,coat,0,-.172,0,.125,.285,.149);
  const knee=joint(hip,0,-.435,0);
  part(knee,coat,0,-.167,0,.073,.223,.077);
  const sock=index===1||index===3||(index===0&&z<0)||(index===5&&x<0);
  part(knee,sock?cream:coat,0,-.338,.003,.077,.136,.082);
  part(knee,hoof,0,-.459,.024,.091,.074,.116);
  legs.push({hip,knee,x,z});
 }
 const brush=joint(body,0,.45,0);
 brush.name='grooming-brush';brush.visible=false;
 part(brush,0xffbd48,0,0,0,.21,.055,.145);
 part(brush,0x277779,0,.063,0,.155,.067,.064);
 for(let i=-2;i<=2;i++)part(brush,cream,i*.067,-.054,0,.038,.051,.11);
 function setPose(pose,time,settle=1,stroke=Infinity){
  const trot=pose==='trot',moving=trot||pose==='walk',rest=pose==='rest'?settle:0;
  const beat=time*(trot?9:5.4);
  const grooming=stroke<.62?Math.sin(stroke/.62*Math.PI):0;
  body.position.y=1.06+(moving?.035*Math.abs(Math.sin(beat)):.008*Math.sin(time*2));
  for(const {hip,knee,x,z} of legs){
   const phase=beat+(x<0?Math.PI:0)+(z<0?(trot?Math.PI:Math.PI*.55):0);
   hip.rotation.x=moving?(trot?.38:.19)*Math.sin(phase):0;
   knee.rotation.x=moving?z*(trot?.62:.29)*Math.max(0,Math.cos(phase)):0;
  }
  neck.rotation.x=pose==='graze'?1.63+.035*Math.sin(time*4):.5*rest+.1*grooming+.035*Math.sin(time*2);
  head.rotation.x=pose==='graze'?-1.09:.12*rest+.04*Math.sin(time*3);
  for(const eye of eyes)eye.scale.y=1-.91*rest;
  tail.rotation.z=(.18*Math.sin(time*2)+.18*grooming)*(1-rest);
  brush.visible=stroke<.62;
  if(brush.visible){
   brush.position.set(-.18*grooming,.462-.041*grooming,.32-stroke*1.16);
   brush.rotation.z=.42*grooming;
  }
 }
 return {root,resident,setPose};
}
