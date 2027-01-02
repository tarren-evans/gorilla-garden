import * as T from 'three';
import {homeX,homeZ,insideHouse,furniture} from './homestead-layout.js';
import {getGardenMaterial} from './materials.js';

export function buildHouse(root,{box,bud,roof,windowAt,batch,building,shell,nearWalls,inside}){
 const cream=0xffedc7,red=0xbd4335,green=0x215749,oak=0x804329,gold=0xf7b438,wall=0xffd9a2;
 const glass=new T.MeshPhongMaterial({color:0xafeaff,transparent:true,opacity:.14,depthWrite:false,shininess:75});
 const doors=[],hidden=[],awards=[],decorations=[],flames=[];
 const panel=(parent,x,y,z,w,h,d,material)=>{
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);
  m.position.set(x,y,z);parent.add(m);return m;
 };
 const finish=c=>getGardenMaterial(c,'paint');
 // Construct actual window openings in four wall planes. Trim overlaps both faces.
 function facade(side,sign){
  const front=!side&&sign===1,near=sign===1;
  batch(near?nearWalls:shell);
  const length=side?3.19:4.64;
  function slab(u,y,out,w,h,d,c,mat='wood'){
   const a=sign*((side?4.55:3.18)+out);
   if(side)box(a,y,u-4.8,d,h,w,c,mat);
   else box(u,y,a-4.8,w,h,d,c,mat);
  }
  function siding(u,y,w,h){
   slab(u,y,0,w,h,.18,red);
   slab(u,y,-.098,w,h,.022,wall,'paint');
   const count=Math.floor(w/.42);
   for(let i=0;i<count;i++)slab(u+w*((i+.5)/count-.5),y,.1,.045,h,.03,0xd66046);
  }
  const start=side?0:1.05;
  if(!side){
   siding(0,3.73,2.1,.9);
   slab(0,3.29,0,2.32,.14,.32,cream);
   for(const s of [-1,1])slab(s*1.064,1.82,0,.12,2.82,.32,cream);
  }
  for(const s of [-1,1]){
   const center=side?1.49:2.86,r=.85;
   const outer=center+r,inner=center-r;
   siding(s*(start+inner)/2,2.14,inner-start,4.08);
   siding(s*(length+outer)/2,2.14,length-outer,4.08);
   siding(s*center,.78,2*r,1.36);
   siding(s*center,3.69,2*r,.98);
   const pane=panel(root,side?sign*4.55:s*center,2.33,side?s*center-4.8:sign*3.18-4.8,
    side?.022:r*2,1.74,side?r*2:.022,glass);
   if(near)hidden.push(pane);
   for(const i of [-1,0,1]){
    slab(s*center+i*r,2.33,0,i?.12:.052,1.84,.29,cream);
    slab(s*center,2.33+i*.87,0,1.82,i?.11:.054,.29,cream);
   }
   slab(s*center,1.425,0,2,.1,.51,cream);
   for(const i of [-1,1]){
    if(front)slab(s*center+i*1.1,2.33,.17,.34,1.87,.1,green);
    slab(s*center+i*.78,2.46,-.208,.26,1.75,.11,0x348d83,'paint');
    slab(s*center+i*.78,2.18,-.216,.28,.087,.14,gold);
   }
   slab(s*center,3.42,-.21,2.17,.086,.1,oak);
   slab(s*(length+start)/2,.57,-.12,length-start,.23,.1,oak);
   slab(s*length,2.15,0,.18,4.1,.28,cream);
  }
  if(side)return;
  // Front leaves swing in and rear leaves swing out toward the yard.
  const z=-4.8+sign*3.18;
  const leaves=[];
  for(const dir of [-1,1]){
   const leaf=new T.Group(),pivot=new T.Group();
   root.add(pivot);pivot.add(leaf);leaves.push(pivot);
   pivot.position.set(dir*1.02,0,z);
   {
    leaf.position.x=-dir*.51;
    for(const y of [.83,2.71]){
     panel(pivot,0,y,0,.086,.26,.21,finish(0x56372d));
     panel(leaf,dir*.335,y,0,.34,.093,.154,finish(0x694735));
    }
   }
   const board=(x,y,w,h,c)=>panel(leaf,x,y,0,w,h,.14,finish(c));
   board(0,1.19,1.02,1.46,green);
   board(0,3.035,1.02,.39,green);
   for(const i of [-1,1])board(i*.43,2.38,.16,.92,green);
   panel(leaf,0,2.38,0,.7,.92,.024,glass);
   board(0,2.36,.7,.06,cream);
   panel(leaf,0,1.18,0,1.03,.097,.154,finish(cream)).rotation.z=dir*.82;
   panel(leaf,-dir*.31,1.61,0,.09,.36,.27,finish(gold));
   if(front)hidden.push(pivot);
  }
  doors.push({z,leaves,front,open:0});
 }
 for(const s of [-1,1]){facade(false,s);facade(true,s);}
 batch(building);
 roof(0,-4.8,9.25,6.36,4.18,2.74,green,red);
 windowAt(0,5.25,-1.55,1.39,1.24);
 // Masonry stack runs from mantel to cap. The smoke drifts downwind.
 box(-1.91,4.74,-7.35,.84,5.43,.8,0x984731);
 for(let i=0;i<19;i++){
  const y=2.11+i*.283;
  box(-1.91,y,-7.35,.855,.024,.816,0xc98c6f);
  box(-1.91+(i%2?.16:-.16),y+.14,-7.35,.024,.28,.816,0xc98c6f);
 }
 box(-1.91,7.48,-7.35,1.01,.18,.98,0x633e34);
 box(-1.91,7.58,-7.35,.68,.04,.67,0x352b30);
 const smoke=new T.Group();root.add(smoke);smoke.name='Chimney smoke';
 const puff=new T.IcosahedronGeometry(1,1);
 for(let i=0;i<8;i++)smoke.add(new T.Mesh(puff,new T.MeshBasicMaterial({
  color:0xf3ece2,transparent:true,depthWrite:false,opacity:0
 })));

 box(0,4.1,-4.8,9.08,.11,6.34,0xf0c794);
 for(const z of [-2,-4.8,-7.6])box(0,3.94,z,9.08,.24,.23,oak);
 box(0,3.56,-.87,7.73,.21,1.91,green,'paint');
 box(0,3.4,.025,7.73,.19,.13,cream);
 for(const x of [-3.55,-1.46,1.46,3.55])box(x,1.96,-.25,.18,3,.18,cream);
 batch(shell);
 box(0,.28,-.89,7.32,.36,1.48,0xa96537);
 for(let i=0;i<3;i++){
  box(0,.16+i*.06,.49-i*.25,2.55,.12+i*.12,.25,0xe7b36c);
  box(0,.16+i*.06,-8.98+i*.4,2.55,.12+i*.12,.4,0xe7b36c);
 }
 for(const s of [-1,1]){
  box(2.57*s,1.21,-.23,2.11,.13,.14,cream);
  for(let i=0;i<6;i++)box(s*(1.72+i*.31),.83,-.23,.08,.78,.09,cream);
 }
 box(0,.26,-4.8,9.1,.31,6.4,oak);
 for(let i=0;i<21;i++)box((i-10)*.43,.435,-4.8,.424,.05,6.4,[0xeab16c,0xd9995d,0xe4a467][i%3]);
 batch(inside);
 // Pine bed with patchwork quilt and a pair of pillows.
 box(-3.49,.68,-6.25,1.72,.4,2.76,oak);
 box(-3.49,1.04,-7.56,1.78,1.24,.15,0xba7540);
 box(-3.49,.96,-6.25,1.69,.29,2.68,cream,'paint');
 for(const x of [-3.86,-3.12])bud(x,1.17,-7.08,.44,.19,.33,0xfff6de,'paint');
 for(let i=0;i<5;i++)for(let j=0;j<5;j++)
  box(-4.17+i*.34,1.105,-6.54+j*.382,.34,.137,.382,(i+j)%2?0x3d958e:0x76c6ad,'paint');
 box(-3.49,1.17,-6.67,1.72,.08,.19,cream,'paint');
 // Range, cupboards, brass knobs, kettle and chopping board.
 // Separate cabinets leave a real opening behind the hinged oven door.
 for(const side of [-1,1]){
  box(2.8+side*1.02,.98,-7.22,1,1.04,1.1,green);
  box(2.8+side*.49,.98,-7.22,.06,1.04,1.1,0x392e30,'paint');
 }
 box(2.8,.55,-7.22,.94,.18,1.1,0x392e30,'paint');
 box(2.8,1.43,-7.22,.94,.14,1.1,0x392e30,'paint');
 box(2.8,1,-7.71,.94,.74,.08,0x211c22,'paint');
 box(2.8,1.54,-7.22,3.16,.12,1.2,0xf6d39a);
 for(const x of [1.81,3.79]){
  box(x,1,-6.65,.88,.88,.09,0x418479);
  bud(x,1.29,-6.57,.066,.066,.06,gold,'paint');
 }
 const oven=new T.Group();oven.name='Kitchen oven';root.add(oven);
 const door=new T.Group();door.name='Oven door';oven.add(door);
 door.position.set(2.8,.64,-6.595);
 const enamel=finish(0x413438);
 for(const s of [-1,1]){
  panel(door,s*.43,.36,0,.09,.52,.082,enamel);
  panel(door,0,.36+s*.31,0,.95,.10,.082,enamel);
  bud(2.8+s*.34,1.43,-6.63,.052,.05,.043,gold,'paint');
 }
 const windowMaterial=new T.MeshPhongMaterial({color:0x4f3942,transparent:true,opacity:.38,depthWrite:false,shininess:55});
 panel(door,0,.36,0,.78,.52,.028,windowMaterial);
 const handle=panel(door,0,.66,.087,.77,.067,.097,finish(gold));
 handle.name='Oven handle';
 const rack=panel(oven,2.8,.926,-7.12,.86,.035,.73,finish(0x93877e));
 rack.name='Oven rack';
 const heater=new T.MeshBasicMaterial({color:0x271d24});
 panel(oven,2.8,1,-7.649,.90,.69,.022,heater);
 const cold=new T.Color(0x271d24),hot=new T.Color(0xff812b);
 function setOven(open=0,extension=0,heat=0){
  door.rotation.x=open*Math.PI*.5;
  rack.position.z=-7.12+.91*extension;
  heater.color.copy(cold).lerp(hot,heat);
  windowMaterial.emissive.copy(hot).multiplyScalar(heat*.26);
 }
 oven.visible=false;
 for(const x of [2.51,3.09])bud(x,1.61,-7.12,.27,.035,.29,0x393035,'paint');
 bud(2.5,1.81,-7.12,.25,.24,.23,red,'paint');
 bud(2.5,2.05,-7.12,.085,.068,.085,oak);
 box(3.77,1.632,-7.08,.74,.06,.55,oak);
 for(let i=0;i<3;i++)bud(3.56+i*.2,1.71,-7.1+.08*(i%2),.105,.094,.102,0xe8a349);
 // Hearth, firebox and stacked stone surround.
 box(-1.88,.56,-7.29,1.7,.21,1.16,0x746459,'paint');
 box(-1.91,3.03,-7.35,.83,1.96,.79,0x9b513c);
 box(-1.88,1.28,-7.68,1.48,1.34,.16,0x34262b,'paint');
 for(const s of [-1,1])for(let i=0;i<5;i++)
  box(-1.88+s*.651,.78+i*.256,-7.35,.29,.245,.68,i%2?0xae8466:0x966b52,'paint');
 box(-1.88,2,-7.35,1.69,.19,.91,oak);
 for(const s of [-1,1])box(-1.88,.76,-7.14+s*.144,.91,.18,.18,oak,'wood',s*.13);
 const fire=new T.Group();root.add(fire);
 for(let i=0;i<7;i++){
  const f=new T.Mesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial({color:[0xff9326,0xffd748,0xff6521][i%3]}));
  f.position.set(-2.25+i*.123,.94,-7.18+.095*(i%2));
  f.scale.set(.127,.32,.125);fire.add(f);flames.push(f);
 }
 const glow=new T.PointLight(0xff852c,2,4.8,1.4);glow.position.set(-1.88,1.31,-6.83);fire.add(glow);
 // Upholstered bench and display cabinet.
 box(-2.91,.71,-2.6,2.74,.45,1,0x256563,'paint');
 box(-2.91,1.13,-2.19,2.76,1.05,.3,0x387e78,'paint');
 for(const s of [-1,1]){
  box(-2.91+s*.61,.99,-2.69,1.16,.24,.81,0x68b3a2,'paint');
  bud(-2.91+s*.91,1.29,-2.55,.3,.32,.21,s>0?gold:cream,'paint');
 }
 box(3.09,.96,-2.31,2.15,1,.86,oak);
 for(const y of [.76,1.18]){
  box(3.09,y,-2.76,2.02,.37,.1,0xbf7343);
  for(const x of [2.5,3.68])bud(x,y,-2.85,.068,.068,.07,gold);
 }
 box(3.09,1.49,-2.31,2.25,.12,.96,0xe0a761);
 for(let i=0;i<3;i++){
  const group=new T.Group();root.add(group);awards.push(group);
  group.position.set(2.42+i*.67,1.55,-2.42);
  panel(group,0,.07,0,.46,.14,.36,finish(gold));
  const prize=new T.Mesh(i===0?new T.ConeGeometry(.15,.57,9):new T.IcosahedronGeometry(.23,1),finish([gold,0x61c9db,0xea8868][i]));
  prize.position.y=.4;group.add(prize);
  if(!i){prize.rotation.z=Math.PI;panel(group,0,.73,0,.13,.16,.1,finish(green));}
  if(i===1){prize.scale.set(1.23,.68,.49);panel(group,.26,.4,0,.14,.21,.09,finish(0x349bac));}
  if(i===2)for(const x of [-.16,0,.16])panel(group,x,.65-Math.abs(x)*.4,0,.115,.13,.12,finish(gold));
 }
 const rug=new T.Group(),pots=new T.Group(),stars=new T.Group(),vase=new T.Group();
 decorations.push(rug,pots,stars);root.add(rug,pots,stars,vase);
 for(let i=0;i<5;i++){
  const disk=new T.Mesh(new T.CylinderGeometry(1,1,.008,32),finish([0x9a4730,cream,0x307772,gold,0xc05837][i]));
  disk.position.set(0,.47+i*.008,-4.45);disk.scale.set(1.85-i*.18,1,1.22-i*.12);rug.add(disk);
 }
 function flowers(group,x,y,z){
  panel(group,x,y+.12,z,.4,.25,.28,finish(0xb85a3d));
  for(let i=-1;i<=1;i++){
   panel(group,x+i*.11,y+.31,z,.03,.2,.03,finish(green));
   const bloom=new T.Mesh(new T.IcosahedronGeometry(.093,0),finish(i?gold:0xe95b64));
   bloom.position.set(x+i*.13,y+.46-.05*Math.abs(i),z);group.add(bloom);
  }
 }
 flowers(pots,-4.28,1.48,-3.31);flowers(pots,4.28,1.48,-3.31);flowers(vase,1.75,1.6,-7.25);
 const star=new T.Shape();
 for(let j=0;j<10;j++){const r=j%2?.071:.16,a=j*Math.PI/5;star[j?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));}
 const starGeo=new T.ShapeGeometry(star),starMat=new T.MeshBasicMaterial({color:0xffdc58,side:T.DoubleSide});
 for(let i=-5;i<=5;i++){
  const m=new T.Mesh(starGeo,starMat);m.position.set(i*.74,3.5+.013*i*i,-7.6);stars.add(m);
 }
 let near=false,clock=0;
 function update(dt,p,dogs){
  near=Math.abs(p.x-homeX)<17&&Math.abs(p.z-homeZ+4.8)<17;
  oven.visible=near;
  fire.visible=near;
  clock+=dt;
  smoke.visible=Math.hypot(p.x-homeX,p.z-homeZ)<78;
  if(smoke.visible)smoke.children.forEach((m,i)=>{
   const t=(clock*.215+i/8)%1;
   m.position.set(-1.91+t*t*2.9+.14*Math.sin(clock*1.7+i),7.63+3.88*t,-7.35-.62*t);
   m.scale.setScalar(.15+.63*t);m.scale.y*=1.24;
   m.material.opacity=.29*(1-t)*Math.min(1,t*12);
  });
  if(!near)return;
  const friends=dogs.locations();
  for(const d of doors){
   const close=q=>Math.abs(q.x-homeX)<1.58&&Math.abs(q.z-homeZ-d.z)<(d.front?2.88:2.36);
   const want=close(p)||friends.some(close);
   d.open=T.MathUtils.clamp(d.open+(want?1:-1)*dt*4.6,0,1);
   const swing=T.MathUtils.smoothstep(d.open,0,1);
   for(const [i,hinge] of d.leaves.entries()){
    const dir=i?1:-1;
    hinge.rotation.y=-dir*Math.PI*.5*swing;
   }
  }
  flames.forEach((f,i)=>{
   f.scale.y=.23+.11*Math.sin(clock*8+i*7)+.08*Math.sin(clock*13+i)+.14*Math.sin(i*Math.PI/6);
   f.rotation.z=.22*Math.sin(clock*5+i);f.position.y=.82+f.scale.y*.63;
  });
  glow.intensity=2.6+.31*Math.sin(clock*8)+.22*Math.sin(clock*13);
 }
 function dress(notes,earned){
  decorations.forEach((g,i)=>g.visible=notes.decor[i]);
  vase.visible=notes.bouquets>0;
  awards[0].visible=earned;awards[1].visible=notes.fish.slice(0,4).every(f=>f.count);awards[2].visible=notes.hearts.every(h=>h===5);
 }
 function station(p){
  if(!insideHouse(p.x,p.z))return;
  let best=1.28,result;
  for(const [id,x,z,w,d] of furniture){
   const gap=Math.hypot(Math.max(0,Math.abs(p.x-homeX-x)-w/2),Math.max(0,Math.abs(p.z-homeZ-z)-d/2));
   if(gap<best){result=id;best=gap;}
  }
  return result;
 }
 function cutaway(p,overhead){
  const cut=overhead&&Math.abs(p.x-homeX)<5.3&&p.z<homeZ-.35&&p.z>homeZ-11;
  if(cut)smoke.visible=false;
  for(const mesh of hidden)mesh.visible=!cut;
  return cut;
 }
 return {doors,station,update,dress,cutaway,setOven,get near(){return near;},inside:p=>insideHouse(p.x,p.z)};
}
