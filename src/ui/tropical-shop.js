import { itemIconMarkup as icon } from './item-icons.js';
import { tropicalFarmLayout } from '../world/tropical-layout.js';
export function createTropicalShopServices(gameplay,isUnlocked){
    const {tile,level}=tropicalFarmLayout(),station=level.stations.shop;
    const nearby=(x,z)=>isUnlocked()===true&&Math.hypot(x-tile.x-station.x,z-tile.z-station.z)<=2.25;
    return Object.freeze({nearby,offers:gameplay.offers,transact(action,id,x,z){return nearby(x,z)?gameplay.transact(id,action):0;}});
}
export function tropicalShopMarkup(offers){
    return offers.map(c=>`<section class="farm-shop-card"><h3>${c.name}</h3><p>${c.renewable?'Water again after picking.':'Replant after picking.'} Harvest ${c.yieldPerHarvest} fruit.</p><span class="shop-vegetable-stock" aria-label="${c.name}: ${c.seeds} seeds, ${c.produce} produce">${icon(c.id+'Seed')}<span>${c.seeds}</span>${icon(c.id)}<span>${c.produce}</span></span>${['buy','sell'].map(action=>{const buy=action==='buy',price=buy?c.seedCost:c.saleValue;return `<button type="button" class="shop-visual-action" data-action="${action}" data-crop="${c.id}" aria-label="${buy?'Buy seed':'Sell produce'}: ${c.name}, ${price} CamCamCredits" ${c[buy?'canBuy':'canSell']?'':'disabled'}><span>${buy?'Buy':'Sell'}</span>${icon(c.id+(buy?'Seed':''))}<span>1</span><span class="shop-action-price">${icon('credits')}${price}</span></button>`;}).join('')}</section>`).join('');
}

export function jungleUnlockMarkup(status){
 const count=status.objectives[0];
 const label=status.alreadyUnlocked?'Already unlocked':'Unlock for '+status.cost+' coins';
 return '<section class="farm-shop-card farm-shop-expansion"><h3>Next: Jungle Outskirts</h3>'+
 '<p>Fruit collected: '+Math.min(count.current,count.target)+'/'+count.target+' | Coins: '+status.coins+'/'+status.cost+'</p>'+
 '<button type="button" data-jungle-unlock '+(status.eligible?'':'disabled')+'>'+label+'</button></section>';
}
