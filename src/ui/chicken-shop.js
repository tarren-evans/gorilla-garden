import { CHICKEN_CARE } from '../data/chicken-residents.js';
import { itemIconMarkup } from './item-icons.js';

export function createChickenShopServices(care, getFarm, isUnlocked) {
    function nearby(x,z) {
        const farm=getFarm();
        if(!farm||!isUnlocked()||!Number.isFinite(x)||!Number.isFinite(z))return false;
        const p=farm.layout.approaches.shop;
        return Math.hypot(x-farm.tile.x-p.x,z-farm.tile.z-p.z)<=2.25;
    }
    function offers() {
        return [['buyFeed',1],['buyFeed',6],['sellProduce',1]].map(([action,quantity])=>({
            action,quantity,price:quantity*(action==='buyFeed'?CHICKEN_CARE.feedCost:CHICKEN_CARE.eggSaleValue),
            enabled:care.quote(action,quantity)>0
        }));
    }
    return Object.freeze({nearby,offers,transact(action,quantity,x,z){
        if(!nearby(x,z)||!offers().some(o=>o.action===action&&o.quantity===quantity))return 0;
        return care.transact(action,quantity);
    }});
}
export function chickenShopMarkup(offers,stock) {
    const button=o=>{
        const buy=o.action==='buyFeed',verb=buy?'Buy':'Sell',icon=buy?'chickenFeed':'egg';
        return `<button type="button" class="shop-visual-action" data-chicken-action="${o.action}" data-quantity="${o.quantity}" aria-label="${verb} ${o.quantity} ${buy?'feed':'egg'} for ${o.price} CamCamCredits" ${o.enabled?'':'disabled'}><span>${verb}</span>${itemIconMarkup(icon)}<span>${o.quantity}</span><span class="shop-action-price">${itemIconMarkup('credits')}${o.price}</span></button>`;
    };
    return `<section class="farm-shop-card"><h3>Chicken Feed</h3><div class="shop-vegetable-stock">${itemIconMarkup('chickenFeed')}<span>${stock.feed} / ${CHICKEN_CARE.feedCapacity}</span></div>${offers.filter(o=>o.action==='buyFeed').map(button).join('')}</section><section class="farm-shop-card"><h3>Eggs</h3><div class="shop-vegetable-stock">${itemIconMarkup('egg')}<span>${stock.produce}</span></div>${offers.filter(o=>o.action==='sellProduce').map(button).join('')}</section>`;
}
