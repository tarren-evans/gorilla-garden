import * as T from 'three';
import {createGorilla} from './gorilla.js';
import {colors} from '../gameplay/field-notes.js';
import {getGardenMaterial} from './materials.js';
import {contactShade} from './contact-shade.js';

export function sunGarden(world,notes){
 const garden=new T.Group();world.homestead.add(garden);
 garden.position.set(0,.1,-14);garden.name='Friendship garden';
 const friend=new T.Group();friend.position.set(0,0,-1.47);garden.add(friend);
 const helper=createGorilla(friend);helper.bed.visible=false;
 helper.sync({has:id=>id==='feed',earned:false,growth:0,wait:0});
 contactShade(friend,2.6,1.7,.015);
 const soil=new T.CylinderGeometry(.62,.65,.08,16);
 const part=new T.IcosahedronGeometry(1,0);
 const beds=notes.beds.map((_,i)=>{
  const base=new T.Mesh(soil,getGardenMaterial(0x92582d,'soil'));
  base.position.set((i-1)*1.38,.005,0);garden.add(base);
  const plants=new T.Group();base.add(plants);
  const petals=new T.InstancedMesh(part,new T.MeshLambertMaterial(),24);
  const pose=new T.Object3D(),tint=new T.Color();let n=0;
  function add(x,y,z,w,h,d,c){
   pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();
   petals.setMatrixAt(n,pose.matrix);petals.setColorAt(n++,tint.setHex(c));
  }
  for(let j=-1;j<=1;j++){
   const x=j*.32,z=j===0?-.22:.14,h=.6+.13*Math.cos(j*2);
   add(x,h/2,z,.045,h*.57,.045,0x357142);
   for(let k=0;k<6;k++)add(x+.12*Math.cos(k*1.047),h,z+.12*Math.sin(k*1.047),.108,.071,.108,0xffffff);
   add(x,h+.057,z,.094,.08,.094,0xffba23);
  }
  plants.add(petals);return {plants,petals,last:-1};
 });
 function update(dt){
  const p=world.player.position;garden.visible=p.z<-36;
  if(!garden.visible)return;
  helper.animate(dt,p.x-60,p.z+64.47);
  beds.forEach((b,i)=>{
   const id=notes.beds[i];
   if(b.last===id)return;
   b.last=id;b.plants.visible=id>0;
   if(id)for(let k=0;k<24;k++)if(k%8>0&&k%8<7)b.petals.setColorAt(k,new T.Color(colors[id-1]));
   b.petals.instanceColor.needsUpdate=true;
  });
 }
 return {update,wave:()=>helper.wave()};
}
