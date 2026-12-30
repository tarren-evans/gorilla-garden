import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createSheepFarm} from '../src/world/sheep-farm.js';
const farm=createSheepFarm(new THREE.Scene(),{vegetableShortcut:true}),other=createSheepFarm(new THREE.Scene());
assert.equal(farm.id,9);assert.equal(farm.garden.plots.length,0);assert.equal(farm.residents.size,6);assert.equal(farm.stalls.size,6);
assert.equal(farm.garden.group.position.x,farm.tile.x);assert.equal(farm.garden.group.position.z,farm.tile.z);
const bounds=g=>{g.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(g,true);};
for(const g of [farm.shelter,farm.shop,farm.feeder.group,farm.waterStation.group]){
 const o=farm.obstacles.find(o=>o.id===g.name);assert.ok(o,g.name);
 const b=bounds(g);assert.ok(b.min.x>=o.minX-1e-6&&b.max.x<=o.maxX+1e-6,g.name+' X '+b.min.x+' '+b.max.x);
 assert.ok(b.min.z>=o.minZ-1e-6&&b.max.z<=o.maxZ+1e-6,g.name+' Z '+b.min.z+' '+b.max.z);
}
const center=farm.tile.x+farm.layout.structures.find(s=>s.id==='sheep-shelter').x,stalls=[];
for(const s of farm.stalls.values()){const b=bounds(s.group);assert.ok(b.min.x>center-3.35&&b.max.x<center+3.35);stalls.push(b);}
stalls.sort((a,b)=>a.min.x-b.min.x);for(let i=1;i<stalls.length;i++)assert.ok(stalls[i-1].max.x<stalls[i].min.x);
for(const [id,r] of farm.residents){
 assert.equal(r.model.root.userData.residentId,id);assert.equal(farm.stalls.get(r.site.stallId).residentId,id);assert.notEqual(other.residents.get(id).model.root,r.model.root);
}
assert.equal(farm.setFleece('cloud',0),true);assert.equal(farm.residents.get('cloud').model.root.getObjectByName('fleece').visible,false);
assert.equal(other.residents.get('cloud').model.root.getObjectByName('fleece').visible,false);
assert.equal(other.setFleece('cloud',1),true);assert.equal(farm.residents.get('cloud').model.root.getObjectByName('fleece').visible,false);
assert.equal(farm.setFleece('cloud',1),true);assert.equal(farm.setFleece('cloud',NaN),false);
const h=farm.careHearts.get('cloud');assert.ok(h.particles.every(s=>!s.visible));assert.equal(farm.showCareHearts('cloud'),true);
const y=h.particles[0].position.y;farm.updateSheepVisuals(.25);assert.ok(h.particles.every(s=>s.visible));assert.ok(h.particles[0].position.y>y);
assert.equal(farm.showCareHearts('unknown'),false);assert.ok(other.careHearts.get('cloud').particles.every(s=>!s.visible));
for(let i=0;i<6;i++)farm.updateSheepVisuals(.25);assert.ok(h.particles.every(s=>!s.visible));
assert.equal(farm.updateSheepVisuals(NaN),false);
assert.ok(farm.flowers.children.filter(o=>o.name==='wildflower').length>=80);
farm.updateSheepVisuals(0,'rest');
for(const r of farm.residents.values()){
 const stall=farm.layout.stalls.find(s=>s.id===r.site.stallId);
 assert.equal(r.resting,true);assert.equal(r.group.position.x,stall.x);assert.equal(r.group.position.z,stall.z);
 assert.ok(r.sleepZ.children.every(z=>z.visible));
 assert.equal(r.model.root.getObjectByName('eye').visible,false);
 r.model.root.updateWorldMatrix(true,true);
 const b=new THREE.Box3().setFromObject(r.model.root,true);
 assert.ok(b.min.x>=farm.tile.x+stall.x-.54&&b.max.x<=farm.tile.x+stall.x+.54,'sleeping sheep fits own stall');
}
const sleeper=farm.residents.get('cloud'),position=sleeper.group.position.toArray();
farm.updateSheepVisuals(.25,'rest');assert.deepEqual(sleeper.group.position.toArray(),position);
farm.updateSheepVisuals(0,'idle');
const idlePosition=sleeper.group.position.toArray();
farm.updateSheepVisuals(.25,'idle');assert.deepEqual(sleeper.group.position.toArray(),idlePosition);
farm.updateSheepVisuals(0,'graze');
const grazePosition=sleeper.group.position.toArray();
farm.updateSheepVisuals(.25,'graze');assert.deepEqual(sleeper.group.position.toArray(),grazePosition);
for(const r of farm.residents.values())if(!r.resting){
 assert.ok(r.sleepZ.children.every(z=>!z.visible));assert.equal(r.model.root.getObjectByName('eye').visible,true);
}
console.log('Sheep environment: bounded shelter and shop, six separated bedding pads, troughs, pasture flowers, care hearts and fleece isolation PASS');
