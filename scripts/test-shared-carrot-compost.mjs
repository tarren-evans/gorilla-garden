import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createCarrotVisualFactory} from '../src/world/carrot-visuals.js';
import {createRabbitFarm} from '../src/world/rabbit-farm.js';
import {createRabbitGameplay} from '../src/gameplay/rabbit-gameplay.js';

const shared=createCarrotVisualFactory();
const first=shared.createCrop({id:'first',group:new THREE.Group()});
const farm=createRabbitFarm(new THREE.Scene()),other=createRabbitFarm(new THREE.Scene());
const rabbit=farm.beds.values().next().value;
const otherBed=other.beds.values().next().value;
const signature=v=>v.plant.children.map(m=>[m.geometry.type,m.position.toArray(),m.scale.toArray(),m.rotation.z,m.material.color.getHex()]);
assert.deepEqual(signature(first),signature(rabbit.visual));
assert.deepEqual(first.carrot.scale.toArray(),[.38,.35,.38]);
assert.deepEqual(first.carrot.position.toArray(),[0,.16,0]);
assert.equal(first.carrot.material.color.getHex(),0xf28a26);
assert.equal(first.plant.children.length,4);
for(const [stage,alias] of [['empty','empty'],['planted','planted'],['sprout','watered'],['growing','growing'],['mature','ready']]){
 first.setState(stage,'regular');assert.ok(rabbit.setStage(alias));
 const state=v=>[v.root.visible,v.seed.visible,v.wetSoil.visible,v.plant.visible,v.carrot.visible,v.sparkles.visible,v.plant.scale.toArray()];
 assert.deepEqual(state(first),state(rabbit.visual),stage);
 assert.equal(otherBed.visual.root.visible,false,'separate bed state');
}
first.setState('mature','golden');assert.equal(first.carrot.material.color.getHex(),0xffd447);assert.equal(first.sparkles.visible,true);
assert.equal(rabbit.visual.carrot.material.color.getHex(),0xf28a26);assert.equal(rabbit.visual.sparkles.visible,false);
assert.equal(rabbit.setStage('bad'),false);
assert.equal(rabbit.visual.wetSoil.scale.x,2.38*farm.layout.beds[0].width/2.7);
assert.equal(rabbit.visual.wetSoil.scale.z,2.38*farm.layout.beds[0].depth/2.7);
for(const prop of [farm.feeder.group,farm.shop]){
 const models=[];prop.traverse(o=>{if(o.name==='carrot-plant')models.push(o);});
 assert.equal(models.length,prop===farm.shop?3:5);
 for(const plant of models)assert.deepEqual(signature({plant}),signature(rabbit.visual));
}
const resources={seeds:0,water:5,carrots:2,harvested:2,coins:25,totalEarned:0};
const care=createRabbitGameplay({resources,isUnlocked:()=>true});
const sync=()=>farm.setCompostReady(care.getResidents().filter(r=>r.stage==='ready').length);
const marker=farm.compostIndicator;
assert.equal(marker.visible,false);assert.equal(marker.userData.count,0);
assert.ok(care.care('clover'));assert.ok(care.care('mocha'));care.advance(59);assert.ok(sync());assert.equal(marker.visible,false);
care.advance(1);assert.ok(sync());assert.equal(marker.visible,true);assert.equal(marker.userData.count,2);
assert.ok(marker.position.y>3);assert.equal(other.compostIndicator.visible,false);
farm.updateRabbitVisuals(0,'sleep');assert.equal(marker.visible,true);
assert.ok(care.complete('clover'));sync();assert.equal(marker.userData.count,1);assert.equal(marker.visible,true);
assert.ok(care.complete('mocha'));sync();assert.equal(marker.userData.count,0);assert.equal(marker.visible,false);
assert.equal(farm.setCompostReady(7),false);assert.equal(farm.setCompostReady(-1),false);assert.equal(marker.visible,false);
console.log('Shared Farm 01 carrot geometry, growth, gold isolation, feeder and shop props; compost-ready billboard tracks real uncollected care cycles PASS');
