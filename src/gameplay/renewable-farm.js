import {loseGrowth} from './crop-engine.js';
import {supplyPrice} from './market-price.js';
import { validCropProgress } from './crop-persistence.js';
import { interactWithCrop, plantCrop, advanceCrop, harvestCrop } from './crop-engine.js';
import { createRenewablePlot, plantRenewable, waterRenewable, advanceRenewable, harvestRenewable } from './renewable-crop.js';

const valid = n => Number.isSafeInteger(n) && n >= 0;
const positive = n => valid(n) && n > 0;
const validStock = s => !!s && [s.seeds,s.produce,s.harvested,s.sold].every(valid)
    && (s.donated===undefined||s.donated===2)
    && s.produce === s.harvested - s.sold - (s.donated??0);

// A complete owned-farm snapshot is required; locked farms cannot carry fruit state.
export function validateCropFarmSave(data,{crops,plots,unlocked,seedCapacity=99}) {
    if (!unlocked) return data === undefined;
    if (!data || !data.inventory || typeof data.inventory !== 'object' || Array.isArray(data.inventory) ||
        !Array.isArray(data.plots) || data.plots.length !== plots.length ||
        Object.keys(data.inventory).length !== Object.keys(crops).length) return false;
    const specs=new Map(plots.map(p=>[p.id,p.cropType])), seen=new Set();
    const established=Object.fromEntries(Object.keys(crops).map(id=>[id,0]));
    for (const [id,c] of Object.entries(crops)) {
        const v=data.inventory[id];
        if (!Object.hasOwn(data.inventory,id) || !validStock(v) || (v.donated!==undefined&&id!=='banana') || v.seeds>seedCapacity ||
            v.harvested%c.yieldPerHarvest!==0) return false;
    }
    for (const p of data.plots) {
        if (!p || !specs.has(p.id) || seen.has(p.id) || p.cropType!==specs.get(p.id) || typeof p.established!=='boolean') return false;
        seen.add(p.id);
        const c=crops[p.cropType];
        if (p.stage==='empty' ? p.cropId!==null || p.established : p.cropId!==c.id) return false;
        if (c.renewable!==true && p.established) return false;
        if (!validCropProgress(p,p.established?c.regrowthSeconds:c.growthSeconds)) return false;
        if (p.established) established[c.id]++;
    }
    return Object.entries(crops).every(([id,c])=>{
        const count=data.inventory[id].harvested/c.yieldPerHarvest;
        return c.renewable===false ? established[id]===0 : count>=established[id] && (count===0)===(established[id]===0);
    });
}

// Compatibility API: existing orchard/berry callers retain the renewable-only contract.
export function validateRenewableSave(data,options) {
    return Object.values(options.crops).every(c=>c.renewable===true) && validateCropFarmSave(data,options);
}
export function createRenewableFarm(options) {
    if (!Object.values(options.crops).every(c=>c.renewable===true)) throw new TypeError('Invalid renewable definition');
    return createCropFarm(options);
}

