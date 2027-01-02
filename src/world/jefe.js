import {elevation} from './homestead-layout.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {findFarmAt,getFarmTile} from './registry.js';
import {contactShade} from './contact-shade.js';
import {getGardenMaterial} from './materials.js';
import {createRoute} from './quest-trail.js';

// The poncho is a set of joined woven bands with a longer point front and back.
function makeMerchant(parent){
 const actor=new T.Group(),body=new T.Group();
 actor.name='Jefe';parent.add(actor);actor.add(body);
 const parts=[],ink=0x35231f,cream=0xffefbd,teal=0x147575,gold=0xffbc37;
 function color(g,tint){
  const values=[],c=new T.Color(tint);
  for(let i=0;i<g.attributes.position.count;i++)c.toArray(values,values.length);
  g.setAttribute('color',new T.Float32BufferAttribute(values,3));parts.push(g);
 }
 function block(x,y,z,w,h,d,tint,tilt=0){
  color(new RoundedBoxGeometry(w,h,d,1,.075).rotateZ(tilt).translate(x,y,z),tint);
 }
 function round(y,r1,r2,h,tint){
  color(new T.CylinderGeometry(r1,r2,h,16).toNonIndexed().translate(0,y,0),tint);
 }
 block(0,1.73,0,.68,.68,.59,0xc7804d);
 block(0,1.78,-.14,.716,.61,.43,ink);
 block(0,1.41,.04,.53,.27,.52,ink);
 for(const s of [-1,1]){
  block(s*.155,1.77,.303,.072,.105,.045,ink);
  block(s*.16,1.792,.328,.027,.027,.012,0xffffff);
  block(s*.155,1.878,.301,.137,.033,.024,ink,-s*.13);
  block(s*.106,1.578,.327,.24,.087,.085,ink,-s*.22);
  block(s*.37,1.701,0,.095,.147,.12,0xbf7341);
  block(s*.51,.86,.09,.167,.24,.195,0xbc7041);
 }
 block(0,1.652,.323,.126,.093,.095,0xdc8b51);
 block(0,1.489,.302,.123,.038,.032,cream);
 round(2.04,.62,.67,.096,0xf1b452);
 round(2.006,.666,.65,.035,0x914b29);
 round(2.196,.337,.422,.282,0xffcd6a);
 round(2.134,.409,.428,.085,teal);
 round(2.18,.394,.407,.026,0xc44728);
 const ring=(i,t)=>{
  const a=i*Math.PI/8;
  return [Math.sin(a)*(.29+.401*t),1.465-t*(.535+.305*Math.abs(Math.cos(a))),Math.cos(a)*(.25+.183*t)];
 };
 let start=0;
 for(const [end,tint] of [[.13,teal],[.19,gold],[.45,0xbf3e24],[.51,cream],[.68,teal],[.76,gold],[.93,0xc64827],[1,cream]]){
  const xyz=[];
  for(let i=0;i<16;i++){
   const a=ring(i,start),b=ring(i,end),c=ring(i+1,end),d=ring(i+1,start);
   xyz.push(...a,...b,...c,...a,...c,...d);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(xyz.flatMap((v,i)=>i%3===0?[v,xyz[i+1]]:[]),2));
  g.computeVertexNormals();color(g,tint);start=end;
 }
 // Leather sample pack with rolled canvas, brass buckle and side pouch.
 block(0,1.08,-.412,.66,.64,.285,0x773a22);
 block(0,1.2,-.568,.69,.26,.08,0xa8582e);
 block(0,1.11,-.621,.12,.15,.045,gold);
 block(0,1.451,-.465,.83,.17,.18,cream);
 for(const s of [-1,1])block(s*.24,1.451,-.465,.07,.183,.19,ink);
 block(-.55,.84,.19,.29,.33,.23,0x804021);
 block(-.55,.9,.316,.3,.13,.046,0xb96131);
 block(-.55,.861,.35,.06,.06,.03,gold);
 const fabric=getGardenMaterial(0xffffff,'cotton').clone();
 fabric.vertexColors=true;fabric.side=T.DoubleSide;
 body.add(new T.Mesh(mergeGeometries(parts),fabric));
 for(const g of parts)g.dispose();
 const legs=[-1,1].map(s=>{
  const hip=new T.Group();hip.position.set(.163*s,.71,0);actor.add(hip);
  for(const [y,z,w,h,d,tint] of [[-.26,0,.24,.64,.235,0x34495b],[-.59,.053,.265,.217,.367,0x5a3022]]){
   const part=new T.Mesh(new RoundedBoxGeometry(w,h,d,1,.05),getGardenMaterial(tint,z?'leather':'denim'));
   hip.add(part);part.position.set(0,y,z);
  }
  return hip;
 });
 contactShade(actor,1.7,1.22);
 return {actor,body,legs};
}

