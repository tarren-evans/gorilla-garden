import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {contactShade} from './contact-shade.js';

export function makeWendigo(){
 const root=new T.Group(),body=new T.Group(),head=new T.Group();
 root.name='Bramble';root.add(body);body.add(head);
 contactShade(root,2.3,1.55,.14);
 const fur=0x42324c,ruff=0x67435b,hoof=0x281f38,bone=0xffedc3,wood=0xc27c49,scarf=0xe45732;
 const mat=new T.MeshLambertMaterial({vertexColors:true});
 function batch(parent,paint){
  const parts=[];
  function piece(g,color){
   const geo=g.index?g.toNonIndexed():g;
   geo.deleteAttribute('uv');
   const c=new T.Color(color),a=new Float32Array(geo.attributes.position.count*3);
   for(let i=0;i<a.length;i+=3)c.toArray(a,i);
   geo.setAttribute('color',new T.BufferAttribute(a,3));parts.push(geo);
  }
  function round(x,y,z,w,h,d,color,r=0){
   piece(new T.SphereGeometry(1,12,9).scale(w,h,d).rotateZ(r).translate(x,y,z),color);
  }
  function branch(a,b,w,v,color){
   const p=new T.Vector3(...a),q=new T.Vector3(...b),dir=q.clone().sub(p);
   const g=new T.CylinderGeometry(v,w,dir.length(),8);
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
   piece(g.translate(...p.lerp(q,.5).toArray()),color);
  }
  paint(round,branch,piece);
  parent.add(new T.Mesh(mergeGeometries(parts),mat));
 }
 head.position.set(0,1.96,.16);
 batch(head,(ball,twig,piece)=>{
  // Jefe's straw hat, squeezed between the antlers.
  for(const [y,r1,r2,h,c] of [[.41,.505,.54,.066,0xf1b452],[.53,.267,.338,.21,0xffcd6a],[.481,.324,.341,.074,0x147575],[.522,.316,.32,.024,0xc44728]]){
   piece(new T.CylinderGeometry(r1,r2,h,16).translate(0,y,.135),c);
  }
  ball(0,0,0,.58,.54,.48,fur);
  ball(0,.01,.245,.49,.47,.32,bone);
  ball(0,-.23,.485,.245,.26,.194,bone);
  ball(0,-.25,.66,.126,.083,.061,hoof);
  for(const s of [-1,1]){
   ball(.55*s,.16,-.04,.28,.133,.105,ruff,.53*s);
   ball(.565*s,.18,.02,.19,.075,.058,0xe59279,.53*s);
   ball(.227*s,.015,.514,.154,.18,.068,hoof,-.19*s);
   const p=(x,y,z=0)=>[s*x,y,z];
   ball(s*.625,.625,0,.099,.099,.099,wood);
   ball(s*.975,.773,0,.062,.062,.062,wood);
   twig(p(.28,.32),p(.63,.65),.115,.087,wood);
   twig(p(.61,.6),p(.82,1.08,-.13),.095,.018,bone);
   twig(p(.61,.62),p(.99,.78),.079,.055,wood);
   twig(p(.96,.76),p(1.08,.99,.06),.06,.008,bone);
   twig(p(.46,.51),p(.43,.9,.09),.068,.013,bone);
  }
 });
 const eyeMat=new T.MeshBasicMaterial({color:0xffed29,toneMapped:false});
 const limbs=[];
 for(const s of [-1,1]){
  const eye=new T.Mesh(new T.SphereGeometry(1,10,7),eyeMat);
  eye.name="Yellow eye";eye.scale.set(.053,.079,.028);eye.position.set(.21*s,.013,.579);head.add(eye);
  for(const arm of [false,true]){
   const joint=new T.Group();body.add(joint);
   joint.position.set(s*(arm?.46:.21),arm?1.45:.77,0);
   batch(joint,(ball,twig,piece)=>{
    const len=arm?.77:.56;
    twig([0,0,0],[s*.12,-len,.04],.155,.09,fur);
    ball(.12*s,-len,.08,.133,.12,.17,hoof);
    ball(0,0,0,.175,.21,.18,arm?ruff:fur);
   });
   limbs.push({joint,arm,sign:arm?-s:s});
  }
 }
 batch(body,(ball,twig,piece)=>{
  ball(0,1.13,0,.451,.635,.336,fur);
  ball(0,1.53,0,.59,.29,.4,ruff);
  for(const s of [-1,1])for(let i=0;i<3;i++){
   const y=1.38-i*.155,w=.38-i*.033;
   twig([s*.034,y,.337],[s*w*.56,y-.059,.31],.04,.041,bone);
   twig([s*w*.56,y-.059,.31],[s*w,y-.024,.18],.041,.021,bone);
  }
  // The striped poncho gathers into a short cape so the ribs stay visible.
  for(const [y,w,c] of [[1.515,.646,0xffefbd],[1.555,.62,0x147575],[1.594,.595,0xffbc37],[1.64,.56,scarf]]){
   piece(new T.CylinderGeometry(w-.025,w,.05,18).scale(1,1,.736).translate(0,y,.01),c);
  }
  ball(0,1.17,-.302,.565,.525,.129,0x147575);
  ball(.466,1.42,.31,.09,.26,.075,scarf,.42);
  ball(.33,1.59,.384,.121,.121,.105,0xffba41);
 });
 function animate(t,speed){
  const step=Math.sin(t*7)*speed;
  for(const {joint,sign} of limbs)joint.rotation.x=step*sign*.58;
  body.position.y=.016*Math.sin(t*3)+.085*Math.abs(step);
  head.rotation.z=.105*Math.sin(t*2);head.rotation.y=.115*Math.sin(t*1.5);
 }
 function throwPose(lift,wind,recover){
  body.position.y=-.18*wind;
  body.rotation.x=(.23*wind-.14*lift)*(1-recover);
  head.rotation.x=.24*lift*(1-recover);
  for(const {joint,arm} of limbs){
   joint.rotation.x=arm?-(1.12+lift*1.22-.36*wind)*(1-recover):0;
   joint.scale.y=arm?1+.31*(1-recover):1;
  }
 }
 return {root,animate,throwPose};
}
