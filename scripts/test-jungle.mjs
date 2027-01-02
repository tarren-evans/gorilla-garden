import {earnCarrotCredits} from './carrot-funding.mjs';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {createFarmingState,validateAdventureFarming,findInteraction} from '../src/gameplay/farming.js';
import {JUNGLE_CLUES,validateJungleSave} from '../src/gameplay/jungle-clues.js';
import {evaluateExpansion} from '../src/data/progression.js';
import {jungleUnlockMarkup,createTropicalShopServices} from '../src/ui/tropical-shop.js';
import {createAdventureStore,getSaveKeys} from '../src/data/adventure-save.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';

const scene=new Scene();
const w=createWorldRuntime(scene,{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true,tropicalPreview:true,junglePreview:true});
const owned=()=>w.getLoadedFarmIds();
const unlock=id=>assert.ok(w.commitExpansion(w.prepareExpansion(id),false));
for(let id=2;id<=12;id++){
 assert.equal(w.prepareExpansion(14),null);unlock(id);
}
assert.ok(w.navigation.isBlocked(60,45));
assert.ok(w.navigation.isBlocked(75,60));
const plots=['bed'],make=()=>createFarmingState(plots,3,()=>0,{},false,...Array.from({length:12},(_,i)=>()=>owned().includes(i+3)));
const a=make(),memory=createMemoryStorage();
let fail=false;
const store=createAdventureStore({storage:{...memory,setItem(k,v){if(fail&&k===getSaveKeys().primary)throw Error('full');memory.setItem(k,v)}},now:()=>1000,validate:data=>validateAdventureFarming(data,plots)});
const payload=(farming,unlockedFarms=owned())=>({unlockedFarms,farming,collections:{unseen:[]},player:{x:60,z:66.6},camera:{mode:'overhead',yaw:0,pitch:0}});
function walk(x,z,x2,z2){
 const p=w.navigation.move(x,z,x2-x,z2-z);
 assert.ok(Math.hypot(p.x-x2,p.z-z2)<.01,JSON.stringify({x,z,x2,z2,p}));
}
unlock(13);
walk(60,30,60,60);walk(60,60,60,30);
assert.ok(w.navigation.isBlocked(75,60));
const tropical=w.getLoadedFarm(13);
assert.ok(tropical.shop.position.z>0);
assert.ok(!w.navigation.isBlocked(60,66.6));
assert.ok(!a.jungle.inspect('nest'));
earnCarrotCredits(a,'bed',1500);
const service=createTropicalShopServices(a.tropicalGameplay,()=>true);
assert.equal(service.transact('buy','banana',60,66.6),80);
const tree=tropical.garden.plots[1].id;
assert.ok(a.tropicalGameplay.plant(tree));
for(let i=0;i<10;i++){
 a.refillWater();assert.ok(a.tropicalGameplay.water(tree));a.update(150);
 assert.ok(a.tropicalGameplay.harvest(tree));assert.equal(a.tropicalGameplay.transact('banana','sell',4),80);
}
assert.equal(a.tropicalCounts()['crop:banana'],40);
for(const [tropicalFruit,coins,eligible] of [[39,950,false],[40,949,false],[40,950,true]]){
 const status=evaluateExpansion(13,{tropicalFruit},coins,true,false);
 assert.equal(status.eligible,eligible);
 assert.equal(jungleUnlockMarkup(status).includes('data-jungle-unlock disabled'),!eligible);
}
const legacy=a.exportSave(),coins=a.snapshot().coins;
assert.ok(store.save(payload(legacy)));
const prepared=w.prepareExpansion(14);
for(fail of [true,false]){
 assert.ok(a.spendExpansion(950));
 const candidate=a.exportSave({jungleUnlocked:true});
 assert.equal(validateAdventureFarming(payload(candidate),plots),false);
 assert.equal(store.save(payload(candidate,[...owned(),14])),!fail);
 if(fail){assert.ok(a.restoreSave(legacy));assert.deepEqual(a.exportSave(),legacy);assert.deepEqual(store.load().data.farming,legacy);}
}
assert.ok(w.commitExpansion(prepared,true));
assert.ok(w.navigation.isBlocked(75,60));
for(let i=0;i<25;i++)w.update(.1);
walk(60,60,90,60);walk(90,60,60,60);
assert.ok(w.navigation.isBlocked(90,45));
assert.equal(w.prepareExpansion(15),null);
assert.ok(w.navigation.isBlocked(105,60));
const farm=w.getLoadedFarm(14);
assert.equal(farm.markers.size,5);
const targets=JUNGLE_CLUES.map(c=>({id:c.id,x:c.x+90,z:c.z+60,range:2.35}));
// Check actual walkable approaches from the entrance in half-unit steps.
const queue=[[79,60]],seen=new Set(),reachable=new Set();
for(let i=0;i<queue.length;i++){
 const [x,z]=queue[i],key=x+','+z;
 if(seen.has(key)||x<78||x>102||z<48||z>72||w.navigation.isBlocked(x,z))continue;
 seen.add(key);
 const t=findInteraction(targets,x,z);if(t)reachable.add(t.id);
 for(const [dx,dz] of [[0,.5],[0,-.5],[.5,0],[-.5,0]])queue.push([x+dx,z+dz]);
}
assert.equal(reachable.size,5);
assert.ok(seen.has('82,58'));
assert.equal(a.jungle.inspect('unknown'),false);
for(const [i,id] of ['nest','prints','carrot','peel','hand'].entries()){
 const before=a.exportSave();
 assert.ok(a.jungle.inspect(id));
 assert.ok(!a.jungle.inspect(id));
 fail=true;assert.ok(!store.save(payload(a.exportSave())));fail=false;
 assert.ok(a.restoreSave(before));assert.equal(a.jungle.count(),i);
 assert.ok(a.jungle.inspect(id));assert.ok(store.save(payload(a.exportSave())));
 const b=make();assert.ok(b.restoreSave(store.load().data.farming));assert.equal(b.jungle.count(),i+1);
 farm.updateClues(b.jungle);farm.animate(.1,{x:90,z:60});
 assert.equal(farm.markers.get(id).check.visible,true);
 assert.equal(farm.markers.get(id).star.visible,false);
 assert.equal(b.snapshot().coins,coins-950+(i+1)*200);
 assert.ok(!b.jungle.inspect(id));
 assert.deepEqual(b.exportSave(),a.exportSave());
 const old=structuredClone(b.exportSave());
 delete old.jungle.paid;
 old.inventory.coins-=(i+1)*200;
 old.inventory.totalEarned-=(i+1)*200;
 const overflow=structuredClone(old);
 overflow.inventory.coins+=Number.MAX_SAFE_INTEGER-overflow.inventory.totalEarned-50;
 overflow.inventory.totalEarned=Number.MAX_SAFE_INTEGER-50;
 assert.ok(!b.restoreSave(overflow));
 assert.deepEqual(b.exportSave(),a.exportSave());
 assert.ok(b.restoreSave(old));
 assert.deepEqual(b.exportSave(),a.exportSave());
 assert.ok(b.restoreSave(b.exportSave()));
 assert.deepEqual(b.exportSave(),a.exportSave());
}
assert.equal(a.jungle.next(),undefined);
for(const bad of [null,{},[],{found:['other']},{found:['nest','nest']},{found:[],coins:45},{found:['peel'],paid:0},{found:[],paid:1}])assert.ok(!validateJungleSave(bad,true));
const bridges=[];
scene.traverse(m=>{if(!m.userData.walkway&&m.material?.map?.name==='garden-path')bridges.push(m.parent.name);});
assert.equal(bridges.length,16);
assert.ok(bridges.every(name=>/^Farm [0-9]+-[0-9]+ Connection$/.test(name)));
assert.ok(bridges.includes('Farm 8-13 Connection'));
console.log('PASS all 16 fenced crossings, both new routes, 5 reachable clues, journal restore, duplicate rejection and rollback');
