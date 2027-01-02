import {Group,Mesh,IcosahedronGeometry} from 'three';
import {box,sign} from './pasture-props.js';
import {getGardenMaterial} from './materials.js';
import {contactShade} from './contact-shade.js';

const fruit=new IcosahedronGeometry(1,0);
export function sellingCrate(parent,id,site,carrots=null){
 const root=new Group();
 root.name=site.id??'Selling crate';
 root.userData.sellingCrate=true;
 const facing=[7,8,13].includes(id)?-1:1;
 root.rotation.y=facing<0?Math.PI:0;
 root.position.set(site.x,.1,site.z+.65*facing);
 parent.add(root);
 contactShade(root,2.26,1.52);
 for(const side of [-1,1]){
  for(let j=0;j<3;j++){
   box(root,0,.18+.28*j,side*.69,2.22,.24,.1,j===1?0xdd9955:0xbd7536);
   box(root,side*1.06,.18+.28*j,0,.1,.24,1.34,0xb77941);
  }
  for(const edge of [-1,1])box(root,side*.98,.5,edge*.64,.16,1,.16,0x88522d);
  box(root,0,.945,side*.69,2.32,.115,.18,0xf1bf78);
 }
 box(root,0,.72,0,2.05,.12,1.3,0x613922);
 const colors=[0,0,0xe65133,0x714895,0x8db344,0xed8523,0xffdea2,0xe3f5dd,0x995731,0xfff6da,0x965c39,0xf3f7ff,0x844432,0xffd33a];
 if(carrots){
  for(const x of [-.56,0,.56]){
   const {plant}=carrots.createPlant(root);
   plant.position.set(x,.97,-.22);
   plant.rotation.x=Math.PI/2;plant.scale.setScalar(.44);
  }
 }else for(let j=0;j<8;j++){
  const m=new Mesh(fruit,getGardenMaterial(colors[id],id===9?'fleece':'cotton'));
  m.position.set((j%4-1.5)*.47,.89+.08*(j%3),j<4?-.28:.28);
  m.scale.set(.25,.27,.26);root.add(m);
 }
 sign(root,'SELL',0,.5,.8,1.41,.59);
 return root;
}

export function fitCrateObstacle(farm){
 const p=farm.shop.position,x=farm.tile.x+p.x,z=farm.tile.z+p.z;
 farm.obstacles=farm.obstacles.map(o=>/-(shop|tool-shed|fruit-stand|storage-shed)$/.test(o.id)
  ? {...o,minX:x-1.14,maxX:x+1.14,minZ:z-.86,maxZ:z+.86} : o);
}
