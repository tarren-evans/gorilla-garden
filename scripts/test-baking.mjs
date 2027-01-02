import assert from 'node:assert/strict';
import * as T from 'three';
import {createPlayerAnimation} from '../src/player/animation.js';
import {createWorldRuntime} from '../src/world/runtime.js';
import {homeActions} from '../src/world/home-actions.js';
const scene=new T.Scene(),world=createWorldRuntime(scene);
world.player.position.set(62,4.96,-54.75);
createPlayerAnimation(world.player,world.avatar);
world.update(.016,270);
const root=world.homestead,house=root.userData.house;
assert.equal(house.station(world.player.position),'kitchen');
const before=world.player.position.clone();
const a=homeActions(root,world.avatar);
const door=root.getObjectByName('Oven door'),rack=root.getObjectByName('Oven rack'),tray=root.getObjectByName('Baking tray');
assert(root.getObjectByName('Kitchen oven').visible);
let ready=0;
a.start('kitchen',{ready:()=>ready++});
const baked=new Set(),pan=tray.children[0],biscuits=tray.children.slice(1);
assert.equal(biscuits.length,3);
const raw=biscuits[0].material.color.getHex();
const box=new T.Box3(),metal=new T.Box3();
const times=[.83,1.99,2.48,3.42,4.95,5.29,6.51];
let index=0;
for(let frame=1;frame<430;frame++){
 a.update(1/60);
 if(!a.active)break;
 const t=frame/60;
 root.updateMatrixWorld(true);
 if(rack.position.z> -7.119)assert(Math.abs(door.rotation.x-Math.PI/2)<.0001);
 box.setFromObject(tray);
 for(const part of door.children){
  metal.setFromObject(part);
  assert(!metal.intersectsBox(box),'door/tray collision at '+t);
 }
 if(t>2&&t<4.85){
  assert(Math.abs(tray.position.z-rack.position.z)<1e-6);
  assert(Math.abs(tray.position.y-.0225-rack.position.y-.0175)<.002);
 }
 if(t<3)assert.equal(biscuits[0].material.color.getHex(),raw);
 if(t>3.1&&t<3.8){
  assert.equal(door.rotation.x,0);assert(tray.position.z< -7);
  baked.add(biscuits[0].material.color.getHex());
 }
 if(t>=times[index]){
  index++;
  a.render({render(s,camera){
   camera.updateMatrixWorld();
   const center=box.getCenter(new T.Vector3());
   const p=center.clone().project(camera);
   assert(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z<1);
   const ray=new T.Raycaster(camera.position,center.clone().sub(camera.position).normalize(),0,camera.position.distanceTo(center));
   const hits=ray.intersectObjects(tray.parent.children.filter(m=>m!==tray),true).filter(h=>h.object.visible);
   assert(!hits.length,'occluded at '+t+' by '+hits.map(h=>h.object.name));
  }},scene,16/9);
 }
}
assert.equal(index,times.length);assert(baked.size>25);
assert.equal(ready,1);assert.equal(door.rotation.x,0);assert.equal(rack.position.z,-7.12);assert(!tray.visible);
a.start('kitchen');a.update(.1);for(let i=0;i<17;i++)a.update(.1);
assert(door.rotation.x>1);a.finish();
assert.equal(door.rotation.x,0);assert(!tray.visible);assert.equal(rack.position.z,-7.12);
assert(before.equals(world.player.position));
console.log('PASS tray clearance, oven rack, 3 treats, closed-door browning, camera sightlines, interruption and player position');
