import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CHICKEN_RESIDENTS } from '../src/data/chicken-residents.js';
import { createChickenModel, CHICKEN_POSES } from '../src/world/chicken-visuals.js';
const models=CHICKEN_RESIDENTS.map(r=>createChickenModel(r.id));
const signatures=new Set(),combSignatures=new Set();
const matrices=root=>{
    root.updateMatrixWorld(true);const a=[];root.traverse(o=>a.push(...o.matrixWorld.elements));return a;
};
for(const [i,m] of models.entries()){
    const resident=CHICKEN_RESIDENTS[i];
    assert.equal(m.root.userData.residentId,resident.id);assert.equal(m.root.userData.residentName,resident.name);
    assert.equal(m.root.userData.permanent,true);
    for(const name of ['body','breast','neck','head','comb','beak-upper','left-leg','right-leg','left-wing','right-wing','tail-rig'])
        assert.ok(m.root.getObjectByName(name),resident.id+' '+name);
    const bounds=new THREE.Box3().setFromObject(m.root,true),size=bounds.getSize(new THREE.Vector3());
    assert.ok(bounds.min.y>=-.035&&bounds.min.y<.12,resident.id+' ground '+bounds.min.y);
    assert.ok(size.x>.5&&size.x<1.3,resident.id+' width '+size.x);
    assert.ok(size.y>1.1&&size.y<2,resident.id+' height '+size.y);
    assert.ok(size.z>.85&&size.z<2.1,resident.id+' depth '+size.z);
    const body=m.root.getObjectByName('body'),comb=m.root.getObjectByName('comb');
    signatures.add(Array.from(body.material.map.image.data).join(','));
    combSignatures.add(Array.from(comb.geometry.attributes.position.array).join(','));
    let meshCount=0,triangles=0;
    m.root.traverse(o=>{if(o.isMesh){meshCount++;const g=o.geometry;triangles+=(g.index?.count??g.attributes.position.count)/3;}});
    assert.ok(meshCount<=65&&triangles<=18000,resident.id+' geometry budget '+meshCount+'/'+triangles);
    for(const pose of CHICKEN_POSES){
        for(const t of [0,.17,.32,.51,1.3]){
            m.setPose(pose,t);const b=new THREE.Box3().setFromObject(m.root,true);
            assert.ok(b.min.y>=-.06&&b.max.y<2.1,resident.id+' '+pose+' ground '+b.min.y);
        }
        m.setPose(pose,.38);const before=matrices(m.root);
        m.setPose('idle',2);m.setPose(pose,.38);assert.deepEqual(matrices(m.root),before);
    }
}
assert.equal(signatures.size,6);assert.equal(combSignatures.size,6);
const a=models[0],b=createChickenModel('becki');
const base=matrices(b.root);a.setPose('peck',.31);assert.deepEqual(matrices(b.root),base);
assert.notEqual(a.root.getObjectByName('body').material,b.root.getObjectByName('body').material);
const parent=new THREE.Group();parent.add(a.root);a.dispose();assert.equal(parent.children.length,0);
a.dispose();assert.throws(()=>a.setPose(),Error);
b.dispose();for(const m of models.slice(1))m.dispose();
assert.throws(()=>createChickenModel('unknown'),RangeError);
assert.throws(()=>createChickenModel('becki',{scale:0}),RangeError);
console.log('Chicken 3D models: unique silhouettes, six feather patterns, grounded anatomy, bounded geometry, four deterministic poses, instance and disposal isolation PASS');
