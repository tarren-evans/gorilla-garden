import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createWorldRuntime} from '../src/world/runtime.js';
import {lane,bridgeX,hill,homeX,homeZ,homeSolids,kennelSites} from '../src/world/homestead-layout.js';
import {createRoute} from '../src/world/quest-trail.js';
import {createAdventureStore} from '../src/data/adventure-save.js';
import {createMemoryStorage} from '../src/data/developer-mode.js';
import {createFarmingState,validateAdventureFarming,VEGETABLE_PLOTS} from '../src/gameplay/farming.js';

const w=createWorldRuntime(new Scene(),{sheepPreview:true,pigPreview:true,dairyPreview:true,horsePreview:true,tropicalPreview:true,junglePreview:true,finalePreview:true});
const nav=w.navigation;
function walk(x,z,a,b){
 const p=nav.move(x,z,a-x,b-z);
 assert.ok(Math.hypot(p.x-a,p.z-b)<.001,JSON.stringify({x,z,a,b,p}));
}
function visit(){
 walk(6.9,-4,6.9,-7.6);
 walk(6.9,-7.6,bridgeX,-9.5);
 walk(bridgeX,-9.5,bridgeX,-22);
 function traverse(points){
  let p=points[0];
  for(const q of points){
   walk(p.x,p.z,q.x,q.z);
   for(const side of [-1,1])assert.ok(nav.isBlocked(q.x+side*q.dx*1.75,q.z+side*q.dz*1.75));
   p=q;
  }
 }
 traverse(lane);
 walk(homeX,-40,homeX,homeZ+1.5);
 for(const [x,z] of kennelSites){
  walk(homeX,homeZ+2.6,homeX+x,homeZ+2.6);
  assert.ok(nav.isBlocked(homeX+x,homeZ+z));
 }
 walk(homeX,homeZ+1.5,homeX,-40);
 traverse(lane.slice().reverse());
 walk(bridgeX,-22,bridgeX,-9.5);
 for(let z=-22;z<-12;z+=.25){
  assert.ok(!nav.isBlocked(bridgeX,z));
  for(const side of [-1,1])assert.ok(nav.isBlocked(bridgeX+side*1.65,z));
 }
 for(const o of homeSolids)assert.ok(nav.isBlocked((o.minX+o.maxX)/2,(o.minZ+o.maxZ)/2));
 const path=createRoute(nav)({x:homeX,z:homeZ+2},{x:bridgeX,z:-7,range:1.5},300);
 assert.ok(path.length>140&&path.at(-1).z>-9);
}
visit();
assert.deepEqual(w.getLoadedFarmIds(),[1]);
assert.ok(nav.isBlocked(15,0));
const ids=w.firstFarm.garden.plots.map(p=>p.id);
const farming=createFarmingState(ids,3,Math.random,VEGETABLE_PLOTS).exportSave();
const store=createAdventureStore({storage:createMemoryStorage(),validate:p=>validateAdventureFarming(p,ids)});
for(const player of [{x:bridgeX,z:-18},{x:homeX,z:-46},{x:lane[150].x,z:lane[150].z}] ){
 assert.ok(store.save({unlockedFarms:[1],farming,collections:{unseen:[]},player,camera:{mode:'overhead',yaw:0,pitch:0}}));
 const restored=store.load().data.player;
 w.player.position.set(restored.x,.1,restored.z);
 w.update(.02);
 if(player.x===homeX)assert.equal(w.player.position.y,hill+.1);
 assert.ok(w.isAtHome()&&!nav.isBlocked(restored.x,restored.z));
}
let stacks=0;
for(let id=2;id<=15;id++){
 assert.ok(w.commitExpansion(w.prepareExpansion(id),false));
 const f=w.getLoadedFarm(id);
 const bales=f.garden.group.getObjectByName('Stacked hay');
 if(!bales)continue;
 const sites=f.obstacles.filter(o=>o.id.startsWith('hay-stack-'));
 assert.equal(sites.length*3,bales.count);
 stacks+=sites.length;
 for(const site of sites){
  assert.ok(nav.isBlocked((site.minX+site.maxX)/2,(site.minZ+site.maxZ)/2));
  for(const other of f.layout.obstacles)assert.ok(site.minX>=other.maxX||site.maxX<=other.minX||site.minZ>=other.maxZ||site.maxZ<=other.minZ);
 }
}
assert.equal(stacks,9);
visit();
console.log('PASS two-way bridge, gated farms, yard and bridge saves, quest route and 27 stacked bales');
