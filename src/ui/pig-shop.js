import {itemIconMarkup} from './item-icons.js';
import {PIG_CARE} from '../data/pig-residents.js';
export function pigShopMarkup(stock,resources){
 const b=(action,q,text,enabled)=>'<button type="button" data-pig-action="'+action+'" data-quantity="'+q+'" '+(enabled?'':'disabled')+'>'+text+'</button>';
 return '<section class="farm-shop-card"><h3>Pig Feed</h3><p>'+itemIconMarkup('pigFeed')+' Feed: '+stock.feed+'/'+PIG_CARE.feedCapacity+'</p>'+
 [1,5].map(q=>b('buyFeed',q,'Buy '+q+' feed · '+(q*PIG_CARE.feedCost)+' credits',resources.coins>=q*PIG_CARE.feedCost&&stock.feed+q<=PIG_CARE.feedCapacity)).join('')+
 '</section><section class="farm-shop-card"><h3>Pig Compost</h3><p>'+itemIconMarkup('pigCompost')+' Compost: '+stock.produce+'</p>'+
 [1,5].map(q=>b('sellProduce',q,'Sell '+q+' compost · '+(q*PIG_CARE.eggSaleValue)+' credits',stock.produce>=q)).join('')+
 '</section><section class="farm-shop-card"><h3>Next: Dairy Farm</h3><p>Care for pigs 30 times and earn 1000 credits. Farm 11 is coming soon.</p></section>';
}
