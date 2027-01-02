import {supplyPrice} from './market-price.js';
// Shared, renderer-independent care cycle. Residents are permanent; a missed cycle never removes one.
// Shared strict persistence; locked farms must not contain animal state.
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const positive=n=>valid(n)&&n>0;
const stockValid=(s,cap)=>!!s&&[s.feed,s.produce,s.collected,s.sold].every(valid)&&
    s.feed<=cap&&s.produce===s.collected-s.sold;

export function validateAnimalSave(data,{residents,settings,unlocked}){
    if(!unlocked)return data===undefined;
    if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length!==2||
        !stockValid(data.inventory,settings.feedCapacity)||Object.keys(data.inventory).length!==4||
        !Array.isArray(data.residents)||data.residents.length!==residents.length)return false;
    if(data.inventory.collected%settings.yieldPerCycle!==0)return false;
    const ids=new Set(residents.map(r=>r.id)),seen=new Set();
    for(const r of data.residents){
        if(!r||Object.keys(r).length!==3||!ids.has(r.id)||seen.has(r.id)||!Number.isFinite(r.elapsed)||r.elapsed<0)return false;
        seen.add(r.id);
        if(r.stage==='waiting'?r.elapsed!==0:r.stage==='growing'?r.elapsed>=settings.cycleSeconds:r.stage==='ready'?r.elapsed!==settings.cycleSeconds:true)return false;
    }
    return seen.size===ids.size;
}

export function createAnimalCare({residents,settings,inventory,resources,isUnlocked}) {
    const {feedCost,feedPerCycle,waterPerCycle,cycleSeconds,yieldPerCycle,eggSaleValue,feedCapacity}=settings;
    if(![feedCost,feedPerCycle,waterPerCycle,cycleSeconds,yieldPerCycle,eggSaleValue,feedCapacity].every(positive)||
        feedPerCycle>feedCapacity||typeof isUnlocked!=='function'||!stockValid(inventory,feedCapacity))
        throw new TypeError('Invalid animal care policy or inventory');
    if(!Array.isArray(residents)||residents.length===0)throw new TypeError('No residents');
    const states=new Map();
    for(const resident of residents){
        if(typeof resident.id!=='string'||!resident.id||resident.permanent!==true||states.has(resident.id))
            throw new TypeError('Invalid permanent resident');
        states.set(resident.id,{id:resident.id,stage:'waiting',elapsed:0});
    }
    const unlocked=()=>isUnlocked()===true;
    const accessible=id=>unlocked()?states.get(id):undefined;
    const ledgerValid=()=>[resources.coins,resources.water,resources.totalSpent,resources.totalEarned].every(valid);
    function care(id){
        const s=accessible(id);
        if(!s||s.stage!=='waiting'||!stockValid(inventory,feedCapacity)||!ledgerValid()||
            inventory.feed<feedPerCycle||resources.water<waterPerCycle)return false;
        inventory.feed-=feedPerCycle;resources.water-=waterPerCycle;
        s.stage='growing';s.elapsed=0;return true;
    }
    function advance(seconds){
        if(!unlocked()||!Number.isFinite(seconds)||seconds<0)return false;
        for(const state of states.values())if(state.stage==='growing'){
            state.elapsed+=Math.min(seconds,cycleSeconds-state.elapsed);
            if(state.elapsed>=cycleSeconds){state.elapsed=cycleSeconds;state.stage='ready';}
        }
        return true;
    }
    function collect(id){
        const s=accessible(id);
        if(!s||s.stage!=='ready'||!stockValid(inventory,feedCapacity)||
            !valid(inventory.produce+yieldPerCycle)||!valid(inventory.collected+yieldPerCycle))return false;
        inventory.produce+=yieldPerCycle;inventory.collected+=yieldPerCycle;
        s.stage='waiting';s.elapsed=0;return true;
    }
    function quote(action,quantity=1,jefe=false){
        if(!unlocked()||!positive(quantity)||!['buyFeed','sellProduce'].includes(action)||
            !stockValid(inventory,feedCapacity)||!ledgerValid())return 0;
        const value=quantity*(action==='buyFeed'?supplyPrice(feedCost,jefe):eggSaleValue);
        if(!positive(value))return 0;
        if(action==='buyFeed')return quantity<=feedCapacity-inventory.feed&&resources.coins>=value&&valid(resources.totalSpent+value)?value:0;
        return quantity<=inventory.produce&&valid(inventory.sold+quantity)&&
            valid(resources.coins+value)&&valid(resources.totalEarned+value)?value:0;
    }
    function transact(action,quantity=1,jefe=false){
        const value=quote(action,quantity,jefe);if(!value)return 0;
        if(action==='buyFeed'){inventory.feed+=quantity;resources.coins-=value;resources.totalSpent+=value;}
        else{inventory.produce-=quantity;inventory.sold+=quantity;resources.coins+=value;resources.totalEarned+=value;}
        return value;
    }
    const getResident=id=>{const s=accessible(id);return s?Object.freeze({...s}):null;};
    const getResidents=()=>unlocked()?Array.from(states.values(),s=>Object.freeze({...s})):[];
    // Snapshot includes the initial empty flock for save-before-world-commit ownership purchase.
    const snapshot=()=>({inventory:{...inventory},residents:Array.from(states.values(),s=>({...s}))});
    function restore(data){
        if(!validateAnimalSave(data,{residents,settings,unlocked:unlocked()}))return false;
        Object.assign(inventory,data?.inventory??{feed:0,produce:0,collected:0,sold:0});
        if(data)for(const r of data.residents)Object.assign(states.get(r.id),r);
        else for(const s of states.values())Object.assign(s,{stage:'waiting',elapsed:0});
        return true;
    }
    return Object.freeze({care,advance,collect,quote,transact,getResident,getResidents,snapshot,restore});
}
