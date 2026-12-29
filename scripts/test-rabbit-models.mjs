import assert from 'node:assert/strict';
import * as THREE from 'three';
import {RABBIT_RESIDENTS} from '../src/data/rabbit-residents.js';
import {createRabbitModel,RABBIT_POSES} from '../src/world/rabbit-visuals.js';
const models=RABBIT_RESIDENTS.map(r=>createRabbitModel(r.id)),colors=new Set();
for(const [i,m] of models.entries()){
 assert.equal(m.root.userData.residentId,RABBIT_RESIDENTS[i].id);
 colors.add(m.root.getObjectByName('body').material.color.getHex());
 const b=new THREE.Box3().setFromObject(m.root);
 assert.ok(b.min.y>=-.025&&b.min.y<=.08);assert.ok(b.max.y<1.6);
 let ears=0;m.root.traverse(o=>{if(o.name==='ear')ears++;});assert.equal(ears,2);
 for(const mode of RABBIT_POSES){
  const capture=()=>{m.setPose(mode,1.2);m.root.updateMatrixWorld(true);const a=[];m.root.traverse(o=>a.push(...o.matrixWorld.elements));return a;};
  const a=capture();assert.deepEqual(a,capture());assert.ok(a.every(Number.isFinite));
 }
}
assert.equal(colors.size,6);
assert.notEqual(models[0].root.getObjectByName('body').material,models[1].root.getObjectByName('body').material);
models[0].dispose();models[0].dispose();assert.throws(()=>models[0].setPose('hop',1));models[1].setPose('idle',1);
for(const m of models.slice(1))m.dispose();
console.log('Rabbit models: six coats, upright and lop ears, grounded anatomy, four deterministic poses and disposal isolation PASS');
