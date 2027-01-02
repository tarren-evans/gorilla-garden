import assert from 'node:assert/strict';
import {Scene,Box3,Matrix4} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {createPlayerAnimation} from '../src/player/animation.js';
import {createFirstPersonLimbs} from '../src/player/first-person-limbs.js';
import {walkwayLines} from '../src/world/walkway-layout.js';

const scene=new Scene();
const world=createWorldRuntime(scene,{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true,tropicalPreview:true,junglePreview:true,finalePreview:true});
const {player,avatar}=world.firstFarm.props;
createPlayerAnimation(player,avatar).update(.02);
createFirstPersonLimbs(player,avatar).update(true,0);
assert.equal(avatar.getObjectByName('Overall bib').material.map.name,'garden-denim');
assert.equal(player.getObjectByName('First Person Limbs').getObjectByName('Sleeve').material.map.name,'garden-cotton');
let ends=0;
for(let id=1;id<=15;id++){
 if(id===15)assert.ok(world.navigation.isBlocked(120,45));
 if(id>1)assert.ok(world.commitExpansion(world.prepareExpansion(id),id===15));
 if(id===15){
  assert.ok(world.navigation.isBlocked(120,45));
  for(let i=0;i<120;i++)world.update(.02);
  for(const [a,b] of [[30,52.7],[52.7,30]]){
   const p=world.navigation.move(120,a,0,b-a);
   assert.ok(Math.abs(p.z-b)<.001);
  }
 }
 const f=world.getLoadedFarm(id),{x,z}=f.tile;
 const root=f.garden.group;
 root.updateWorldMatrix(true,true);
 const paths=root.children.filter(m=>m.userData.walkway);
 assert.equal(paths.length,1);
 const p=paths[0].geometry.attributes.position;
 const rects=[];
 // Rasterize the interior of the rendered triangles at quarter-unit
 // resolution. Check connectivity independently of the authored lines.
 const paved=new Set(),stride=101;
 for(let j=0;j<p.count;j+=3){
  const xx=[0,1,2].map(k=>p.getX(j+k)),zz=[0,1,2].map(k=>p.getZ(j+k));
  const bounds=[Math.min(...xx),Math.max(...xx),Math.min(...zz),Math.max(...zz)];
  rects.push(bounds);
  const [l,r,t,b]=bounds;
  for(let u=Math.ceil(l*4);u<=r*4;u++)for(let v=Math.ceil(t*4);v<=b*4;v++){
   if([0,1,2].every(k=>{
    const next=(k+1)%3;
    return (xx[next]-xx[k])*(v/4-zz[k])-(zz[next]-zz[k])*(u/4-xx[k])<=1e-7;
   }))paved.add(u+v*stride);
  }
 }
 const overlaps=(l,r,t,b)=>rects.some(([a,c,d,e])=>a<r&&c>l&&d<b&&e>t);
 for(const o of f.obstacles??f.collisions.obstacles){
  assert.ok(!overlaps(o.minX-x-.12,o.maxX-x+.12,o.minZ-z-.12,o.maxZ-z+.12),id+' '+o.id);
 }
 // Check visual bases independently of gameplay collision boxes.
 root.traverse(m=>{
  if(!m.isMesh||m.userData.walkway||m.name.startsWith('mud-step-'))return;
  for(let a=m;a&&a!==root;a=a.parent){
   if(a.userData.residentId||a.name.startsWith('Permanent ')||a.name==='pig-mud')return;
  }
  // A single foliage batch can span the entire farm. Check every actual
  // footprint instead of treating the space between trunks as solid.
  function checkBase(box){
  const roof=m.material.map?.name==='garden-paint'&&box.max.y>2.7;
  const timber=m.material.map?.name==='garden-wood'&&box.min.y<.46;
  if(!roof&&!timber&&(box.min.y>.2||box.max.y<.097||box.min.y<-.02))return;
  const l=box.min.x-x,r=box.max.x-x,t=box.min.z-z,b=box.max.z-z;
  if(r-l>22||b-t>22)return;
  assert.ok(!overlaps(l,r,t,b),[id,m.name,m.parent.name,l,r,t,b].join(' '));
  }
  if(!m.isInstancedMesh)return checkBase(new Box3().setFromObject(m));
  const matrix=new Matrix4();
  m.geometry.computeBoundingBox();
  for(let i=0;i<m.count;i++){
   m.getMatrixAt(i,matrix);
   checkBase(m.geometry.boundingBox.clone().applyMatrix4(matrix.premultiply(m.matrixWorld)));
  }
 });
 if(id===10){
  const mud=f.layout.mud;
  for(const [l,r,t,b] of rects){
   const dx=Math.max(0,l-mud.x,mud.x-r),dz=Math.max(0,t-mud.z,mud.z-b);
   assert.ok((dx/(mud.width/2))**2+(dz/(mud.depth/2))**2>1,[l,r,t,b].join());
  }
 }
 const reached=new Set([paved.values().next().value]);
 for(const cell of reached)for(const offset of [-1,1,-stride,stride]){
  if(paved.has(cell+offset))reached.add(cell+offset);
 }
 assert.equal(reached.size,paved.size,'Disconnected walkway on '+id);
 const doors={north:[f.garden.openings.northCenter??0,-12],south:[0,12],east:[12,0],west:[-12,0]};
 for(const [side,[u,v]] of Object.entries(doors)){
  const open=f.garden.openings[side]>0;
  assert.equal(overlaps(u-.01,u+.01,v-.01,v+.01),open,id+' '+side);
  if(open)ends++;
 }
 for(const {a,b} of walkwayLines(id,f.garden.openings)){
  for(let j=0;j<=80;j++){
   const u=a[0]+(b[0]-a[0])*j/80,v=a[1]+(b[1]-a[1])*j/80;
   if(Math.max(Math.abs(u),Math.abs(v))<=10.8)
    assert.ok(!world.navigation.isBlocked(x+u,z+v),[id,u,v].join(' '));
  }
 }
}
assert.equal(ends,37);
console.log('PASS 15 walkway meshes, 37 connected approaches, footprint and base clearance, gated chicken shortcut and gardener rig');
