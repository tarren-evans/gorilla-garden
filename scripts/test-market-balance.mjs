import assert from 'node:assert/strict';
import {createMarket} from '../src/ui/market.js';
import {itemIconMarkup} from '../src/ui/item-icons.js';
import {createFarmingState} from '../src/gameplay/farming.js';
const state=createFarmingState([1],15,()=>.99);
const elements={};
const panel={setAttribute(){},showModal(){this.open=true;},close(){this.open=false;},
 querySelector(key){return elements[key]??={setAttribute(k,v){this[k]=v;}};}};
globalThis.document={createElement:()=>panel};
const market=createMarket({app:{append(){}},state,world:{getLoadedFarmIds:()=>[1]},
 near:()=>true,persist:f=>f(),progress:()=>({alreadyUnlocked:true}),fact:()=>'',onChange(){}});
const click=dataset=>panel.onclick({target:{closest:()=>({dataset})}});
function check(){
 const n=state.snapshot().coins;
 assert(panel.innerHTML.includes(itemIconMarkup('credits')+'<span aria-hidden="true">&times;</span><span data-credit-count>'));
 assert.equal(elements['[data-credit-count]'].textContent,String(n));
 assert.equal(elements['.market-balance']['aria-label'],n+' CamCam Credits');
 return n;
}
market.open('store',1);
const start=check();assert.equal(elements.h2.textContent,'General Store');
click({item:'carrotSeed',q:'1'});const after=check();assert(after<start);
state.plant(1);state.waterPlot(1);state.update(240);state.harvest(1);
click({cmd:'sell'});click({item:'carrot',q:String(state.snapshot().carrots)});
assert(check()>after);
market.close();
for(const mode of ['jefe','crate']){market.open(mode,1);check();market.close();}
console.log('PASS CamCam Credits icon, multiplier and updated balance after purchase, sale and reopening');
