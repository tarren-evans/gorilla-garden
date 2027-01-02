import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from 'three';
import {bridgeX} from './homestead-layout.js';
import {nearRiverY} from './countryside-water-layout.js';
import {makeSalmon} from './river.js';
import {getGardenMaterial} from './materials.js';

const V=T.Vector3,up=new V(0,1,0),smooth=T.MathUtils.smoothstep;
const brass=0xffbd46,grip=0x53392c,teal=0x126765,steel=0x31485a,ivory=0xfff5d5;
export const releaseDuration=3.7;
export function createFishing(parent){
 const root=new T.Group();
 root.name='Bridge fishing';
 root.position.set(bridgeX+1.8,nearRiverY,-18.65);
 parent.add(root);
 function mesh(g,geo,c,x=0,y=0,z=0){
  const m=new T.Mesh(geo,getGardenMaterial(c));
  m.position.set(x,y,z);g.add(m);return m;
 }
 function cylinder(g,c,x,y,z,r,h,b=r){
  return mesh(g,new T.CylinderGeometry(r,b,h,12),c,x,y,z);
 }
 function hoop(g,c,r,t){
  return mesh(g,new T.TorusGeometry(r,t,6,24),c);
 }
 const ball=new T.SphereGeometry(1,12,8);
 // Brass clamp straddles the rail. The handle pivots on the cross pin.
 mesh(root,new T.BoxGeometry(.22,.19,.22),steel,0,1.095,0);
 cylinder(root,brass,0,1.23,0,.075,.18);
 const pivot=new V(0,1.34,0);
 cylinder(root,steel,0,pivot.y,0,.095,.25).rotation.x=Math.PI/2;
 const handle=new T.Group();
 root.add(handle);handle.position.copy(pivot);
 for(const [x,r,len,c] of [[-.16,.055,.53,0xc88b50],[-.43,.063,.08,grip],[-.36,.057,.025,brass],
  [.12,.06,.065,brass],[.23,.046,.18,steel],[.42,.057,.2,grip],[.53,.05,.034,brass]]){
  cylinder(handle,c,x,0,0,r,len).rotation.z=-Math.PI/2;
 }
 cylinder(handle,steel,.225,-.1,0,.022,.18);
 for(const [z,r,len,c] of [[0,.116,.14,teal],[-.07,.128,.027,brass],[.07,.128,.027,brass],[-.09,.092,.025,steel]]){
  cylinder(handle,c,.225,-.196,z,r,len).rotation.x=Math.PI/2;
 }
 const hand=mesh(handle,new RoundedBoxGeometry(.21,.19,.19,2,.052),0xf4bd91,-.15,-.018,.015);
 mesh(hand,new RoundedBoxGeometry(.13,.09,.095,1,.034),0xf4bd91,.03,.062,-.069);
 const crank=new T.Group();handle.add(crank);crank.position.set(.225,-.196,-.116);
 mesh(crank,new T.BoxGeometry(.125,.024,.021),brass,.05);
 cylinder(crank,grip,.11,0,-.034,.028,.08).rotation.x=Math.PI/2;

 // Integrate the tangent of a tapered blank so a bent rod keeps its length.
 const count=16,step=.135;
 const sections=Array.from({length:count},(_,i)=>{
  const r=.033-.021*i/count;
  return cylinder(root,i%4===3?brass:teal,0,0,0,r-.0013,step+.008,r);
 });
 const guides=[.04,.034,.029,.022].map(r=>hoop(root,steel,r,.007));
 guides.at(-1).name='Rod tip';
 const thread=new T.CylinderGeometry(.006,.006,1,6);
 const lines=Array.from({length:16},()=>{const m=mesh(root,thread,0xd2ece9);m.name='Fishing line';return m;});
 const dir=new V(),axis=new V(),end=new V(),guidePoint=new V(),lineStart=new V(),tip=new V(),point=new V();
 let n=0;
 function connect(to){
  const m=lines[n++];
  axis.subVectors(to,lineStart);
  m.scale.y=axis.length();
  m.position.lerpVectors(lineStart,to,.5);
  m.quaternion.setFromUnitVectors(up,axis.normalize());
  lineStart.copy(to);
 }
 const bob=new T.Group();root.add(bob);
 mesh(bob,ball,0xe84635).scale.setScalar(.105);
 cylinder(bob,ivory,0,-.015,0,.107,.054);
 cylinder(bob,brass,0,.135,0,.016,.14);
 const ripple=hoop(root,0xc5ffff,.27,.012);ripple.rotation.x=Math.PI/2;
 // Shallow oval landing net. Its long handle reaches back over the rail.
 const net=new T.Group();net.name='Landing net';root.add(net);
 const rim=hoop(net,0xcb8237,.72,.027);
 rim.rotation.x=Math.PI/2;rim.scale.x=.57;
 const basket=new T.Mesh(new T.SphereGeometry(1,16,5,0,Math.PI*2,Math.PI/2,Math.PI/2),
  new T.MeshBasicMaterial({color:0x214c53,wireframe:true,transparent:true,opacity:.7}));
 basket.scale.set(.41,.15,.72);net.add(basket);
 const shaft=cylinder(net,grip,-1.68,0,0,.034,2.62,.05);
 shaft.rotation.z=-Math.PI/2;
 cylinder(net,brass,-.45,0,0,.046,.15).rotation.z=Math.PI/2;
 const salmon=makeSalmon();root.add(salmon);
 const tail=salmon.getObjectByName('Tail');
 const armor=new T.Group();armor.name='Sturgeon scutes';salmon.add(armor);armor.visible=false;
 mesh(armor,ball,0x607982,-.53,0,0).scale.set(.23,.089,.093);
 for(let i=0;i<8;i++){
  const x=-.33+i*.102,y=Math.sqrt(1-(x/.53)**2);
  for(const s of [-1,0,1])mesh(armor,new T.OctahedronGeometry(.042),0xd6d7bd,x,(s?.038:.19)*y,s*.115*y).scale.set(1.24,.82,.62);
 }
 for(const s of [-1,1])for(const i of [1,2])cylinder(armor,0xb6b292,-.56,-.105,s*i*.031,.007,.107);

 const lip=new V(-.58,0,0),from=new V(),to=new V(),hook=new V();
 const drops=Array.from({length:12},()=>mesh(root,ball,0xbbefff));
 const camera=new T.PerspectiveCamera(60,1,.045,115);
 function view(aspect){
  camera.position.copy(root.position).add(point.set(-1.35,2.23,-.86));
  camera.lookAt(point.copy(root.position).add(axis.set(1.94,1.58,-.55)));
  camera.aspect=aspect;
  camera.fov=Math.max(59,Math.min(99,2*Math.atan(.63/aspect)*180/Math.PI));
  camera.updateProjectionMatrix();
  return camera;
 }
 let parked=false;
 function update(phase,time,near=true){
  root.visible=near||!!phase;
  if(!root.visible||(!phase&&parked))return;
  parked=!phase;
  const ready=phase==='ready',returning=phase==='release'?smooth(time,2.92,releaseDuration):0;
  const held=parked?0:ready?smooth(time,.12,.67):1-returning;
  hand.visible=held>.01;
  hand.scale.setScalar(smooth(held,0,.53));
  pivot.set(-.19*held,1.34+.09*held,-.055*held);
  handle.position.copy(pivot);
  const bite=phase==='bite',caught=phase==='release';
  const t=caught?time:0,lift=smooth(t,0,1.08),toss=smooth(t,1.63,2.76);
  const pulling=phase==='pull';
  const pull=pulling?1-.68*smooth(time,0,1.18):bite?smooth(time,0,.26):caught?1-smooth(t,1.04,1.65):0;
  const tension=pull*(.87+.13*Math.sin(time*9));
  const cast=ready?1:phase==='waiting'?1-smooth(time,0,.62):0;
  const pitch=T.MathUtils.lerp(1.03,.44+cast*.195+.32*lift-.42*smooth(t,1.49,2.15)+.14*smooth(t,2.15,2.9),held);
  const yaw=T.MathUtils.lerp(-.46,.26+.11*lift-.33*smooth(t,1.35,2.04)+.22*smooth(t,2.6,3.4),held);
  const bend=.14+.75*tension+.22*Math.sin(toss*Math.PI);
  crank.rotation.z=pulling?-Math.PI*6*smooth(time,0,1.1):-lift*27;
  handle.rotation.set(0,yaw,pitch,'YXZ');
  end.set(.53,0,0).applyQuaternion(handle.quaternion).add(pivot);
  lineStart.set(.27,-.112,0).applyQuaternion(handle.quaternion).add(pivot);
  n=0;
  for(let i=0;i<count;i++){
   const angle=pitch-bend*((i+.5)/count)**1.6;
   dir.set(Math.cos(angle)*Math.cos(yaw),Math.sin(angle),-Math.cos(angle)*Math.sin(yaw));
   const section=sections[i];
   section.position.copy(end).addScaledVector(dir,step*.5);
   section.quaternion.setFromUnitVectors(up,dir);
   end.addScaledVector(dir,step);
   if(i%4===3){
    const eye=guides[i>>2];
    guidePoint.copy(end);guidePoint.y-=.069-.0026*i;
    eye.position.copy(guidePoint);
    eye.quaternion.setFromUnitVectors(axis.set(0,0,1),dir);
    connect(guidePoint);
   }
  }
  tip.copy(lineStart);
  net.visible=caught&&t>.68&&t<2.28;
  if(net.visible){
   const scoop=smooth(t,.68,1.08),flick=smooth(t,1.45,1.79),lower=smooth(t,1.79,2.28);
   net.position.set(.46+1.03*scoop+.26*flick-.91*lower,
    .39+.96*scoop-.105*smooth(t,1.28,1.5)+.27*flick-.97*lower,
    -1.53+.66*scoop-.14*flick-.6*lower);
   net.rotation.set(0,-.41,-.36*(1-scoop)+.19*flick-.76*lower,'YXZ');
  }
  bob.position.set(3.32-1.6*cast,.082+cast*1.32+Math.sin(time*5)*.023-.09*tension,-.97+.11*tension*Math.sin(time*7));
  if(parked||ready||cast>0){
   point.copy(tip);point.y-=.66;
   bob.position.lerp(point,parked||ready?1:cast);
  }
  hook.copy(bob.position);hook.y+=.205;
  salmon.visible=caught&&t<2.78;
  if(caught){
   // Bring the salmon up by its mouth, hold it broadside, then unhook
   // and send it back over the water in a separate, head-first arc.
   from.set(3.32,-.18,-.97);to.set(1.51,1.33,-.87);
   salmon.position.lerpVectors(from,to,lift);
   salmon.position.y+=.45*Math.sin(lift*Math.PI)+.09*lift-.105*smooth(t,1.28,1.5)+.27*smooth(t,1.45,1.79);
   salmon.rotation.set(.09*Math.sin(time*14),-1.26,-1.1+.96*lift+.06*Math.sin(time*11),'YXZ');
   if(t>1.63){
    const u=Math.min(1,(t-1.63)/1.13);
    salmon.position.set(1.51+2.11*u,1.46*(1-u)+4.5*u*(1-u)-.3*u,-.87-.77*u);
    salmon.rotation.y=-1.26-1.53*smooth(u,0,1);
    salmon.rotation.z=T.MathUtils.lerp(-.14,-Math.atan2(2.84-9*u,2.14),smooth(u,0,.21));
   }
   tail.rotation.y=.62*Math.sin(time*22);
   hook.copy(lip).multiply(salmon.scale).applyQuaternion(salmon.quaternion).add(salmon.position);
   if(t>1.45){
    point.copy(tip);point.y-=.46;
    hook.lerp(point,smooth(t,1.45,1.81));
   }
  }
  if(caught){
   // The float slides up the leader as the fish rises.
   bob.position.lerpVectors(hook,tip,.17+.38*smooth(t,1.4,1.8));
  }
  for(let i=1;i<=12;i++){
   const u=i/12;
   point.lerpVectors(tip,hook,u);
   point.y-=(1-pull)*(caught?0:.14)*4*u*(1-u);
   connect(point);
  }
  const splash=t-2.69;
  ripple.visible=!parked&&!ready&&(caught?splash>=0:cast<.04);
  ripple.position.set(caught?3.62:bob.position.x,.038,caught?-1.64:bob.position.z);
  ripple.scale.setScalar(caught?.5+3*Math.max(0,splash):1+.24*Math.sin(time*6)+.5*tension);
  drops.forEach((d,i)=>{
   const u=splash/(.48+.11*(i%4)),a=i*2.4;
   d.visible=caught&&u>0&&u<1;
   if(!d.visible)return;
   d.position.set(3.62+u*Math.cos(a),.04+u*(1-u)*(1.6+i%3),-1.64+.71*u*Math.sin(a));
   d.scale.set(.041,.092,.041).multiplyScalar(1-u*.65);
  });
 }
 function dress({id,length}){
  const [side,back,fin]=[[0xef7255,0x466569,0x823e3c],[0xffa5ae,0x448673,0x595c5c],[0x459fd1,0x234570,0xffc452],[0xffbc29,0xe68316,0xf45522],[0x819b9f,0x405563,0x4b6779]][id];
  armor.visible=id===4;lip.x=id===4?-.75:-.58;
  salmon.children[0].material.color.setHex(side);
  salmon.children[1].material.color.setHex(back);
  salmon.children[3].material.color.setHex(back);
  tail.children[0].material.color.setHex(fin);
  salmon.scale.setScalar(.7+.0045*length);
  salmon.scale.y*=id===2?1.48:id===4?.8:1;
  salmon.scale.x*=id===4?1.2:1;
 }
 return {update,view,dress};
}
