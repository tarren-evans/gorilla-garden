import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {getGardenMaterial} from './materials.js';

// The eighteen original animation anchors stay at the same coordinates.
// Clothing details ride their parent limb in both camera modes.
export function dressGardener(avatar){
 const denim=0x246bc6,trim=0x478feb,shirt=0xffc947,skin=0xf4bd91,hair=0x633721;
 function part(parent,name,color,map,x,y,z,w,h,d,r=.018){
  const mesh=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,1,r),getGardenMaterial(color,map));
  mesh.name=name;mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 const body=part(avatar,'Sunflower shirt',shirt,'cotton',0,1.04,0,.78,.76,.48,.085);
 const bib=part(avatar,'Overall bib',denim,'denim',0,.95,.26,.57,.47,.08);
 part(body,'Waistband',denim,'denim',0,-.31,0,.8,.18,.51,.04);
 part(bib,'Front pocket',trim,'denim',0,-.048,.047,.31,.2,.032);
 part(bib,'Pocket welt',0x87c9fc,'cotton',0,.04,.067,.32,.027,.017);
 const head=part(avatar,'Face',skin,null,0,1.75,0,.68,.65,.63,.12);
 part(head,'Hair',hair,'coat',0,.045,-.19,.71,.52,.31,.105);
 const brim=part(avatar,'Sun hat',0xffb92e,'straw',0,2.12,0,1.02,.12,.94,.055);
 part(avatar,'Hat crown',0xffd153,'straw',0,2.3,0,.69,.3,.65,.075);
 part(brim,'Green ribbon',0x5ca72b,'cotton',0,.115,0,.707,.104,.67,.032);
 for(const s of [-1,1]){
  const leg=part(avatar,'Jeans',denim,'denim',s*.2,.43,0,.34,.48,.38,.049);
  part(leg,'Rolled hem',trim,'denim',0,-.187,0,.355,.09,.405);
  const boot=part(avatar,'Boot',0x925536,'leather',s*.2,.1,.05,.36,.2,.48,.054);
  part(boot,'Sole',0x4f342d,'leather',0,-.071,0,.372,.063,.49);
  const strap=part(avatar,'Strap',denim,'denim',s*.23,1.13,.26,.115,.55,.08);
  part(strap,'Brass button',0xffbd29,'enamel',0,.001,.053,.086,.083,.037);
  part(body,'Back strap',denim,'denim',s*.136,.04,-.244,.119,.65,.04).rotation.z=-s*.31;
  // Cover the shoulder pivot even when the sleeve swings above the head.
  part(body,'Shoulder cap',shirt,'cotton',s*.465,.267,0,.343,.268,.303,.122);
  const sleeve=part(avatar,'Sleeve',shirt,'cotton',s*.53,1.07,0,.25,.54,.3,.054);
  part(sleeve,'Folded cuff',0xffdf76,'cotton',0,-.214,0,.273,.115,.322,.024);
  part(sleeve,'Cuff seam',0xd8952e,'cotton',0,-.173,0,.277,.016,.325,.007);
  const hand=part(avatar,'Hand',skin,null,s*.53,.68,0,.25,.24,.3,.056);
  part(hand,'Thumb',skin,null,-s*.113,0,.061,.104,.14,.123,.039);
  const eye=part(avatar,'Eye',0x352332,null,s*.14,1.8,.32,.085,.118,.03);
  part(eye,'Catchlight',0xfffcec,null,-.014,.023,.018,.031,.033,.012);
  part(head,'Ear',skin,null,s*.336,-.02,0,.09,.16,.14,.04);
  part(head,'Freckles',0xef9274,null,s*.206,-.045,.313,.09,.044,.017);
  part(head,'Fringe',hair,'coat',s*.157,.24,.273,.26,.119,.104,.03).rotation.z=s*.12;
 }
 const braids=new THREE.Group();
 braids.name='Flower braids';braids.visible=false;head.add(braids);
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
   const w=.18-.013*i;
   part(braids,'Braid',0x703723,'coat',side*(.33+.021*(i%2)),.18-i*.136,.11+i*.044,w,.21,w,.06).rotation.z=side*(i%2?.25:-.25);
  }
  for(const end of [-1,1]){
   part(braids,'Bow',0xf65663,'cotton',side*.33+end*.053,-.345,.35,.125,.086,.07,.023).rotation.z=end*.4;
  }
 }
 const flower=new THREE.Group();flower.name='Hat daisy';flower.visible=false;
 brim.add(flower);flower.position.set(.25,.14,.355);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  part(flower,'Petal',0xfff5d4,null,.072*Math.sin(a),.072*Math.cos(a),0,.061,.096,.04,.02).rotation.z=-a;
 }
 part(flower,'Pollen',0xffa900,null,0,0,.025,.106,.106,.052,.026);
 const smile=part(avatar,'Smile',0x904537,null,0,1.62,.32,.137,.033,.026);
 for(const s of [-1,1])part(smile,'Dimple',0x904537,null,s*.077,.013,0,.048,.03,.024).rotation.z=s*.65;
}

const fabrics=[
 [['Sunflower shirt','Sleeve','Shoulder cap'],'cotton',0xffc947,0xf56365],
 [['Folded cuff'],'cotton',0xffdf76,0xffb39b],
 [['Cuff seam'],'cotton',0xd8952e,0xbc3846],
 [['Green ribbon'],'cotton',0x5ca72b,0xd83453],
 [['Jeans','Overall bib','Waistband','Strap','Back strap'],'denim',0x246bc6,0x087c80],
 [['Rolled hem','Front pocket'],'denim',0x478feb,0x30b5ab],
 [['Pocket welt'],'cotton',0x87c9fc,0xa3efe1],
 [['Hair','Fringe'],'coat',0x633721,0x703723]
];
// Swap cached materials on both the walking rig and its first-person sleeves.
export function applyFarmerStyle(root,style){
 const floral=style==='daisy';
 root.traverse(node=>{
  if(node.name==='Flower braids'||node.name==='Hat daisy')node.visible=floral;
  if(!node.isMesh)return;
  if(node.name==='Fringe'){
   node.scale.set(floral?.64:1,floral?.32:1,1);
   node.position.y=floral?.182:.24;
   node.rotation.z=Math.sign(node.position.x)*(floral?-.075:.12);
  }
  if(node.name==='Freckles'){
   node.material=getGardenMaterial(floral?0xf28b89:0xef9274,null);
   node.scale.set(floral?1.46:1,floral?1.42:1,1);
  }
  const fabric=fabrics.find(([parts])=>parts.includes(node.name));
  if(fabric)node.material=getGardenMaterial(fabric[floral?3:2],fabric[1]);
 });
}
