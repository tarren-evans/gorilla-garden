import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createPigFarm} from '../src/world/pig-farm.js';
const farm=createPigFarm(new THREE.Scene(),{farm1Shortcut:true}),other=createPigFarm(new THREE.Scene());
assert.equal(farm.id,10);assert.equal(farm.garden.plots.length,0);assert.equal(farm.residents.size,6);
assert.deepEqual(farm.layout.openings,{east:2,north:2});
const bounds=g=>{g.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(g,true);};
assert.equal(farm.hayBales.length,2);
for(const g of [farm.shelter,farm.shop,farm.feeder.group,farm.waterStation.group,...farm.hayBales,farm.pitMarker]){
 const o=farm.obstacles.find(o=>o.id===g.name);assert.ok(o,g.name);
 const b=bounds(g);assert.ok(b.min.x>=o.minX-1e-6&&b.max.x<=o.maxX+1e-6,g.name+' X '+b.min.x+' '+b.max.x);
 assert.ok(b.min.z>=o.minZ-1e-6&&b.max.z<=o.maxZ+1e-6,g.name+' Z '+b.min.z+' '+b.max.z);
}
const m=bounds(farm.mud),spec=farm.layout.mud;
assert.ok(Math.abs(spec.width*spec.depth/(8.66*5.196)-2.5)<.01);
assert.ok(m.min.x>=farm.tile.x+spec.x-spec.width/2-1e-6&&m.max.x<=farm.tile.x+spec.x+spec.width/2+1e-6);
assert.ok(m.min.z>=farm.tile.z+spec.z-spec.depth/2-1e-6&&m.max.z<=farm.tile.z+spec.z+spec.depth/2+1e-6);
assert.ok(m.min.y>=.10&&m.max.y<.13);assert.ok(farm.mud.getObjectByName('mud-bank'));assert.ok(farm.mud.getObjectByName('mud-puddle'));
assert.equal(farm.obstacles.some(o=>o.id==='pig-mud'),false);
for(const [id,r] of farm.residents){
 assert.equal(r.model.root.userData.residentId,id);
 assert.notEqual(other.residents.get(id).model.root,r.model.root);
}
const spot=farm.residents.get('spot').model.root;
assert.equal(spot.getObjectByName('spot'),undefined);assert.ok(spot.getObjectByName('body').material.map?.isDataTexture);
const hearts=farm.careHearts.get('poppy');assert.ok(hearts.particles.every(s=>!s.visible));
assert.equal(farm.showCareHearts('poppy'),true);const y=hearts.particles[0].position.y;farm.updatePigVisuals(.25);
assert.ok(hearts.particles[0].position.y>y);assert.ok(other.careHearts.get('poppy').particles.every(s=>!s.visible));
for(let i=0;i<6;i++)farm.updatePigVisuals(.25);assert.ok(hearts.particles.every(s=>!s.visible));
assert.equal(farm.updatePigVisuals(NaN),false);
farm.updatePigVisuals(0,'rest');
for(const r of farm.residents.values()){
 assert.equal(r.resting,true);assert.ok(r.sleepZ.children.every(z=>z.visible));
 assert.equal(r.model.root.getObjectByName('eye').visible,false);
 r.model.root.updateWorldMatrix(true,true);
 const b=new THREE.Box3().setFromObject(r.model.root,true);
 assert.ok(b.min.x>=farm.tile.x+r.group.position.x-.43&&b.max.x<=farm.tile.x+r.group.position.x+.43,'sleeping pig fits');
}
const sleeper=farm.residents.get('poppy'),position=sleeper.group.position.toArray();
farm.updatePigVisuals(.25,'rest');assert.deepEqual(sleeper.group.position.toArray(),position);
farm.updatePigVisuals(0,'idle');
assert.ok([...farm.residents.values()].every(r=>!r.resting&&r.sleepZ.children.every(z=>!z.visible)));
assert.ok(farm.pitMarker.name==='pig-pit-sign');
console.log('Pig environment: bounded buildings, walkable natural mud, flat spots, six residents and isolated hearts PASS');
