import {applyFarmerStyle} from '../src/world/gardener.js';
import {createPlayerAnimation} from '../src/player/animation.js';
import {createRoute,createQuestTrail} from '../src/world/quest-trail.js';
import {nextTasks,describeQuest,journal} from '../src/ui/quest-guide.js';
import assert from 'node:assert/strict';
import {Scene,PerspectiveCamera} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {createFarmingState,validateAdventureFarming,findInteraction} from '../src/gameplay/farming.js';
import {evaluateExpansion} from '../src/data/progression.js';
import {createAdventureStore,getSaveKeys} from '../src/data/adventure-save.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';
import {resolvePlantedCrop} from '../src/data/crops.js';
import {JUNGLE_CLUES} from '../src/gameplay/jungle-clues.js';
import {validateFinale,BEDS,trophy} from '../src/gameplay/gorilla-finale.js';
import {earnCarrotCredits} from './carrot-funding.mjs';

const plots=['bed'];
for(const roll of [0,.001,.049,.05,.99])assert.equal(resolvePlantedCrop('carrot',()=>roll).id,'carrot');
assert.equal(resolvePlantedCrop('goldenCarrot'),null);
const old=createFarmingState(plots);
old.plant('bed');old.waterPlot('bed');
const legacy=old.exportSave();
Object.assign(legacy.plots[0],{stage:'growing',rarity:'golden',elapsed:30});
Object.assign(legacy.inventory,{goldenHarvested:1,goldenCarrots:1,harvested:1});
assert.ok(old.restoreSave(legacy));
assert.equal(old.exportSave().plots[0].elapsed,10);
assert.equal(old.exportSave().plots[0].rarity,'regular');
old.update(10);assert.ok(old.harvest('bed'));
assert.equal(old.sellGoldenCarrots(1),100);assert.equal(old.sellCarrots(1),10);
assert.equal(old.finale.earned,false);

const scene=new Scene();
const world=createWorldRuntime(scene,{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true,tropicalPreview:true,junglePreview:true,finalePreview:true});
const owned=()=>world.getLoadedFarmIds();
const make=()=>createFarmingState(plots,3,()=>0,{},false,...Array.from({length:13},(_,i)=>()=>owned().includes(i+3)));
const a=make(),memory=createMemoryStorage();
let fail=false;
const validate=data=>validateAdventureFarming(data,plots);
const store=createAdventureStore({storage:{...memory,setItem(k,v){if(fail&&k===getSaveKeys().primary)throw Error('full');memory.setItem(k,v)}},now:()=>1000,validate});
const payload=(farming,unlockedFarms=owned())=>({unlockedFarms,farming,collections:{unseen:[]},player:{x:90,z:60},camera:{mode:'overhead',yaw:0,pitch:0}});
for(let i=2;i<=14;i++)assert.ok(world.commitExpansion(world.prepareExpansion(i),false));
assert.ok(world.navigation.isBlocked(105,60));
assert.ok(!a.finale.meet());
assert.ok(scene.getObjectByName('carrot-recess').position.z<scene.getObjectByName('stone-face').position.z);
assert.ok(scene.getObjectByName('mud-print-face').material.map.isDataTexture);
for(let i=0;i<10;i++)assert.ok(scene.getObjectByName('mud-step-'+i));
assert.ok(!evaluateExpansion(14,{gorillaClues:4},1000).eligible);
assert.ok(!evaluateExpansion(14,{gorillaClues:5},999).eligible);
earnCarrotCredits(a,'bed',2000);
for(const c of JUNGLE_CLUES)assert.ok(a.jungle.inspect(c.id));
const status=evaluateExpansion(14,{gorillaClues:a.jungle.count()},a.snapshot().coins);
assert.ok(status.eligible);assert.ok(a.spendExpansion(status.cost));
const first=payload(a.exportSave({finaleUnlocked:true}),[...owned(),15]);
assert.ok(store.save(first));
const invalid=structuredClone(first);invalid.farming.jungle.found.pop();assert.ok(!validate(invalid));
assert.ok(world.commitExpansion(world.prepareExpansion(15),false));
assert.ok(!world.navigation.isBlocked(105,60));
const farm=world.getLoadedFarm(15);
const queue=[[99,60]],seen=new Set(),reachable=new Set();
for(let i=0;i<queue.length;i++){
 const [x,z]=queue[i],key=x+','+z;
 if(seen.has(key)||x<99||x>132||z<48||z>72||world.navigation.isBlocked(x,z))continue;
 seen.add(key);
 const t=findInteraction(farm.targets,x,z);if(t)reachable.add(t.id);
 for(const [dx,dz] of [[0,.5],[0,-.5],[.5,0],[-.5,0]])queue.push([x+dx,z+dz]);
}
assert.equal(reachable.size,5);
const f=a.finale;
assert.ok(!f.water(BEDS[0]));assert.ok(!f.harvest());
assert.ok(f.meet());assert.ok(!f.meet());
const guide=createQuestTrail(world,farm);
const route=createRoute(world.navigation);
let point={x:120,z:60};
const stages=new Set();
function doTask(id){
 const q=describeQuest(f,a.snapshot().water,world);
 stages.add(f.stage);
 assert.ok(q.ids.includes(id),id+' missing in '+q.ids);
 assert.ok(journal(f,a.snapshot().water,world).includes(q.title));
 const goal=guide.target(id);
 const camera=new PerspectiveCamera();
 const angle=guide.update([id],point,camera);
 if(angle!==null){
  assert.ok(Number.isFinite(angle));
  camera.rotation.y=Math.PI;
  assert.ok(Math.abs(Math.cos(angle-guide.update([id],point,camera))+1)<1e-5);
 }
 const path=route(point,goal,1000);
 for(const step of path)assert.ok(!world.navigation.isBlocked(step.x,step.z));
 point=path.at(-1)??point;
 assert.ok(Math.hypot(goal.x-point.x,goal.z-point.z)<=goal.range,'unreachable '+id);
 assert.equal(guide.update([id],point,camera),null);
 assert.ok(f.act(id));assert.ok(!f.act(id));
 farm.sync(f);
 if(id.startsWith('fix-'))assert.ok(farm.garden.group.getObjectByName(id.slice(4)).getObjectByName('frame').visible);
 if(id.startsWith('plant-'))assert.ok(farm.garden.group.getObjectByName(id.slice(6)).getObjectByName('sprouts').visible);
 assert.ok(store.save(payload(a.exportSave())));
 const b=make();assert.ok(b.restoreSave(store.load().data.farming));
 assert.deepEqual(b.finale.snapshot(),f.snapshot());
}
assert.ok(!f.act('feed'));assert.ok(!f.act('fix-sunrise'));
for(const id of ['snack','feed','coop','shed','orchard','mud',
 'fix-sunrise','fix-blossom','fix-sunset','poppy','cosmos','marigold',
 'plant-sunset','plant-blossom','plant-sunrise'])doTask(id);
