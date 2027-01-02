import {loseGrowth} from './crop-engine.js';
import {createRabbitCare} from './rabbit-care.js';
import {RABBIT_RESIDENTS,RABBIT_CARE} from '../data/rabbit-residents.js';
import {rabbitFarmLayout} from '../world/rabbit-layout.js';
import {plantCrop,waterCrop,advanceCrop,harvestCrop,interactWithCrop} from './crop-engine.js';
import {validCropProgress} from './crop-persistence.js';
import {getCropDefinition} from '../data/crops.js';
const count=n=>Number.isSafeInteger(n)&&n>=0;
const ids=()=>rabbitFarmLayout().beds.map(b=>b.id);
const duration=getCropDefinition('carrot').growthSeconds;
export function validateRabbitSave(data,unlocked=false){
 if(data===undefined)return !unlocked;
 if(!unlocked)return false;
 if(!data||Object.keys(data).length!==5||![data.fed,data.sold,data.harvested,data.care?.completed].every(count)||data.sold>data.care.completed||
 !Array.isArray(data.care?.residents)||data.care.residents.length!==RABBIT_RESIDENTS.length||Object.keys(data.care).length!==2||
 !Array.isArray(data.plots)||data.plots.length!==ids().length)return false;
 const seen=new Set(),residentIds=new Set(RABBIT_RESIDENTS.map(r=>r.id));
 for(const r of data.care.residents){
  if(!r||Object.keys(r).length!==3||!residentIds.has(r.id)||seen.has(r.id)||!Number.isFinite(r.elapsed)||r.elapsed<0)return false;
  if(r.stage==='waiting'?r.elapsed!==0:r.stage==='growing'?r.elapsed>=RABBIT_CARE.cycleSeconds:r.stage==='ready'?r.elapsed!==RABBIT_CARE.cycleSeconds:true)return false;
  seen.add(r.id);
 }
 const consumed=data.care.completed+data.care.residents.filter(r=>r.stage!=='waiting').length;
 if(!count(consumed)||data.fed!==consumed)return false;
 seen.clear();
 for(const p of data.plots){if(!p||Object.keys(p).length!==3||!ids().includes(p.id)||seen.has(p.id)||!validCropProgress(p,duration))return false;seen.add(p.id);}
 return true;
}
export function createRabbitGameplay({resources,isUnlocked,seedCapacity=99}){
 const keys=['seeds','water','carrots','harvested','coins','totalEarned'];
 if(typeof isUnlocked!=='function'||!keys.every(k=>count(resources[k])))throw new TypeError('Invalid shared rabbit resources');
 let fed=0,sold=0,harvested=0,completed=0;
 const inventory={get carrots(){return resources.carrots;},set carrots(v){resources.carrots=v;},get completed(){return completed;},set completed(v){completed=v;}};
 const careEngine=createRabbitCare({inventory,resources,isUnlocked});
 const plots=new Map(ids().map(id=>[id,{stage:'empty',elapsed:0}]));
 const open=()=>isUnlocked()===true,bed=id=>open()?plots.get(id):undefined;
 function care(id){if(!count(fed+1)||!careEngine.care(id))return false;fed++;return true;}
 const complete=id=>careEngine.complete(id);
 function plant(id){if(!count(resources.seeds)||!plantCrop(bed(id),resources.seeds))return false;resources.seeds--;return true;}
 function water(id){if(!count(resources.water)||!waterCrop(bed(id),resources.water))return false;resources.water--;return true;}
 function harvest(id){return harvestCrop(bed(id),()=>{
  if(![resources.carrots+1,resources.harvested+1,harvested+1].every(count))return false;
  resources.carrots++;resources.harvested++;harvested++;if(resources.seeds<seedCapacity)resources.seeds++;return true;
 });}
 function advance(dt){if(!open()||!Number.isFinite(dt)||dt<0)return false;careEngine.advance(dt);for(const p of plots.values())advanceCrop(p,duration,dt);return true;}
 function quote(q){const value=q*RABBIT_CARE.compostSaleValue;return open()&&count(q)&&q>0&&q<=completed-sold&&[value,resources.coins+value,resources.totalEarned+value,sold+q].every(count)?value:0;}
 function sell(q){const value=quote(q);if(!value)return 0;sold+=q;resources.coins+=value;resources.totalEarned+=value;return value;}
 const stock=()=>({fed,completed,sold,compost:completed-sold,harvested});
 const snapshot=()=>({fed,sold,harvested,care:careEngine.snapshot(),plots:[...plots].map(([id,p])=>({id,...p}))});
 function restore(data){
  if(!validateRabbitSave(data,open()))return false;
  if(!data)return fed===0&&sold===0&&harvested===0&&completed===0;
  if(!careEngine.restore(data.care))return false;
  fed=data.fed;sold=data.sold;harvested=data.harvested;
  for(const {id,stage,elapsed} of data.plots)Object.assign(plots.get(id),{stage,elapsed});
  return true;
 }
 function rain(){
  let n=0;
  if(open())for(const p of plots.values())if(waterCrop(p,1))n++;
  return n;
 }
 return Object.freeze({rain,care,complete,plant,water,harvest,advance,quote,sell,stock,snapshot,restore,getResidents:careEngine.getResidents,scorch(id){
  const p=bed(id);if(!loseGrowth(p))return false;
  p.stage='empty';resources.seeds=Math.min(seedCapacity,resources.seeds+1);return true;
 }, getPlot:id=>bed(id)?{id,...bed(id)}:null,interact:id=>interactWithCrop(bed(id)?{id,...bed(id)}:null,{plant,water,harvest})});
}
