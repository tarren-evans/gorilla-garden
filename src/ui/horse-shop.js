import {getFarmProgression} from '../data/progression.js';
import {itemIconMarkup} from './item-icons.js';
import {HORSE_CARE} from '../data/horse-residents.js';
export function horseShopMarkup(stock,resources,status=null){
 const b=(action,q,text,enabled)=>'<button type="button" data-horse-action="'+action+'" data-quantity="'+q+'" '+(enabled?'':'disabled')+'>'+text+'</button>';
 return '<section class="farm-shop-card"><h3>Horse Feed</h3><p>'+itemIconMarkup('horseFeed')+' Feed: '+stock.feed+'/'+HORSE_CARE.feedCapacity+'</p>'+
 [1,5].map(q=>b('buyFeed',q,'Buy '+q+' feed - '+(q*HORSE_CARE.feedCost)+' credits',resources.coins>=q*HORSE_CARE.feedCost&&stock.feed+q<=HORSE_CARE.feedCapacity)).join('')+
 '</section><section class="farm-shop-card"><h3>Horse Hair Bundles</h3><p>'+itemIconMarkup('horseHair')+' Bundles: '+stock.produce+'</p>'+
 [1,5].map(q=>b('sellProduce',q,'Sell '+q+(q===1?' bundle - ':' bundles - ')+(q*HORSE_CARE.eggSaleValue)+' credits',stock.produce>=q)).join('')+
 '</section><section class="farm-shop-card farm-shop-expansion"><h3>Next: Tropical Garden</h3>'+
 (status?'<p>Brushings: '+Math.min(status.objectives[0].current,status.objectives[0].target)+'/'+status.objectives[0].target+' | Coins: '+status.coins+'/'+status.cost+'</p><button type="button" data-tropical-unlock '+(status.eligible&&!status.alreadyUnlocked?'':'disabled')+'>'+(status.alreadyUnlocked?'Already Unlocked':'Unlock for '+status.cost+' Coins')+'</button>':'<p>Brush horses 35 times and earn '+getFarmProgression(12).cost+' coins.</p>')+'</section>';
}
