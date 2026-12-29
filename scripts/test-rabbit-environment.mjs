import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRabbitFarm} from '../src/world/rabbit-farm.js';
const farm=createRabbitFarm(new THREE.Scene(),{berryShortcut:true}),other=createRabbitFarm(new THREE.Scene());
assert.equal(farm.id,8);assert.equal(farm.garden.plots.length,4);assert.equal(farm.residents.size,6);assert.equal(farm.stalls.size,6);
assert.equal(farm.garden.group.position.x,farm.tile.x);assert.equal(farm.garden.group.position.z,farm.tile.z);
for(const g of [farm.hutch,farm.shop,farm.feeder.group,farm.waterStation.group,...[...farm.beds.values()].map(b=>b.plot.group)]){
 const o=farm.obstacles.find(o=>o.id===g.name);assert.ok(o,g.name);
 g.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(g,true);
 assert.ok(b.min.x>=o.minX-1e-6&&b.max.x<=o.maxX+1e-6,g.name+' X '+b.min.x+' '+b.max.x);
 assert.ok(b.min.z>=o.minZ-1e-6&&b.max.z<=o.maxZ+1e-6,g.name+' Z '+b.min.z+' '+b.max.z);
}
const center=farm.tile.x+farm.layout.structures.find(s=>s.id==='rabbit-hutch').x;
const stalls=[];
for(const s of farm.stalls.values()){
 s.group.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(s.group,true);
 assert.ok(b.min.x>=center-2.54&&b.max.x<=center+2.54,'hutch stall clipping');stalls.push(b);
}
stalls.sort((a,b)=>a.min.x-b.min.x);for(let i=1;i<stalls.length;i++)assert.ok(stalls[i-1].max.x<stalls[i].min.x);
for(const [id,b] of farm.beds){
 assert.equal(b.plot.cropType,'carrot');assert.equal(b.bed.children.length,5);
 const bounds=o=>new THREE.Box3().setFromObject(o,true);
 assert.ok(bounds(b.soil).max.y<bounds(b.bed.children[1]).max.y,'recessed shared soil');
 assert.equal(b.crop.visible,false);assert.equal(b.setStage('watered'),true);assert.equal(b.visual.wetSoil.visible,true);assert.equal(b.visual.plant.visible,true);
 assert.equal(other.beds.get(id).visual.wetSoil.visible,false);assert.equal(b.soil.material.color.getHex(),0x80502e);
 assert.equal(b.setStage('ready'),true);assert.equal(b.crop.visible,true);assert.equal(b.setStage('empty'),true);assert.equal(b.crop.visible,false);
}
for(const [id,r] of farm.residents){assert.equal(r.model.root.userData.residentId,id);assert.equal(farm.stalls.get(r.site.stallId).residentId,id);assert.notEqual(other.residents.get(id).model.root,r.model.root);}
const h=farm.careHearts.get('clover');assert.ok(h.particles.every(s=>!s.visible));assert.equal(farm.showCareHearts('clover'),true);
const y=h.particles[0].position.y;farm.updateRabbitVisuals(.25);assert.ok(h.particles.every(s=>s.visible));assert.ok(h.particles[0].position.y>y);
assert.equal(farm.showCareHearts('unknown'),false);assert.ok(other.careHearts.get('clover').particles.every(s=>!s.visible));
for(let i=0;i<6;i++)farm.updateRabbitVisuals(.25);assert.ok(h.particles.every(s=>!s.visible));
assert.equal(farm.updateRabbitVisuals(NaN),false);
console.log('Rabbit environment: shared recessed beds, bounded hutch/shop/troughs, six separated stalls, care hearts and visual isolation PASS');
