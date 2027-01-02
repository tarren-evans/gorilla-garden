import * as THREE from 'three';

// The front face is a polygon with an actual cutout. The recessed floor
// and bevel share the stone palette, including the three leaves.
const outline=[[-.89,.02],[.81,.02],[.97,.55],[.81,1.42],[.48,1.96],[-.51,1.92],[-.94,1.19]];
const carrot=[[0,.26],[-.303,1.08],[-.254,1.16],[-.103,1.2],[-.365,1.45],[-.31,1.57],[-.16,1.51],[-.053,1.32],[-.086,1.68],[.02,1.76],[.107,1.65],[.06,1.32],[.235,1.55],[.36,1.51],[.345,1.39],[.116,1.19],[.27,1.15],[.32,1.07],[.055,.29]];
function polygon(points,Type=THREE.Shape){
 const p=new Type(points.map(([x,y])=>new THREE.Vector2(x,y)));p.closePath();return p;
}
function mesh(parent,name,geometry,material,z=0){
 const m=new THREE.Mesh(geometry,material);m.name=name;m.position.z=z;parent.add(m);return m;
}
function wall(a,b,z1,z2){
 const v=[];
 for(let i=0;i<a.length;i++){
  const j=(i+1)%a.length;
  v.push(...a[i],z1,...a[j],z1,...b[i],z2,...b[i],z2,...a[j],z1,...b[j],z2);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();return g;
}
const rock=color=>new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide,flatShading:true});
function handMaterial(){
 const n=256,pixels=new Uint8Array(n*n*4);
 const fingers=[[-.38,.98,.102,.24,.72],[-.23,1.31,.078,.294,.21],[-.06,1.4,.082,.323,.045],[.116,1.37,.079,.307,-.09],[.282,1.28,.07,.244,-.23]];
 const marks=[[0,.84,.331,.323,0],[-.03,.64,.217,.15,0],...fingers].map(([x,y,w,h,r])=>({x,y,w,h,c:Math.cos(r),s:Math.sin(r)}));
 for(let i=0;i<n*n;i++){
  const x=(i%n+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n;
  const noise=((i*173+Math.floor(i/n)*97)%257)/257;
  const inside=marks.some(m=>{
   const dx=x-m.x,dy=y-m.y;
   return ((dx*m.c+dy*m.s)/m.w)**2+((dy*m.c-dx*m.s)/m.h)**2<.94+.12*noise;
  });
  const base=inside&&noise>.025?[90,53,34]:[153,155,146];
  pixels.set([...base.map(c=>c+Math.floor(noise*12)-6),255],i*4);
 }
 const map=new THREE.DataTexture(pixels,n,n);map.colorSpace=THREE.SRGBColorSpace;
 map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 return new THREE.MeshLambertMaterial({map});
}
export function clueStone(parent,engraved){
 const g=new THREE.Group();parent.add(g);g.rotation.y=engraved?-1.04:-2.93;
 const face=polygon(outline),back=outline.map(([x,y])=>[x*.83,y*.88]);
 const middle=outline.map(([x,y])=>[x*1.08,y*1.046]);
 mesh(g,'boulder-front-rim',wall(outline,middle,.48,.08),rock(0x8c9089));
 mesh(g,'boulder-back-rim',wall(middle,back,.08,-.54),rock(0x80857f));
 mesh(g,'boulder-back',new THREE.ShapeGeometry(polygon(back)),rock(0x858b84),-.54);
 if(engraved){
  face.holes.push(polygon(carrot,THREE.Path));
  const inset=carrot.map(([x,y])=>[x*.91,1+(y-1)*.928]);
  mesh(g,'carrot-bevel',wall(carrot,inset,.48,.402),rock(0x666b64));
  mesh(g,'carrot-recess',new THREE.ShapeGeometry(polygon(inset)),rock(0x737771),.402);
  mesh(g,'stone-face',new THREE.ShapeGeometry(face),rock(0xa6a9a2),.48);
 }else{
  const geometry=new THREE.ShapeGeometry(face),uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)+1)/2,uv.getY(i)/2);
  mesh(g,'mud-print-face',geometry,handMaterial(),.48);
 }
 return 2.38;
}
export function muddyTrail(parent){
 const sole=new THREE.Shape();
 sole.moveTo(-.12,.35);sole.bezierCurveTo(-.27,.29,-.09,.09,-.22,-.08);
 sole.bezierCurveTo(-.38,-.46,.27,-.44,.235,-.185);
 sole.bezierCurveTo(.16,.01,.23,.5,-.12,.35);
 const parts=[sole];
 for(let i=0;i<5;i++){
  const toe=new THREE.Shape(),r=i===0?.084:.061;
  toe.absellipse(-.245+i*.133,-.452+.022*(i-2)**2,r,r*1.2,0,2*Math.PI);parts.push(toe);
 }
 const geometry=new THREE.ShapeGeometry(parts),mat=new THREE.MeshLambertMaterial({color:0x593324,side:THREE.DoubleSide});
 for(let i=0;i<10;i++){
  const t=i-3,s=i%2?1:-1;
  const foot=mesh(parent,'mud-step-'+i,geometry,mat);
  foot.position.set(.37*t+.26*s+.16*Math.sin(t),.002,-.92*t+.09*s);
  foot.rotation.order='YXZ';foot.rotation.set(-Math.PI/2,Math.PI-.38+s*.12,0);
  foot.scale.x=s;
 }
 return .57;
}
