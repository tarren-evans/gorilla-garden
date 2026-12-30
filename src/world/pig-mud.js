import * as THREE from 'three';
// Thin, walkable, irregular wallow: earthen bank, darker wet center and shallow highlights.
export function createPigMud(parent,spec){
 if(!parent?.isObject3D||![spec?.x,spec?.z,spec?.width,spec?.depth].every(Number.isFinite)||spec.width<=0||spec.depth<=0)throw new TypeError('Invalid mud patch');
 const group=new THREE.Group();group.name='pig-mud';group.position.set(spec.x,0,spec.z);parent.add(group);
 function disk(name,color,scale,y,roughness){
  const shape=new THREE.Shape();
  for(let i=0;i<=64;i++){
   const a=i*Math.PI*2/64,r=(1+.045*Math.sin(a*5)+.025*Math.sin(a*9+1))/1.07;
   const x=Math.cos(a)*r*spec.width*.5*scale,z=Math.sin(a)*r*spec.depth*.5*scale;
   if(i===0)shape.moveTo(x,z);else shape.lineTo(x,z);
  }
  const m=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshStandardMaterial({color,roughness,metalness:0}));
  m.name=name;m.rotation.x=-Math.PI/2;m.position.y=y;group.add(m);return m;
 }
 disk('mud-bank',0x9a784f,1,.106,1);
 disk('mud-surface',0x5e4435,.88,.112,.68);
 const glint=new THREE.Mesh(new THREE.CircleGeometry(1,32),new THREE.MeshStandardMaterial({color:0x927b65,roughness:.28,transparent:true,opacity:.28}));
 glint.name='mud-puddle';glint.rotation.x=-Math.PI/2;glint.scale.set(spec.width*.17,spec.depth*.12,1);glint.position.set(-spec.width*.13,.118,spec.depth*.08);group.add(glint);
 return group;
}