export function createJefe(parent,player,nav){
 const {actor,body,legs}=makeMerchant(parent);
 const route=createRoute(nav),p=actor.position;
 function ground(){p.y=.1+elevation(p.x,p.z);}
 p.set(7,.1,-7);
 actor.rotation.y=Math.PI;
 let arrived=false,goal=null,stops=[],index=0,destination=1,wait=5,stride=0;
 const loop=[[7,6],[-7,6],[-7,-7],[7,-7]];
 const distance=q=>Math.hypot(p.x-q.x,p.z-q.z);
 let transformed=false;
 function nearby(){
  if(transformed)return false;
  if(distance(player.position)>2.65)return false;
  for(let i=1;i<6;i++){
   const t=i/6;
   if(nav.isBlocked(p.x+(player.position.x-p.x)*t,p.z+(player.position.z-p.z)*t))return false;
  }
  return true;
 }
 function update(delta){
  const dt=Math.min(.1,delta);
  if(transformed||!(dt>0))return;
  actor.visible=distance(player.position)<52;
  const visit=findFarmAt(player.position.x,player.position.z)?.id;
  if(visit)arrived=true;
  if(!arrived)return;
  if(visit && visit!==destination){
   goal=null;
   destination=visit;stops=[];wait=0;
  }
  const chatting=nearby();
  let dx=0,dz=0;
  if(chatting){
   dx=player.position.x-p.x;dz=player.position.z-p.z;
   wait=1.2;
  }else if((wait-=dt)<=0){
   if(!stops.length){
    if(!goal){
     const tile=getFarmTile(destination);
     const [x,z]=loop[index++%loop.length];
     goal={x:tile.x+x,z:tile.z+z,range:2.5};
    }
    const path=route(p,goal,1100,300);
    if(!path)return;
    goal=null;stops=path;
    if(!stops.length)wait=1.5;
   }
   if(stops.length){
    const q=stops[0],t=Math.min(1,dt*1.55/Math.max(.001,distance(q)));
    const next=nav.move(p.x,p.z,(q.x-p.x)*t,(q.z-p.z)*t);
    dx=next.x-p.x;dz=next.z-p.z;
    p.x=next.x;p.z=next.z;ground();
    if(distance(q)<.01)stops.shift();
    else if(Math.hypot(dx,dz)<.0001)stops=[];
    if(!stops.length)wait=3;
   }
  }
  const moved=chatting?0:Math.hypot(dx,dz);
  stride+=moved*4.65;
  const swing=moved>.001 ? .34*Math.sin(stride):0;
  legs[0].rotation.x=swing;legs[1].rotation.x=-swing;
  body.position.y=.075*Math.abs(swing);
  if(dx||dz){
   const angle=Math.atan2(dx,dz)-actor.rotation.y;
   actor.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-8*dt));
  }
 }
 return {update,nearby,actor,route,get transformed(){return transformed;},
  setNight(value){
   if(!value)ground();
   transformed=value;stops=[];goal=null;wait=2;
   actor.visible=!value&&distance(player.position)<52;
   actor.scale.setScalar(1);body.position.y=0;
   for(const hip of legs)hip.rotation.x=0;
  }
 };
}
