import {getFarmProgression} from '../data/progression.js';
import {itemIconMarkup} from './item-icons.js';
import {DAIRY_CARE} from '../data/dairy-residents.js';
export function dairyShopMarkup(stock,resources,status=null){
 const b=(action,q,text,enabled)=>'<button type="button" data-dairy-action="'+action+'" data-quantity="'+q+'" '+(enabled?'':'disabled')+'>'+text+'</button>';
 return '<section class="farm-shop-card"><h3>Dairy Feed</h3><p>'+itemIconMarkup('dairyFeed')+' Feed: '+stock.feed+'/'+DAIRY_CARE.feedCapacity+'</p>'+
 [1,5].map(q=>b('buyFeed',q,'Buy '+q+' feed - '+(q*DAIRY_CARE.feedCost)+' credits',resources.coins>=q*DAIRY_CARE.feedCost&&stock.feed+q<=DAIRY_CARE.feedCapacity)).join('')+
 '</section><section class="farm-shop-card"><h3>Dairy Milk</h3><p>'+itemIconMarkup('milk')+' Milk: '+stock.produce+'</p>'+
 [1,5].map(q=>b('sellProduce',q,'Sell '+q+' milk - '+(q*DAIRY_CARE.eggSaleValue)+' credits',stock.produce>=q)).join('')+
 '</section><section class="farm-shop-card farm-shop-expansion"><h3>Next: Horse Ranch</h3><p>Brush horses to collect horse hair bundles.</p>'+
 (status?'<p>Milk collected: '+Math.min(status.objectives[0].current,status.objectives[0].target)+'/'+status.objectives[0].target+' | Coins: '+status.coins+'/'+status.cost+'</p><button type="button" data-horse-unlock '+(status.eligible&&!status.alreadyUnlocked?'':'disabled')+'>'+(status.alreadyUnlocked?'Already Unlocked':'Unlock for '+status.cost+' Coins')+'</button>':'<p>Collect 30 milk and '+getFarmProgression(11).cost+' coins.</p>')+'</section>';
}
