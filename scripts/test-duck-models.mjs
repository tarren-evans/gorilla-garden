import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DUCK_RESIDENTS} from '../src/data/duck-residents.js';
import {createDuckModel,DUCK_POSES} from '../src/world/duck-visuals.js';
const models=DUCK_RESIDENTS.map(r=>createDuckModel(r.id)),colors=new Set();
for(const [i,m] of models.entries()){
 assert.equal(m.root.userData.residentId,DUCK_RESIDENTS[i].id);
 const body=m.root.getObjectByName('body');colors.add(body.material.color.getHex());
 const bounds=new THREE.Box3().setFromObject(m.root);
 assert.ok(bounds.min.y>=-.02&&bounds.min.y<=.08);assert.ok(bounds.max.y<1.6);
 for(const mode of DUCK_POSES){m.setPose(mode,1.2);m.root.updateMatrixWorld(true);
 const a=[];m.root.traverse(o=>a.push([o.visible,...o.matrixWorld.elements]));
 m.setPose(mode,1.2);m.root.updateMatrixWorld(true);const b=[];m.root.traverse(o=>b.push([o.visible,...o.matrixWorld.elements]));
 assert.deepEqual(a,b);assert.ok(b.every(row=>row.slice(1).every(Number.isFinite)));}
 m.setPose('swim',2);assert.equal(m.root.getObjectByName('webbed-foot').parent.visible,false);
 m.setPose('walk',2);assert.equal(m.root.getObjectByName('webbed-foot').parent.visible,true);
}
assert.equal(colors.size,6);assert.notEqual(models[0].root.getObjectByName('body').material,models[1].root.getObjectByName('body').material);
models[0].dispose();models[0].dispose();assert.throws(()=>models[0].setPose('walk',1));models[1].setPose('idle',1);
for(const m of models.slice(1))m.dispose();
console.log('Duck models: six unique palettes, grounded anatomy, deterministic waddle/swim/dabble poses and disposal isolation PASS');
