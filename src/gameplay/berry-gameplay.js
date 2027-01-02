import {loseGrowth} from './crop-engine.js';
import { BERRY_CROP_DEFINITIONS as crops } from '../data/berry-crops.js';
import { berryFarmLayout } from '../world/berry-layout.js';
import { interactWithCrop } from './crop-engine.js';
import { createRenewablePlot, plantRenewable, waterRenewable, advanceRenewable, harvestRenewable } from './renewable-crop.js';

// Staged adapter: caller owns shared water and seed inventory. No save or world activation here.
export function createBerryGameplay(resources, isUnlocked) {
    const beds = new Map(berryFarmLayout().plots.map(spec => [spec.id, {crop: crops[spec.cropType], plot: createRenewablePlot(spec.id)}]));
    const valid = n => Number.isSafeInteger(n) && n >= 0;
    const access = id => isUnlocked() === true ? beds.get(id) : undefined;
    function plant(id) {
        const b = access(id); if (!b) return false;
        const stock = resources.berries[b.crop.id];
        if (!valid(stock.seeds) || !plantRenewable(b.plot,b.crop,stock.seeds)) return false;
        stock.seeds--; return true;
    }
    function water(id) {
        const b = access(id); if (!b || !valid(resources.water) || !waterRenewable(b.plot,resources.water)) return false;
        resources.water--; return true;
    }
    function harvest(id) {
        const b = access(id); if (!b) return false;
        const stock = resources.berries[b.crop.id], qty = b.crop.yieldPerHarvest;
        return harvestRenewable(b.plot, () => {
            if (![stock.produce,stock.harvested,stock.sold].every(valid) || stock.produce+stock.sold !== stock.harvested || !valid(stock.produce+qty) || !valid(stock.harvested+qty)) return false;
            stock.produce += qty; stock.harvested += qty; return true;
        });
    }
    return Object.freeze({plant,water,harvest,
        restore(plots) { for (const p of plots) { const b=beds.get(p.id); Object.assign(b.plot,{cropId:p.cropId,stage:p.stage,elapsed:p.elapsed,established:p.established}); } },
        interact(id) { return interactWithCrop(access(id)?.plot,{plant,water,harvest}); },
        rain(skip=()=>false) {
            let count=0;
            if(isUnlocked()===true)for(const b of beds.values())if(!skip(b.plot.id)&&waterRenewable(b.plot,1))count++;
            return count;
        },
        advance(delta) { if (isUnlocked() === true) for (const b of beds.values()) advanceRenewable(b.plot,b.crop,delta); },
        scorch:id=>loseGrowth(access(id)?.plot), getPlot(id) { const b=beds.get(id); return b ? {...b.plot,cropType:b.crop.id} : null; },
        snapshot() { return [...beds.values()].map(b=>({...b.plot,cropType:b.crop.id})); }
    });
}