// Shared annual/perennial adapter. Inventory and ledger are owned by the caller.
// The existing crop-engine still controls all stage transitions.
export function createCropFarm({ crops, plots, inventory, resources, isUnlocked, seedCapacity = 99 }) {
    if (!positive(seedCapacity) || typeof isUnlocked !== 'function') throw new TypeError('Invalid farm policy');
    const beds = new Map();
    for (const [id,c] of Object.entries(crops)) {
        if (c.id !== id || typeof c.renewable !== 'boolean' || c.waterPerCycle !== 1 ||
            ![c.seedCost,c.saleValue,c.yieldPerHarvest,c.growthSeconds].every(positive) ||
            (c.renewable && !positive(c.regrowthSeconds)))
            throw new TypeError('Invalid renewable definition: ' + id);
        if (!Object.hasOwn(inventory,id) || !validStock(inventory[id]) || inventory[id].seeds > seedCapacity)
            throw new TypeError('Invalid initial inventory: ' + id);
    }
    for (const spec of plots) {
        if (!spec.id || beds.has(spec.id) || !Object.hasOwn(crops,spec.cropType))
            throw new TypeError('Invalid renewable plot: ' + spec.id);
        beds.set(spec.id,{crop:crops[spec.cropType],plot:createRenewablePlot(spec.id)});
    }
    const unlocked = () => isUnlocked() === true;
    const access = id => unlocked() ? beds.get(id) : undefined;
    function plant(id) {
        const b = access(id); if (!b) return false;
        const s = inventory[b.crop.id];
        if (!validStock(s) || s.seeds > seedCapacity) return false;
        const planted=b.crop.renewable ? plantRenewable(b.plot,b.crop,s.seeds) :
            plantCrop(b.plot,s.seeds,p=>{p.cropId=b.crop.id;p.established=false;});
        if (!planted) return false;
        s.seeds--;
        return true;
    }
    function water(id) {
        const b = access(id);
        if (!b || !valid(resources.water) || !waterRenewable(b.plot,resources.water)) return false;
        resources.water--;
        return true;
    }
    function harvest(id) {
        const b = access(id); if (!b) return false;
        const s = inventory[b.crop.id], qty = b.crop.yieldPerHarvest;
        const collect=() => {
            if (!validStock(s) || !valid(s.produce+qty) || !valid(s.harvested+qty)) return false;
            s.produce += qty; s.harvested += qty;
            if(!b.crop.renewable && s.seeds<seedCapacity)s.seeds++;
            return true;
        };
        return b.crop.renewable ? harvestRenewable(b.plot,collect) :
            harvestCrop(b.plot,collect,p=>{p.cropId=null;p.established=false;});
    }
    function quote(id,action,quantity = 1,jefe=false) {
        if (!unlocked() || !Object.hasOwn(crops,id) || !positive(quantity) ||
            !['buy','sell'].includes(action)) return 0;
        const s = inventory[id], c = crops[id];
        if (!validStock(s) || s.seeds > seedCapacity ||
            ![resources.coins,resources.totalSpent,resources.totalEarned].every(valid)) return 0;
        const value = quantity * (action === 'buy' ?supplyPrice(c.seedCost,jefe): c.saleValue);
        if (!positive(value)) return 0;
        if (action === 'buy') {
            return resources.coins >= value && quantity <= seedCapacity-s.seeds &&
                valid(resources.totalSpent+value) ? value : 0;
        }
        return s.produce >= quantity && valid(s.sold+quantity) &&
            valid(resources.coins+value) && valid(resources.totalEarned+value) ? value : 0;
    }
    function transact(id,action,quantity = 1,jefe=false) {
        const value=quote(id,action,quantity,jefe);
        if (!value) return 0;
        const s = inventory[id];
        if (action === 'buy') {
            s.seeds += quantity; resources.coins -= value; resources.totalSpent += value;
        } else {
            s.produce -= quantity; s.sold += quantity;
            resources.coins += value; resources.totalEarned += value;
        }
        return value;
    }
    return Object.freeze({
        plant,water,harvest,quote,transact,
        restore(data) {
            if (!validateCropFarmSave(data,{crops,plots,unlocked:unlocked(),seedCapacity})) return false;
            for (const id of Object.keys(crops)) {
                const source=data?.inventory[id] ?? {seeds:0,produce:0,harvested:0,sold:0};
                if(source.donated)inventory[id].donated=source.donated;
                else delete inventory[id].donated;
                for (const key of ['seeds','produce','harvested','sold']) inventory[id][key]=source[key];
            }
            for (const [id,b] of beds) {
                const p=data?.plots.find(item=>item.id===id) ?? createRenewablePlot(id);
                Object.assign(b.plot,{cropId:p.cropId,stage:p.stage,elapsed:p.elapsed,established:p.established});
            }
            return true;
        },
        interact(id) { return interactWithCrop(access(id)?.plot,{plant,water,harvest}); },
        rain(skip=()=>false) {
            let count=0;
            if(unlocked())for(const b of beds.values())if(!skip(b.plot.id)&&waterRenewable(b.plot,1))count++;
            return count;
        },
        advance(delta) {
            if (unlocked()) for (const b of beds.values()) {
                if (b.crop.renewable) advanceRenewable(b.plot,b.crop,delta);
                else if (b.plot.cropId===b.crop.id) advanceCrop(b.plot,b.crop.growthSeconds,delta);
            }
        },
        scorch(id){
            const b=access(id);
            if(!loseGrowth(b?.plot))return false;
            if(!b.crop.renewable){
                Object.assign(b.plot,createRenewablePlot(id));
                const stock=inventory[b.crop.id];
                stock.seeds=Math.min(seedCapacity,stock.seeds+1);
            }
            return true;
        }, getPlot(id) { const b=beds.get(id); return b ? {...b.plot,cropType:b.crop.id} : null; },
        snapshot() { return [...beds.values()].map(b=>({...b.plot,cropType:b.crop.id})); },
        offers() { return Object.values(crops).map(c=>({...c,...inventory[c.id],canBuy:!!quote(c.id,'buy'),canSell:!!quote(c.id,'sell')})); }
    });
}
