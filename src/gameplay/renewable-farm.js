import { validCropProgress } from './crop-persistence.js';
import { interactWithCrop } from './crop-engine.js';
import { createRenewablePlot, plantRenewable, waterRenewable, advanceRenewable, harvestRenewable } from './renewable-crop.js';

const valid = n => Number.isSafeInteger(n) && n >= 0;
const positive = n => valid(n) && n > 0;
const validStock = s => !!s && [s.seeds,s.produce,s.harvested,s.sold].every(valid)
    && s.produce === s.harvested - s.sold;

// A complete owned-farm snapshot is required; locked farms cannot carry fruit state.
export function validateRenewableSave(data,{crops,plots,unlocked,seedCapacity=99}) {
    if (!unlocked) return data === undefined;
    if (!data || !data.inventory || typeof data.inventory !== 'object' || Array.isArray(data.inventory) ||
        !Array.isArray(data.plots) || data.plots.length !== plots.length ||
        Object.keys(data.inventory).length !== Object.keys(crops).length) return false;
    const specs=new Map(plots.map(p=>[p.id,p.cropType])), seen=new Set();
    const established=Object.fromEntries(Object.keys(crops).map(id=>[id,0]));
    for (const [id,c] of Object.entries(crops)) {
        const v=data.inventory[id];
        if (!Object.hasOwn(data.inventory,id) || !validStock(v) || v.seeds>seedCapacity ||
            v.harvested%c.yieldPerHarvest!==0) return false;
    }
    for (const p of data.plots) {
        if (!p || !specs.has(p.id) || seen.has(p.id) || p.cropType!==specs.get(p.id) || typeof p.established!=='boolean') return false;
        seen.add(p.id);
        const c=crops[p.cropType];
        if (p.stage==='empty' ? p.cropId!==null || p.established : p.cropId!==c.id) return false;
        if (!validCropProgress(p,p.established?c.regrowthSeconds:c.growthSeconds)) return false;
        if (p.established) established[c.id]++;
    }
    return Object.entries(crops).every(([id,c])=>{
        const count=data.inventory[id].harvested/c.yieldPerHarvest;
        return count>=established[id] && (count===0)===(established[id]===0);
    });
}

// Generic perennial adapter. Inventory and ledger are owned by the caller.
// No storage, world activation, renderer or farm-specific branching.
export function createRenewableFarm({ crops, plots, inventory, resources, isUnlocked, seedCapacity = 99 }) {
    if (!positive(seedCapacity) || typeof isUnlocked !== 'function') throw new TypeError('Invalid farm policy');
    const beds = new Map();
    for (const [id,c] of Object.entries(crops)) {
        if (c.id !== id || c.renewable !== true || c.waterPerCycle !== 1 ||
            ![c.seedCost,c.saleValue,c.yieldPerHarvest,c.growthSeconds,c.regrowthSeconds].every(positive))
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
        if (!validStock(s) || s.seeds > seedCapacity || !plantRenewable(b.plot,b.crop,s.seeds)) return false;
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
        return harvestRenewable(b.plot,() => {
            if (!validStock(s) || !valid(s.produce+qty) || !valid(s.harvested+qty)) return false;
            s.produce += qty; s.harvested += qty;
            return true;
        });
    }
    function quote(id,action,quantity = 1) {
        if (!unlocked() || !Object.hasOwn(crops,id) || !positive(quantity) ||
            !['buy','sell'].includes(action)) return 0;
        const s = inventory[id], c = crops[id];
        if (!validStock(s) || s.seeds > seedCapacity ||
            ![resources.coins,resources.totalSpent,resources.totalEarned].every(valid)) return 0;
        const value = quantity * (action === 'buy' ? c.seedCost : c.saleValue);
        if (!positive(value)) return 0;
        if (action === 'buy') {
            return resources.coins >= value && quantity <= seedCapacity-s.seeds &&
                valid(resources.totalSpent+value) ? value : 0;
        }
        return s.produce >= quantity && valid(s.sold+quantity) &&
            valid(resources.coins+value) && valid(resources.totalEarned+value) ? value : 0;
    }
    function transact(id,action,quantity = 1) {
        const value = quote(id,action,quantity);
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
            if (!validateRenewableSave(data,{crops,plots,unlocked:unlocked(),seedCapacity})) return false;
            for (const id of Object.keys(crops)) {
                const source=data?.inventory[id] ?? {seeds:0,produce:0,harvested:0,sold:0};
                for (const key of ['seeds','produce','harvested','sold']) inventory[id][key]=source[key];
            }
            for (const [id,b] of beds) {
                const p=data?.plots.find(item=>item.id===id) ?? createRenewablePlot(id);
                Object.assign(b.plot,{cropId:p.cropId,stage:p.stage,elapsed:p.elapsed,established:p.established});
            }
            return true;
        },
        interact(id) { return interactWithCrop(access(id)?.plot,{plant,water,harvest}); },
        advance(delta) { if (unlocked()) for (const b of beds.values()) advanceRenewable(b.plot,b.crop,delta); },
        getPlot(id) { const b=beds.get(id); return b ? {...b.plot,cropType:b.crop.id} : null; },
        snapshot() { return [...beds.values()].map(b=>({...b.plot,cropType:b.crop.id})); },
        offers() { return Object.values(crops).map(c=>({...c,...inventory[c.id],canBuy:!!quote(c.id,'buy'),canSell:!!quote(c.id,'sell')})); }
    });
}
