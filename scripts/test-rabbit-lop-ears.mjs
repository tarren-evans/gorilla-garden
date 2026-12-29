import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRabbitModel} from '../src/world/rabbit-visuals.js';
for(const id of ['mocha','biscuit']){
 const m=createRabbitModel(id),head=m.root.getObjectByName('head-rig');
 for(const time of [0,.25,2,4,10,60]){
  m.setPose('sleep',time);m.setPose('settle',time);m.setPose('idle',time);m.root.updateMatrixWorld(true);
  for(const [name,sign] of [['left-ear-rig',-1],['right-ear-rig',1]]){
   const ear=head.getObjectByName(name),mesh=ear.getObjectByName('ear');
   const center=head.worldToLocal(mesh.getWorldPosition(new THREE.Vector3()));
   const tip=head.worldToLocal(ear.localToWorld(new THREE.Vector3(0,.43*m.resident.appearance.ear,0)));
   assert.ok(sign*center.x>.27,id+' ear center must remain outside head');
   assert.ok(sign*tip.x>sign*center.x,id+' lop ear extends outward');
   assert.ok(tip.y<.12,id+' lop ear hangs down');
   assert.ok(mesh.visible);
  }
 }
 m.dispose();
}
console.log('Lop ears: Mocha and Biscuit remain outward and visible after sleep and movement transitions PASS');
