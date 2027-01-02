import {supplyPrice} from './market-price.js';
import { BERRY_CROP_DEFINITIONS as crops } from '../data/berry-crops.js';
// Match the existing farming seed capacity; injected by live adapter later.
const valid = n => Number.isSafeInteger(n) && n >= 0;
// Caller supplies the shared ledger, not a separate berry currency.
export function createBerryEconomy(resources, isUnlocked, seedCapacity = 99) {
    function quote(id, action, quantity = 1,jefe=false) {
        if (isUnlocked() !== true || !Object.hasOwn(crops,id) || !valid(quantity) || !quantity) return 0;
        const s=resources.berries[id], c=crops[id];
        if (!s || ![s.seeds,s.produce,s.harvested,s.sold,resources.coins,resources.totalSpent,resources.totalEarned].every(valid) || s.produce+s.sold!==s.harvested) return 0;
        const value=quantity*(action==='buy'?supplyPrice(c.seedCost,jefe):c.saleValue);
        if (!valid(value)) return 0;
        if (action==='buy' && resources.coins>=value && s.seeds+quantity<=seedCapacity && valid(resources.totalSpent+value)) return value;
        if (action==='sell' && s.produce>=quantity && valid(s.sold+quantity) && valid(resources.coins+value) && valid(resources.totalEarned+value)) return value;
        return 0;
    }
    function transact(id,action,quantity=1,jefe=false) {
        const value=quote(id,action,quantity,jefe); if (!value) return 0;
        const s=resources.berries[id];
        if(action==='buy') {s.seeds+=quantity;resources.coins-=value;resources.totalSpent+=value;}
        else {s.produce-=quantity;s.sold+=quantity;resources.coins+=value;resources.totalEarned+=value;}
        return value;
    }
    function offers() {return Object.values(crops).map(c=>({...c,...resources.berries[c.id],canBuy:!!quote(c.id,'buy'),canSell:!!quote(c.id,'sell')}));}
    return Object.freeze({quote,transact,offers});
}