const initial=a.snapshot().water;
for(const id of [...BEDS].reverse()){
 assert.ok(!f.harvest());assert.ok(f.water(id));assert.ok(!f.water(id));
 assert.ok(store.save(payload(a.exportSave())));
 const loaded=make();assert.ok(loaded.restoreSave(store.load().data.farming));
 assert.deepEqual(loaded.finale.snapshot(),f.snapshot());
 farm.sync(f);farm.animate(.1,{x:120,z:60});
}
assert.equal(a.snapshot().water,initial-3);
doTask('manure');doTask('fertilize');doTask('seed');
for(let i=1;i<=3;i++){
 if(i===3){
  assert.deepEqual(nextTasks(f,a.snapshot().water),['refill']);
  assert.ok(!f.act('grow3'));assert.ok(a.refillWater());
 }
 doTask('grow'+i);assert.ok(!f.harvest());
 a.update(3);assert.equal(f.wait,5);
 const waitSave=make();assert.ok(waitSave.restoreSave(a.exportSave(),5));
 assert.equal(waitSave.finale.wait,0);
 a.update(5);
}
assert.deepEqual([...stages],[1,2,3,4,5,6]);
assert.equal(f.stage,7);assert.ok(f.ready);
farm.sync(f);
const bed=scene.getObjectByName('Golden carrot bed'),rooted=scene.getObjectByName('Rooted carrot');
assert.ok(rooted.visible);
for(const obj of [bed,rooted,...bed.children]){
 const p=obj.getWorldPosition(obj.position.clone());
 for(const [x,z] of [[120,65],[110,57],[120,53],[128,58]]){
  farm.animate(.05,{x,z});
  assert.ok(p.distanceTo(obj.getWorldPosition(p.clone()))<1e-6);
 }
}
const before=a.exportSave();
fail=true;assert.ok(f.harvest());assert.ok(!store.save(payload(a.exportSave())));
assert.ok(a.restoreSave(before));assert.ok(!f.earned);fail=false;
assert.ok(f.harvest());assert.ok(!f.harvest());
farm.sync(f);farm.animate(.1,{x:120,z:60});
const prize=scene.getObjectByName(trophy.name);
assert.ok(prize.visible);
const position=()=>prize.getWorldPosition(prize.position.clone());
const start=position();
for(let i=0;i<10;i++)farm.animate(.1,{x:120,z:60});
assert.ok(position().y>start.y+1.5&&position().z>57.5);
assert.ok(BEDS.every(id=>reachable.has(id)));
createPlayerAnimation(world.player,world.avatar);
applyFarmerStyle(world.player,'daisy');
farm.startPull(world.avatar);
assert.ok(farm.harvest.kid.getObjectByName('Hat daisy').visible);
const clip=farm.harvest;
assert.ok(clip.active);
let peak=0,frames=0;
while(clip.active&&frames++<400){
 clip.update(1/60);
 peak=Math.max(peak,clip.carrot.position.y);
 clip.render({render(s,camera){
  assert.ok(clip.kid.position.x-clip.ape.position.x>=4.2);
  if(frames>=42&&frames<176){
   const inStage=obj=>clip.stage.worldToLocal(obj.getWorldPosition(obj.position.clone()));
   const left=inStage(clip.apeGrip),right=inStage(clip.kidGrip);
   assert.ok(Math.abs(left.y-right.y)<.001&&Math.abs(left.y-clip.carrot.position.y-1.08)<.001);
   assert.ok(left.x>clip.ape.position.x&&right.x<clip.kid.position.x);
   assert.ok(left.x<-.65&&right.x>.65&&right.x-left.x>1.5);
   for(const {leaf,hand} of clip.handles){
    const end=leaf.localToWorld(leaf.position.clone().set(0,.5,0));
    assert.ok(end.distanceTo(hand.getWorldPosition(end.clone()))<.001);
   }
   assert.ok(Math.abs(clip.kid.position.y)<.001&&Math.abs(clip.ape.position.y)<.001);
  }
  const tip=clip.stage.localToWorld(clip.carrot.position.clone());
  tip.y+=1.75;camera.updateMatrixWorld();
  assert.ok(Math.abs(tip.project(camera).y)<1,'carrot above frame');
  assert.ok(!world.player.visible&&clip.stage.visible&&camera.isPerspectiveCamera);
  clip.stage.updateMatrixWorld(true);
  clip.stage.traverse(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)));
 }},scene,world.player,frames%2?16/9:9/16);
 assert.ok(world.player.visible&&!clip.stage.visible);
}
assert.ok(peak>2.5&&frames>300&&!clip.active);
assert.ok(store.save(payload(a.exportSave())));
const b=make();assert.ok(b.restoreSave(store.load().data.farming));
assert.ok(b.finale.earned);assert.ok(!b.finale.harvest());assert.equal(b.sellGoldenCarrots(1),0);
for(const watered of [[],['fake'],[BEDS[0],BEDS[0],BEDS[0]]])assert.ok(!validateFinale({met:true,earned:true,watered},true));
const prior=a.exportSave();
prior.finale={met:true,watered:BEDS,earned:true};
assert.ok(b.restoreSave(prior));assert.ok(b.finale.earned);assert.ok(!b.finale.harvest());
prior.finale={met:true,watered:['sunrise'],earned:false};
assert.ok(b.restoreSave(prior));assert.equal(b.finale.count,1);assert.ok(!b.finale.ready);
assert.ok(!validateFinale({version:2,done:['meet','pull'],wait:0,snack:true},true));
// Offer real fruit. No sale, no duplicate debit, no false harvest or coin credit.
const fresh=make();
earnCarrotCredits(fresh,'bed',100);
for(const c of JUNGLE_CLUES)fresh.jungle.inspect(c.id);
const fruit=fresh.tropicalGameplay;
assert.equal(fruit.transact('banana','buy'),80);
const tree='farm-13-plot-1';
assert.ok(fruit.plant(tree));assert.ok(fruit.water(tree));fresh.update(160);
assert.ok(fruit.harvest(tree));assert.ok(fresh.finale.meet());
const coins=fresh.snapshot().coins,stock=fresh.exportSave();
assert.ok(fresh.finale.act('feed'));assert.equal(fresh.snapshot().coins,coins);
assert.equal(fresh.tropicalStock('banana').produce,2);
assert.ok(validate(payload(fresh.exportSave())));
assert.ok(b.restoreSave(fresh.exportSave()));
assert.equal(b.tropicalGameplay.transact('banana','sell',2),40);
assert.ok(validate(payload(b.exportSave())));
assert.ok(b.restoreSave(stock));assert.equal(b.tropicalStock('banana').produce,4);
assert.ok(b.finale.act('feed'));
const badGift=b.exportSave();
delete badGift.tropical.inventory.banana.donated;
badGift.tropical.inventory.banana.produce+=2;
assert.ok(!validate(payload(badGift)));
assert.ok(!b.restoreSave(badGift));
assert.ok(!validateFinale({version:2,done:['meet','feed','coop','coop'],snack:true,wait:0},true));
assert.ok(!validateFinale({version:2,done:['meet'],snack:true,wait:6},true));
console.log('PASS all seven stages, both banana routes, navigation, recovery, growth, shared pull, framing and legacy saves');
