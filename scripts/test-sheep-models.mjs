import assert from 'node:assert/strict';
import * as THREE from 'three';
import {SHEEP_RESIDENTS} from '../src/data/sheep-residents.js';
import {createSheepModel,SHEEP_POSES} from '../src/world/sheep-visuals.js';
const models=SHEEP_RESIDENTS.map(r=>createSheepModel(r.id)),colors=new Set();
for(const [i,m] of models.entries()){
 assert.equal(m.root.userData.residentId,SHEEP_RESIDENTS[i].id);
 colors.add(m.root.getObjectByName('body').material.color.getHex());
 const b=new THREE.Box3().setFromObject(m.root);
 assert.ok(b.min.y>=-.025&&b.min.y<=.08,`standing ground ${b.min.y}`);assert.ok(b.max.y<1.9&&b.max.y>1.1);
 let ears=0,hooves=0;m.root.traverse(o=>{if(o.name==='ear')ears++;if(o.name==='hoof')hooves++;});assert.equal(ears,2);assert.equal(hooves,4);
 const fleece=m.root.getObjectByName('fleece');assert.ok(fleece.children.length>=24);m.setFleece(0);assert.equal(fleece.visible,false);m.setFleece(.5);assert.equal(fleece.visible,true);
 const half=fleece.children[0].scale.toArray();m.setFleece(.5);assert.deepEqual(fleece.children[0].scale.toArray(),half);
 m.setFleece(1);assert.ok(fleece.children[0].scale.x>half[0]);
 for(const mode of SHEEP_POSES){
  const capture=()=>{m.setPose(mode,1.2);m.root.updateMatrixWorld(true);const a=[];m.root.traverse(o=>a.push(...o.matrixWorld.elements));return a;};
  assert.deepEqual(capture(),capture());assert.ok(capture().every(Number.isFinite));
 }
 m.setPose('rest');const rest=new THREE.Box3().setFromObject(m.root);assert.ok(rest.min.y>=-.025&&rest.min.y<=.08);
 m.setPose('idle');assert.ok(new THREE.Box3().setFromObject(m.root).max.y>rest.max.y+.2);
}
assert.equal(colors.size,6);assert.notEqual(models[0].root.getObjectByName('body').material,models[1].root.getObjectByName('body').material);
models[0].setFleece(0);assert.ok(models[1].root.getObjectByName('fleece').visible);models[0].dispose();models[0].dispose();assert.throws(()=>models[0].setPose('walk',1));models[1].setPose('idle',1);
for(const m of models.slice(1))m.dispose();
console.log('Sheep models: six coats, four grounded hooves, four poses, fleece regrowth, idempotence and disposal isolation PASS');
