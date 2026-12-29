import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createDuckFarm} from '../src/world/duck-farm.js';
const farm=createDuckFarm(new THREE.Scene()),other=createDuckFarm(new THREE.Scene());
assert.equal(farm.id,7);assert.equal(farm.garden.plots.length,0);assert.equal(farm.residents.size,6);assert.equal(farm.nests.size,6);
assert.equal(farm.garden.group.position.x,farm.tile.x);assert.equal(farm.garden.group.position.z,farm.tile.z);
for(const g of [farm.shelter,farm.shop,farm.feeder.group,farm.waterStation.group]){
    const o=farm.obstacles.find(o=>o.id===g.name);assert.ok(o,g.name);
    g.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(g,true);
    assert.ok(b.min.x>=o.minX-1e-6&&b.max.x<=o.maxX+1e-6,g.name+' X '+b.min.x+' '+b.max.x);
    assert.ok(b.min.z>=o.minZ-1e-6&&b.max.z<=o.maxZ+1e-6,g.name+' Z '+b.min.z+' '+b.max.z);
}
// Outer cubbies and both shelf boards must fit between the actual inner side-wall faces.
const center=farm.tile.x+farm.layout.structures.find(s=>s.id==='duck-shelter').x;
const innerHalf=2.78-.17/2,postHalf=2.78-.20/2;
const boxes=[];
for(const n of farm.nests.values()){
    n.group.updateWorldMatrix(true,true);
    const b=new THREE.Box3().setFromObject(n.group,true);
    assert.ok(b.min.x>=center-postHalf+.10&&b.max.x<=center+postHalf-.10,n.id+' clipping');
    boxes.push(b);
}
boxes.sort((a,b)=>a.min.x-b.min.x);
for(let i=1;i<boxes.length;i++)assert.ok(boxes[i-1].max.x<boxes[i].min.x,'Nest-to-nest clipping');
for(const name of ['nest-floor-shelf','nest-upper-shelf']){
    const shelf=farm.shelter.getObjectByName(name);shelf.updateWorldMatrix(true,true);
    const b=new THREE.Box3().setFromObject(shelf,true);
    assert.ok(b.min.x>center-innerHalf&&b.max.x<center+innerHalf,name+' clipping');
}
farm.pond.water.updateWorldMatrix(true,true);const water=new THREE.Box3().setFromObject(farm.pond.water,true),p=farm.layout.pond;
assert.ok(Math.abs(water.min.x-(farm.tile.x+p.x-p.width/2))<1e-5);
assert.ok(Math.abs(water.max.z-(farm.tile.z+p.z+p.depth/2))<1e-5);
assert.ok(Math.abs(water.min.y-.135)<1e-5);assert.ok(Math.abs(water.max.y-.135)<1e-5);
for(const [id,r] of farm.residents){
    assert.equal(r.model.root.userData.residentId,id);assert.equal(farm.nests.get(r.site.nestId).residentId,id);
    assert.equal(farm.nests.get(r.site.nestId).egg.visible,false);assert.notEqual(other.residents.get(id).model.root,r.model.root);
}
assert.equal([...farm.residents.values()].filter(r=>r.swimming).length,3);
assert.equal(farm.setNestReady('puddle',true),true);assert.equal(farm.nests.get('duck-nest-1').egg.visible,true);
assert.equal(other.nests.get('duck-nest-1').egg.visible,false);assert.equal(farm.setNestReady('puddle',false),true);
assert.equal(farm.setNestReady('unknown',true),false);assert.equal(farm.setNestReady('puddle',1),false);
const first=farm.residents.get('puddle'),before=first.group.position.toArray();
assert.equal(farm.updateDuckVisuals(.2),true);assert.notDeepEqual(first.group.position.toArray(),before);
const after=first.group.position.toArray();assert.equal(farm.updateDuckVisuals(NaN),false);assert.deepEqual(first.group.position.toArray(),after);
const h=farm.careHearts.get('puddle');assert.ok(h.particles.every(s=>!s.visible));
assert.equal(farm.showCareHearts('unknown'),false);assert.equal(farm.showCareHearts('puddle'),true);
const y=h.particles[0].position.y;farm.updateDuckVisuals(.25);assert.ok(h.particles.every(s=>s.visible));assert.ok(h.particles[0].position.y>y);
assert.ok(other.careHearts.get('puddle').particles.every(s=>!s.visible));assert.ok(farm.careHearts.get('splash').particles.every(s=>!s.visible));
for(let i=0;i<6;i++)farm.updateDuckVisuals(.25);assert.ok(h.particles.every(s=>!s.visible));
console.log('Duck environment: real shared terrain, bounded shelter/shop/troughs, pond, six residents and nests, egg and care-heart isolation PASS');
