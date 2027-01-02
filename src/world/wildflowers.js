import * as T from 'three';

// One draw for all four corners, including stems, leaves and pollen.
export function cornerFlowers(parent,north,south,palette){
 const part=new T.Object3D(),color=new T.Color();
 const batch=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),12*10);
 batch.name='Corner wildflowers';
 let index=0;
 function add(x,y,z,w,h,d,c,lean=0,yaw=0){
  part.position.set(x,y,z);
  part.rotation.set(0,yaw,lean,'YXZ');
  part.scale.set(w,h,d);part.updateMatrix();
  batch.setMatrixAt(index,part.matrix);
  batch.setColorAt(index++,color.setHex(c));
 }
 for(const side of [-1,1])for(const row of [north,south])for(let j=-1;j<=1;j++){
  const x=9*side+j*.39,z=row+(j===0?-.15:.11),y=.61-.14*Math.abs(j)+j*.04;
  add(x,.1+y/2,z,.032,y*.6,.032,0x448937);
  for(const s of [-1,1])add(x+s*.095,.19+y*.27,z,.075,.2,.068,s<0?0x78b837:0x529d36,-s*.85);
  for(let k=0;k<6;k++){
   const a=k*Math.PI/3+j+.3*side;
   add(x+.109*Math.cos(a),y+.116+.048*Math.sin(a),z+.093*Math.sin(a),
    .114,.059,.074,palette[j+1],.16,-a);
  }
  add(x,y+.16,z-.024,.092,.08,.09,0xffa32c);
 }
 parent.add(batch);
}
