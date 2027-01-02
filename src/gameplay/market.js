import {getFarmCrops,getCropDefinition,getCropSeedCost} from '../data/crops.js';
import {BERRY_CROP_DEFINITIONS} from '../data/berry-crops.js';
import {ORCHARD_CROP_DEFINITIONS} from '../data/orchard-crops.js';
import {PUMPKIN_CROP_DEFINITIONS} from '../data/pumpkin-crops.js';
import {TROPICAL_CROP_DEFINITIONS} from '../data/tropical-crops.js';
import {CHICKEN_CARE} from '../data/chicken-residents.js';
import {DUCK_CARE} from '../data/duck-residents.js';
import {RABBIT_CARE} from '../data/rabbit-residents.js';
import {SHEEP_CARE} from '../data/sheep-residents.js';
import {PIG_CARE} from '../data/pig-residents.js';
import {DAIRY_CARE} from '../data/dairy-residents.js';
import {HORSE_CARE} from '../data/horse-residents.js';
import {supplyPrice} from './market-price.js';

const plants=[
 [1,'carrot',[getCropDefinition('carrot')]],[2,'vegetables',getFarmCrops(2)],
 [3,'berry',Object.values(BERRY_CROP_DEFINITIONS)],[4,'orchard',Object.values(ORCHARD_CROP_DEFINITIONS)],
 [5,'pumpkin',Object.values(PUMPKIN_CROP_DEFINITIONS)],[13,'tropical',Object.values(TROPICAL_CROP_DEFINITIONS)]
];
const animals=[
 [6,'chicken','egg',CHICKEN_CARE],[7,'duck','duckEgg',DUCK_CARE],
 [9,'sheep','wool',SHEEP_CARE],[10,'pig','pigCompost',PIG_CARE],
 [11,'dairy','milk',DAIRY_CARE],[12,'horse','horseHair',HORSE_CARE]
];

// Applied only to the proposed unlock save. Loading a save never awards a refill.
export function packStarter(save,id){
 const key={2:'vegetables',3:'berries',4:'orchard',5:'pumpkin',13:'tropical'}[id];
 if(key)for(const stock of Object.values(save[key].inventory))stock.seeds=Math.max(stock.seeds,2);
 const animal=animals.find(a=>a[0]===id);
 if(animal)save[animal[1]].inventory.feed=5;
 if(id===8)save.inventory.seeds=Math.max(save.inventory.seeds,3);
 return save;
}

// Rebuild the catalog at checkout. A display row never carries a trusted price.
export function marketRows(state,owned,mode,local){
 const jefe=mode==='jefe',crate=mode==='crate',rows=[];
 const include=id=>owned.includes(id)&&(!crate||id===local||(local===8&&id===1));
 function add(id,item,amount,value,sell,supply,held,price,buy){
  if(!jefe&&amount>0)rows.push({farm:id,item,amount,value:value*amount,action:'sell',run:()=>sell(amount)});
  if(crate||!supply)return;
  const cost=q=>item==='carrot'&&!jefe?getCropSeedCost(item,q):q*supplyPrice(price,jefe);
  rows.push({farm:id,item:supply,held,action:'buy',cost,run:q=>{
   if(![1,5].includes(q)||held+q>99||state.snapshot().coins<cost(q))return 0;
   return buy(q,jefe)?cost(q):0;
  }});
 }
 for(const [farm,key,crops] of plants){
  if(!include(farm))continue;
  for(const c of crops){
   const id=c.id;
   const engine=farm===3?state.berryEconomy:state[key+'Gameplay'];
   const stock=farm===1?state.snapshot():farm===2?state.vegetableSnapshot().inventory[id]:state[key+'Stock'](id);
   add(farm,id,farm===1?stock.carrots:stock.produce,c.saleValue,
    q=>farm===1?state.sellCarrots(q):farm===2?state.sellVegetables(id,q):engine.transact(id,'sell',q),
    id+'Seed',stock.seeds,c.seedCost,
    (q,deal)=>farm===1?state.buySeeds(q,deal):farm===2?state.buyVegetableSeeds(id,q,deal):engine.transact(id,'buy',q,deal));
  }
 }
 for(const [farm,key,item,rule] of animals){
  if(!include(farm))continue;
  const stock=state[key+'Stock'](),care=state[key+'Gameplay'];
  add(farm,item,stock.produce,rule.eggSaleValue,q=>care.transact('sellProduce',q),
   key+'Feed',stock.feed,rule.feedCost,(q,deal)=>care.transact('buyFeed',q,deal));
 }
 if(include(8))add(8,'rabbitCompost',state.rabbitGameplay.stock().compost,RABBIT_CARE.compostSaleValue,q=>state.rabbitGameplay.sell(q));
 if(include(1))add(1,'goldenCarrot',state.snapshot().goldenCarrots,getCropDefinition('goldenCarrot').saleValue,q=>state.sellGoldenCarrots(q));
 return rows.sort((a,b)=>a.farm-b.farm);
}
