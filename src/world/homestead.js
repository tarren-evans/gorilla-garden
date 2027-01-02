import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {getGardenMaterial} from './materials.js';
import {lane,homeX,homeZ,bridgeX,rise,hill,kennelSites,yardTrees} from './homestead-layout.js';
import {sign} from './pasture-props.js';
import {contactShade} from './contact-shade.js';

// Bake the static architecture into one draw per finish. Positions are local
// to the front yard, with the front door looking south down the bridge.
export function createHomestead(parent){
 const root=new THREE.Group();
 root.name='North bank farmhouse';
 root.position.set(homeX,hill,homeZ);parent.add(root);
 const scenery=new Map(),building=new Map();
 let batches=scenery;
 const ivory=0xffe6b7,cedar=0xa96537,oak=0x71432c,red=0xb83f36,green=0x24554c;
 const pane=0xffcf66;
 const cube=new THREE.BoxGeometry(1,1,1).toNonIndexed();
 const ball=new THREE.IcosahedronGeometry(1,0);
 let ox=0,oy=0,oz=0;
 function piece(shape,x,y,z,w,h,d,color,surface,angle=0,yaw=0){
  const geo=shape.clone();
  geo.scale(w,h,d);
  const uv=geo.attributes.uv,p=geo.attributes.position,n=geo.attributes.normal;
  const colors=[],tint=new THREE.Color(color);
  for(let i=0;i<p.count;i++){
   tint.toArray(colors,colors.length);
   if(shape===cube){
    const a=p.getX(i),b=p.getY(i),c=p.getZ(i);
    const across=Math.abs(n.getY(i))>.5?c:b;
    if(surface==='grass'||surface==='path')uv.setXY(i,a/(surface==='grass'?24:2.7),c/(surface==='grass'?24:2.7));
    else if(h>=w&&h>=d)uv.setXY(i,(n.getX(i)?c:a)+.5,b/2);
    else uv.setXY(i,(d>w&&n.getY(i)?a:across)+.5,(w>=d?a:c)/2.6);
   }
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.rotateZ(angle);geo.rotateY(yaw);geo.translate(x+ox,y+oy,z+oz);
  if(!batches.has(surface))batches.set(surface,[]);
  batches.get(surface).push(geo);
 }
 function box(x,y,z,w,h,d,tint,surface='wood',angle=0){piece(cube,x,y,z,w,h,d,tint,surface,angle);}
 function bud(x,y,z,w,h,d,tint,surface='canopy'){piece(ball,x,y,z,w,h,d,tint,surface);}
 function roof(x,z,width,depth,height,rise,tint,wall){
  const r=width/2,slant=Math.atan2(rise,r);
  const shape=new THREE.Shape();
  shape.moveTo(-r,height-.08);shape.lineTo(r,height-.08);
  shape.lineTo(0,height+rise);shape.closePath();
  const gable=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  piece(gable,x,0,z-depth/2,1,1,1,wall,'wood');
  for(const s of [-1,1]){
   box(x+s*r/2,height+rise/2,z,Math.hypot(r,rise)+.38,.16,depth+.48,tint,'paint',-s*slant);
   for(const e of [-1,1])box(x+s*r/2,height+rise/2-.045,z+e*(depth/2+.245),Math.hypot(r,rise)+.39,.21,.09,ivory,'wood',-s*slant);
  }
  box(x,height+rise+.055,z,.23,.15,depth+.6,tint,'paint');
 }
 function windowAt(x,y,z,w,h){
  box(x,y,z,w,.98*h,.1,pane,'enamel');
  for(const i of [-1,0,1]){
   box(x+i*w/2,y,z+.072,.074,h+.11,.1,ivory);
   box(x,y+i*h/2,z+.072,w+.12,.074,.1,ivory);
  }
  box(x,y-h/2-.09,z+.08,w+.27,.13,.26,ivory);
 }
 // Yard, pickets and a clear strip down to the threshold.
 box(0,.088,-8,22.6,.024,34.52,0x92cc58,'grass');
 contactShade(root,13,6,.115).position.set(0,.115,-1.7);
 for(const s of [-1,1]){
  for(let i=0;i<=17;i++)box(s*11,.69,-25+i*2,.2,1.2,.2,cedar);
  for(let i=0;i<4;i++)box(s*(2+i*2.25),.69,9,.2,1.2,.2,cedar);
  for(const y of [.53,1.02]){
   box(s*11,y,-8,.14,.15,34,ivory);
   box(s*6.5,y,9,9,.15,.14,ivory);
  }
 }
 for(let i=-5;i<=5;i++)box(i*2,.69,-25,.2,1.2,.2,cedar);
 for(const y of [.53,1.02])box(0,y,-25,22,.15,.14,ivory);
 // One ribbon with a darker rim, from the last plank to the porch.
 const positions=[],colors=[],uv=[],indices=[];
 const samples=lane.slice();
 for(let i=1;i<=42;i++)samples.push({x:homeX,z:-40-i*8.4/42,dx:1,dz:0});
 const tint=new THREE.Color(0xe8cf97);
 samples.forEach(({x,z,dx,dz},i)=>{
  const w=i<=320?1.52+.26*Math.max(0,1-i/15)-.39*Math.max(0,(i-305)/15):1.13;
  for(const side of [-1,1]){
   const width=w+.062*Math.sin(i*.47+side)+.035*Math.cos(i*.93-side);
   for(const edge of (side<0?[1,0]:[0,1])){
    const u=x+side*dx*(width-.16*(1-edge)),v=z+side*dz*(width-.16*(1-edge));
    positions.push(u-homeX,.125+rise(u)-hill,v-homeZ);
    uv.push(u/2.65,v/2.65);
    colors.push(tint.r*(1-.3*edge),tint.g*(1-.36*edge),tint.b*(1-.48*edge));
   }
  }
  if(i)for(let j=0;j<3;j++){
   const a=(i-1)*4+j;
   indices.push(a,a+1,a+4,a+1,a+5,a+4);
  }
 });
 const ribbon=new THREE.BufferGeometry();
 for(const [name,data,n] of [['position',positions,3],['color',colors,3],['uv',uv,2]])ribbon.setAttribute(name,new THREE.Float32BufferAttribute(data,n));
 ribbon.setIndex(indices);ribbon.computeVertexNormals();
 batches.set('path',[ribbon.toNonIndexed()]);
 for(const side of [-1,1]){
  let last;
  for(let i=0;i<=320;i+=10){
   const p=lane[i],width=i===0?1.8:2;
   const x=p.x+side*p.dx*width,z=p.z+side*p.dz*width,y=rise(x);
   if(i>0&&i<320){
    box(x-homeX,y-hill+.65,z-homeZ,.19,1.22,.19,cedar);
    box(x-homeX,y-hill+1.27,z-homeZ,.24,.08,.24,0xe5ae67,'endgrain');
   }
   if(last){
    const dx=x-last.x,dz=z-last.z,dy=y-last.y;
    for(const h of [.54,1.04])piece(cube,(x+last.x)/2-homeX,(y+last.y)/2-hill+h,(z+last.z)/2-homeZ,
      Math.hypot(dx,dy,dz)+.04,.14,.13,ivory,'wood',Math.atan2(dy,Math.hypot(dx,dz)),Math.atan2(-dz,dx));
   }
   last={x,y,z};
  }
 }
 ox=bridgeX-homeX;oy=-hill;oz=-31-homeZ;
 // Planked deck and rails span the entire river channel.
 for(let i=0;i<25;i++)box(0,.013,9.2+i*.4,3.78,.206,.394,i%3===0?0xdba061:0xc68b52);
 for(const s of [-1,1]){
  for(let i=0;i<=5;i++){
   const z=9+2*i;
   box(s*1.8,-.12,z,.22,2.72,.22,oak);
   box(s*1.8,1.27,z,.31,.13,.31,0xe3b06a,'endgrain');
   if(i===0){
    box(s*1.8,1.54,z,.23,.43,.23,pane,'enamel');
    box(s*1.8,1.79,z,.36,.1,.36,green,'paint');
   }
  }
  for(const y of [.57,1.07])box(s*1.8,y,14,.15,.14,10,cedar);
 }
 const guide=new THREE.Group();root.add(guide);guide.position.set(ox,oy,oz);
 // Bridge gateway shares the last pair of rail posts and the farmhouse finishes.
 const archZ=19;
 for(const side of [-1,1]){
  const x=1.8*side;
  box(x,1.86,archZ,.35,3.56,.38,oak);
  for(const y of [.32,1.06,2.88,3.48])box(x,y,archZ,.45,.15,.48,0xe4ac55);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
   const x=side*1.65*(Math.sin(a)+Math.sin(b))/2;
   const y=2.44+.725*(Math.cos(a)+Math.cos(b))/2;
   const dx=1.65*(Math.sin(b)-Math.sin(a)),dy=.725*(Math.cos(b)-Math.cos(a));
   box(x,y,archZ,Math.hypot(dx,dy)+.046,.18,.32,cedar,'wood',side*Math.atan2(dy,dx));
  }
  box(side*2.11,2.95,archZ,.075,.64,.08,oak);
  box(side*2.11,2.55,archZ,.32,.45,.32,pane,'enamel');
  for(const y of [2.29,2.81])box(side*2.11,y,archZ,.41,.085,.41,green,'paint');
  for(let j=0;j<6;j++){
   const u=x+side*(.16+.08*Math.cos(j*3)),v=.62+j*.43;
   bud(u,v,archZ-.19,.22,.27,.18,j%2?0x528a34:0x76ad3f);
   if(j%2===0)bud(u,v+.09,archZ-.36,.108,.12,.11,j===2?0xff8152:0xffda55,'petal');
  }
 }
 box(0,3.39,archZ,4.74,.32,.46,cedar);
 roof(0,archZ,4.76,.62,3.65,.82,green,oak);
 sign(guide,'GORILLA GARDEN',0,3.61,archZ-.38,3.77,.73,-1);
 sign(guide,'HILLTOP FARMHOUSE',0,3.61,archZ+.38,3.77,.73);
 const carrot=new THREE.ConeGeometry(1,1,8).toNonIndexed();
 for(const face of [-1,1]){
  const z=archZ+face*.6;
  piece(carrot,0,4.135,z,.135,.33,.13,0xffac24,'paint',Math.PI);
  for(const s of [-1,0,1])bud(.092*s,4.31,z,.07,.117,.07,0x90c846);
 }
 carrot.dispose();
 ox=oy=oz=0;
 batches=building;
 // Painted clapboard farmhouse with a central loft, chimney and sheltered porch.
 box(0,2.14,-4.8,9.25,4.08,6.36,red);
 for(let i=-10;i<=10;i++)box(i*.44,2.14,-1.594,.056,4.05,.072,0xd35843);
 for(const s of [-1,1]){
  box(4.55*s,2.13,-1.56,.19,4.09,.19,ivory);
  windowAt(s*2.63,2.17,-1.48,1.38,1.48);
  for(const side of [-1,1])box(s*2.63+side*.94,2.17,-1.41,.36,1.59,.1,green);
  for(const z of [-6.1,-3.4]){
   box(s*4.64,2.24,z,.1,1.68,1.49,ivory);
   for(const i of [-1,1])box(s*4.71,2.24,z+i*.34,.08,1.43,.58,pane,'enamel');
  }
 }
 roof(0,-4.8,9.25,6.36,4.18,2.74,green,red);
 windowAt(0,5.25,-1.55,1.39,1.24);
 box(3.07,5.71,-5.32,.77,3.25,.72,0x984731);
 box(3.07,7.32,-5.32,.91,.19,.89,oak);
 box(0,1.76,-1.45,1.82,2.86,.16,ivory);
 box(0,1.71,-1.33,1.55,2.7,.1,green);
 windowAt(0,2.22,-1.23,.87,.82);
 bud(.57,1.52,-1.18,.088,.088,.088,0xffc024,'enamel');
 box(0,.28,-.89,7.32,.36,1.48,cedar);
 for(let i=0;i<2;i++)box(0,.16+i*.085,.43-i*.36,2.52,.13+i*.17,.36,0xe7b36c);
 for(const x of [-3.55,-1.46,1.46,3.55])box(x,1.96,-.25,.18,3,.18,ivory);
 box(0,3.43,-.87,7.73,.21,1.91,green,'paint');
 box(0,3.27,.025,7.73,.19,.13,ivory);
 for(const s of [-1,1]){
  box(2.57*s,1.21,-.23,2.11,.13,.14,ivory);
  for(let i=0;i<6;i++)box(s*(1.72+i*.31),.83,-.23,.08,.78,.09,ivory);
 }
 batches=scenery;
 // Shared shelters on both sides of the yard.
 for(const [x,z] of kennelSites){
  const paint=x<0?0x39899a:0xc65c36;
  box(x,.86,z,2.35,1.52,2.17,paint);
  roof(x,z,2.35,2.17,1.62,.79,green,paint);
  for(const [w,c,offset] of [[.64,ivory,1.1],[.54,0x42281f,1.15]]){
   box(x,.49,z+offset,2*w,.8,.05,c);
   const arch=new THREE.CircleGeometry(w,16,0,Math.PI).toNonIndexed();
   piece(arch,x,.89,z+offset+.026,1,1,1,c,'paint');
  }
  box(x,1.83,z+1.13,.55,.12,.08,ivory);
  for(const s of [-1,1])for(const k of [-1,1])bud(x+.26*s,1.83+k*.065,z+1.14,.11,.11,.09,ivory,'paint');
  contactShade(root,4,3,.12).position.set(x,.12,z+.31);
 }
 // Stoneware bowls beside the left kennel, beyond Oakland's paws.
 const profile=[[.01,0],[.4,0],[.345,.202],[.32,.228],[.29,.214],[.26,.065],[.01,.065]];
 const dish=new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),24).toNonIndexed();
 for(const water of [false,true]){
  const x=water?-8.87:-8.99,z=water?3.55:2.53;
  piece(dish,x,.1,z,1,1,1,water?0x29758c:0xb84432,'enamel');
  const rim=new THREE.TorusGeometry(.319,.021,6,24).rotateX(Math.PI/2).toNonIndexed();
  piece(rim,x,.318,z,1,1,1,ivory,'enamel');
  const fill=new THREE.CircleGeometry(.293,24).rotateX(-Math.PI/2).toNonIndexed();
  if(water){
   const pool=new THREE.Mesh(fill,getGardenMaterial(0x86eaff,'water'));
   pool.name='Water dish';pool.position.set(x,.288,z);root.add(pool);
  }else{
   piece(fill,x,.255,z,1,1,1,0x71361e,'paint');
   for(let j=0;j<24;j++){
    const r=Math.sqrt(j)*.053;
    bud(x+r*Math.cos(j*2.4),.307-.162*r,z+r*Math.sin(j*2.4),.066,.05,.064,[0xb9763e,0x854525,0xd48c4b][j%3],'paint');
   }
  }
  contactShade(root,1.1,1.08,.11).position.set(x,.116,z);
 }
 for(const [x,z] of yardTrees){
  const trunk=new THREE.CylinderGeometry(.18,.33,3,8).toNonIndexed();
  piece(trunk,x,1.54,z,1,1,1,oak,'bark');
  for(let i=0;i<5;i++){
   const a=i*2.4,r=i===4?0:.78;
   bud(x+r*Math.sin(a),2.64+i*.41,z+r*Math.cos(a),1.61,1.32,1.47,[0x41854b,0x5f9634,0x84b944,0x589841,0x98c954][i]);
  }
  contactShade(root,4.4,3.8,.118).position.set(x,.118,z);
 }
 for(const s of [-1,1])for(let i=0;i<16;i++){
  const x=s*(1.87+.33*Math.sin(2.1*i)),z=1.1+i*.45;
  bud(x,.27,z,.39,.26,.39,0x579638);
  for(let j=0;j<3;j++)bud(x+.16*Math.cos(j*2),.52+.08*Math.cos(i+j),z+.16*Math.sin(j*2),.11,.12,.11,[0xffcd36,0xff936c,0xfff4cd][i%3],'petal');
 }
 const walls=[];
 for(const batch of [scenery,building])for(const [surface,parts] of batch){
  const geometry=mergeGeometries(parts);
  const material=getGardenMaterial(0xffffff,surface).clone();
  material.vertexColors=true;
  if(batch===building)walls.push(material);
  const mesh=new THREE.Mesh(geometry,material);mesh.name='Homestead '+surface;
  mesh.userData.walkway=surface==='path';
  root.add(mesh);
  for(const part of parts)part.dispose();
 }
 // Let overhead players see the lawn behind the roof.
 root.userData.cutaway=(p,overhead)=>{
  const opacity=overhead?1-.84*THREE.MathUtils.smoothstep(homeZ-p.z,7,10):1;
  for(const m of walls){
   m.opacity=opacity;
   if(m.transparent!==(opacity<1)){m.transparent=opacity<1;m.needsUpdate=true;}
  }
 };
 return root;
}
