import { berryIconMarkup as icon } from './berry-icons.js';
import { berryFarmLayout } from '../world/berry-layout.js';
export function createBerryShopServices(economy,isUnlocked) {
    const {tile,level}=berryFarmLayout();
    const station=level.stations.shop;
    const nearby=(x,z)=>isUnlocked()===true && Math.hypot(x-tile.x-station.x,z-tile.z-station.z)<=2.25;
    return Object.freeze({nearby,offers:economy.offers,transact(action,id,x,z){return nearby(x,z)?economy.transact(id,action):0;}});
}
export function berryInventoryMarkup(offers) {
    return offers.map(c=>`<span class="shop-vegetable-stock" aria-label="${c.name}: ${c.seeds} seeds, ${c.produce} berries">${icon(c.id+'Seed')}<span>${c.seeds}</span>${icon(c.id)}<span>${c.produce}</span></span>`).join('');
}
export function berryShopMarkup(offers) {
    return offers.map(c=>`<section class="farm-shop-card"><h3>${c.name}</h3>${berryInventoryMarkup([c])}${['buy','sell'].map(action=>{const buy=action==='buy', price=buy?c.seedCost:c.saleValue;return `<button type="button" class="shop-visual-action" data-action="${action}" data-crop="${c.id}" aria-label="${buy?'Buy seed':'Sell berry'}: ${c.name}, ${price} CamCamCredits" ${c[buy?'canBuy':'canSell']?'':'disabled'}><span>${buy?'Buy':'Sell'}</span>${icon(c.id+(buy?'Seed':''))}<span>1</span><span class="shop-action-price">${icon('credits')}${price}</span></button>`;}).join('')}</section>`).join('');
}
