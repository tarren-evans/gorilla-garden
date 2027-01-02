import assert from 'node:assert/strict';
import * as THREE from 'three';
import {PIG_RESIDENTS} from '../src/data/pig-residents.js';
import {createPigModel,PIG_POSES} from '../src/world/pig-visuals.js';
const models=PIG_RESIDENTS.map(r=>createPigModel(r.id)),colors=new Set();
for(const [i,m] of models.entries()){
 assert.equal(m.root.userData.residentId,PIG_RESIDENTS[i].id);
 colors.add(m.root.getObjectByName('body').material.color.getHex());
 const bounds=new THREE.Box3().setFromObject(m.root);assert.ok(bounds.min.y>=-.025&&bounds.min.y<=.08);assert.ok(bounds.max.y<1.7);
 let ears=0,hooves=0,nostrils=0;m.root.traverse(o=>{if(o.name==='ear')ears++;if(o.name==='hoof')hooves++;if(o.name==='nostril')nostrils++;});
 assert.equal(ears,2);assert.equal(hooves,4);assert.equal(nostrils,2);
 for(const mode of PIG_POSES){
  const capture=()=>{m.setPose(mode,1.2);m.root.updateMatrixWorld(true);const values=[];m.root.traverse(o=>values.push(...o.matrixWorld.elements));return values;};
  assert.deepEqual(capture(),capture());assert.ok(capture().every(Number.isFinite));
 }
}
assert.equal(colors.size,6);
const spot=models[3].root;
assert.equal(spot.getObjectByName('spot'),undefined);
assert.ok(spot.getObjectByName('body').material.map?.isDataTexture);
const plain=models[0].root.getObjectByName('body').material.map;
assert.equal(plain.name,'garden-coat');
assert.notEqual(plain,spot.getObjectByName('body').material.map);
for(const model of models)if(model.root!==spot)assert.equal(model.root.getObjectByName('body').material.map,plain);
models[0].dispose();models[0].dispose();assert.throws(()=>models[0].setPose('walk',1));models[1].setPose('idle',1);
for(const m of models.slice(1))m.dispose();
console.log('Pig models: six appearances, grounded hooves, snouts, four poses and independent disposal PASS');
